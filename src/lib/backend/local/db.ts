import { mkdirSync } from "node:fs";
import path from "node:path";
import type { DatabaseSync as DatabaseSyncType } from "node:sqlite";
import { hashPassword } from "./crypto";
import { buildSeedDataset } from "@/lib/seed-data";

type SqliteModule = {
  DatabaseSync: new (path: string) => DatabaseSyncType;
};

function loadSqlite(): SqliteModule {
  const mod = (process as unknown as { getBuiltinModule?: (name: string) => unknown })
    .getBuiltinModule?.("node:sqlite") as SqliteModule | undefined;
  if (mod) return mod;
  // Fallback for environments where getBuiltinModule is unavailable
  return eval("require")("node:sqlite") as SqliteModule;
}

const globalForDb = globalThis as unknown as {
  __foodbridgeSqlite?: DatabaseSyncType;
  __foodbridgeDbPath?: string;
};

export function getDbPath(): string {
  return (
    process.env.FOODBRIDGE_SQLITE_PATH?.trim() ||
    path.join(process.cwd(), ".data", "foodbridge.db")
  );
}

export function getLocalDb(): DatabaseSyncType {
  const dbPath = getDbPath();
  if (globalForDb.__foodbridgeSqlite && globalForDb.__foodbridgeDbPath === dbPath) {
    return globalForDb.__foodbridgeSqlite;
  }

  if (dbPath !== ":memory:") {
    mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const { DatabaseSync } = loadSqlite();
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  initSchema(db);
  ensureSeeded(db);

  globalForDb.__foodbridgeSqlite = db;
  globalForDb.__foodbridgeDbPath = dbPath;
  return db;
}

export function closeLocalDb(): void {
  if (globalForDb.__foodbridgeSqlite) {
    globalForDb.__foodbridgeSqlite.close();
    globalForDb.__foodbridgeSqlite = undefined;
    globalForDb.__foodbridgeDbPath = undefined;
  }
}

export function initSchema(db: DatabaseSyncType): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('donor', 'ngo', 'admin')),
      org_name TEXT NOT NULL,
      contact_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      address TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      verified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS listings (
      id TEXT PRIMARY KEY,
      donor_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      food_type TEXT NOT NULL,
      veg_flag INTEGER NOT NULL DEFAULT 1,
      quantity REAL NOT NULL CHECK (quantity > 0),
      unit TEXT NOT NULL CHECK (unit IN ('kg', 'servings')),
      quantity_kg REAL NOT NULL CHECK (quantity_kg > 0),
      prepared_at TEXT NOT NULL,
      safe_until TEXT NOT NULL,
      pickup_address TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      pickup_window_start TEXT NOT NULL,
      pickup_window_end TEXT NOT NULL,
      photo_url TEXT,
      notes TEXT,
      safety_hygienic INTEGER NOT NULL CHECK (safety_hygienic = 1),
      safety_covered INTEGER NOT NULL CHECK (safety_covered = 1),
      safety_not_served INTEGER NOT NULL CHECK (safety_not_served = 1),
      status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'claimed', 'collected', 'expired', 'cancelled')),
      claimed_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      claimed_at TEXT,
      collected_at TEXT,
      collected_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      actual_quantity REAL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications_log (
      id TEXT PRIMARY KEY,
      recipient_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      recipient_email TEXT NOT NULL,
      listing_id TEXT REFERENCES listings(id) ON DELETE SET NULL,
      event_type TEXT NOT NULL,
      channel TEXT NOT NULL DEFAULT 'email',
      provider TEXT NOT NULL,
      status TEXT NOT NULL,
      subject TEXT NOT NULL,
      payload TEXT NOT NULL DEFAULT '{}',
      error_message TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
      reporter_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      rating INTEGER,
      reason TEXT NOT NULL,
      details TEXT,
      resolved INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_profiles_role_verified ON profiles(role, verified);
    CREATE INDEX IF NOT EXISTS idx_listings_status_safe_until ON listings(status, safe_until);
    CREATE INDEX IF NOT EXISTS idx_listings_donor_created ON listings(donor_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_listings_claimed_by ON listings(claimed_by, status);
    CREATE INDEX IF NOT EXISTS idx_notifications_listing ON notifications_log(listing_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_reports_listing ON reports(listing_id);
  `);
}

export function ensureSeeded(db: DatabaseSyncType): void {
  const row = db.prepare("SELECT COUNT(*) as count FROM profiles").get() as {
    count: number;
  };
  if (row.count > 0) return;
  reseedDatabase(db);
}

export function reseedDatabase(db: DatabaseSyncType): void {
  const { users, listings, reports } = buildSeedDataset(new Date());
  const nowIso = new Date().toISOString();

  db.exec("BEGIN IMMEDIATE;");
  try {
    db.exec("DELETE FROM reports;");
    db.exec("DELETE FROM notifications_log;");
    db.exec("DELETE FROM listings;");
    db.exec("DELETE FROM profiles;");

    const insertUser = db.prepare(`
      INSERT INTO profiles (
        id, email, password_hash, role, org_name, contact_name, phone, address, lat, lng, verified, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const u of users) {
      insertUser.run(
        u.id,
        u.email.toLowerCase(),
        hashPassword(u.password),
        u.role,
        u.orgName,
        u.contactName,
        u.phone,
        u.address,
        u.lat,
        u.lng,
        u.verified ? 1 : 0,
        nowIso,
        nowIso
      );
    }

    const insertListing = db.prepare(`
      INSERT INTO listings (
        id, donor_id, title, food_type, veg_flag, quantity, unit, quantity_kg,
        prepared_at, safe_until, pickup_address, lat, lng,
        pickup_window_start, pickup_window_end, photo_url, notes,
        safety_hygienic, safety_covered, safety_not_served,
        status, claimed_by, claimed_at, collected_at, collected_by, actual_quantity,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 1, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const l of listings) {
      insertListing.run(
        l.id,
        l.donorId,
        l.title,
        l.foodType,
        l.vegFlag ? 1 : 0,
        l.quantity,
        l.unit,
        l.quantityKg,
        l.preparedAt,
        l.safeUntil,
        l.pickupAddress,
        l.lat,
        l.lng,
        l.pickupWindowStart,
        l.pickupWindowEnd,
        l.photoUrl,
        l.notes,
        l.status,
        l.claimedBy,
        l.claimedAt,
        l.collectedAt,
        l.collectedBy,
        l.actualQuantity,
        l.createdAt,
        l.createdAt
      );
    }

    const insertReport = db.prepare(`
      INSERT INTO reports (id, listing_id, reporter_id, rating, reason, details, resolved, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const r of reports) {
      insertReport.run(
        r.id,
        r.listingId,
        r.reporterId,
        r.rating,
        r.reason,
        r.details,
        r.resolved ? 1 : 0,
        r.createdAt
      );
    }

    const insertNotification = db.prepare(`
      INSERT INTO notifications_log (
        id, recipient_id, recipient_email, listing_id, event_type, channel, provider, status, subject, payload, error_message, created_at
      ) VALUES (?, ?, ?, ?, ?, 'email', 'local_log', 'logged', ?, ?, NULL, ?)
    `);

    insertNotification.run(
      "60000000-0000-4000-8000-000000000001",
      "20000000-0000-4000-8000-000000000001",
      "donor1@foodbridge.in",
      "40000000-0000-4000-8000-000000000009",
      "listing_claimed",
      "[FoodBridge] Your donation \"South Indian Thali Surplus\" was claimed by Akshaya Hope Foundation",
      JSON.stringify({ ngoOrgName: "Akshaya Hope Foundation" }),
      nowIso
    );

    insertNotification.run(
      "60000000-0000-4000-8000-000000000002",
      "20000000-0000-4000-8000-000000000003",
      "donor3@foodbridge.in",
      "40000000-0000-4000-8000-000000000012",
      "listing_collected",
      "[FoodBridge] Collection confirmed for \"Reception Dinner Veg Biryani & Mirchi Ka Salan\"",
      JSON.stringify({ actualQuantity: 50, unit: "kg" }),
      nowIso
    );

    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}
