import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import type { DatabaseSync } from "node:sqlite";
import { APP_CONFIG } from "@/lib/config";
import { filterAndSortByDistance, haversineKm } from "@/lib/domain/distance";
import {
  estimateCo2AvoidedKg,
  estimateMealsFromKg,
  quantityToKg,
  roundToTwo,
} from "@/lib/domain/units";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
} from "@/lib/session-token";
import type {
  AdminOverview,
  FoodType,
  ImpactStats,
  ListingStatus,
  ListingWithContext,
  NotificationLog,
  Profile,
  QuantityUnit,
  Report,
  UserRole,
  WeeklyImpactPoint,
} from "@/types/domain";
import { AppError } from "../errors";
import type {
  CreateListingInput,
  CreateNotificationInput,
  CreateReportInput,
  FoodBridgeBackend,
  NgoFeedFilter,
  SignupInput,
} from "../types";
import { hashPassword, verifyPassword } from "./crypto";
import { getLocalDb } from "./db";

interface ProfileRow {
  id: string;
  email: string;
  password_hash: string;
  role: UserRole;
  org_name: string;
  contact_name: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
  verified: number;
  created_at: string;
  updated_at: string;
}

interface ListingJoinRow {
  id: string;
  donor_id: string;
  title: string;
  food_type: FoodType;
  veg_flag: number;
  quantity: number;
  unit: QuantityUnit;
  quantity_kg: number;
  prepared_at: string;
  safe_until: string;
  pickup_address: string;
  lat: number;
  lng: number;
  pickup_window_start: string;
  pickup_window_end: string;
  photo_url: string | null;
  notes: string | null;
  safety_hygienic: number;
  safety_covered: number;
  safety_not_served: number;
  status: ListingStatus;
  claimed_by: string | null;
  claimed_at: string | null;
  collected_at: string | null;
  collected_by: string | null;
  actual_quantity: number | null;
  created_at: string;
  updated_at: string;
  donor_org_name: string;
  donor_contact_name: string;
  donor_phone: string;
  donor_verified: number;
  claimed_by_org_name: string | null;
  claimed_by_phone: string | null;
  report_count: number;
  average_rating: number | null;
}

function mapProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    orgName: row.org_name,
    contactName: row.contact_name,
    phone: row.phone,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    verified: Boolean(row.verified),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapListing(row: ListingJoinRow): ListingWithContext {
  return {
    id: row.id,
    donorId: row.donor_id,
    title: row.title,
    foodType: row.food_type,
    vegFlag: Boolean(row.veg_flag),
    quantity: row.quantity,
    unit: row.unit,
    quantityKg: row.quantity_kg,
    preparedAt: row.prepared_at,
    safeUntil: row.safe_until,
    pickupAddress: row.pickup_address,
    lat: row.lat,
    lng: row.lng,
    pickupWindowStart: row.pickup_window_start,
    pickupWindowEnd: row.pickup_window_end,
    photoUrl: row.photo_url,
    notes: row.notes,
    safetyHygienic: Boolean(row.safety_hygienic),
    safetyCovered: Boolean(row.safety_covered),
    safetyNotServed: Boolean(row.safety_not_served),
    status: row.status,
    claimedBy: row.claimed_by,
    claimedAt: row.claimed_at,
    collectedAt: row.collected_at,
    collectedBy: row.collected_by,
    actualQuantity: row.actual_quantity,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    donorOrgName: row.donor_org_name,
    donorContactName: row.donor_contact_name,
    donorPhone: row.donor_phone,
    donorVerified: Boolean(row.donor_verified),
    claimedByOrgName: row.claimed_by_org_name,
    claimedByPhone: row.claimed_by_phone,
    reportCount: row.report_count ?? 0,
    averageRating:
      row.average_rating !== null ? roundToTwo(row.average_rating) : null,
  };
}

const LISTING_SELECT_SQL = `
  SELECT
    l.*,
    d.org_name AS donor_org_name,
    d.contact_name AS donor_contact_name,
    d.phone AS donor_phone,
    d.verified AS donor_verified,
    n.org_name AS claimed_by_org_name,
    n.phone AS claimed_by_phone,
    (SELECT COUNT(*) FROM reports r WHERE r.listing_id = l.id) AS report_count,
    (SELECT AVG(r.rating) FROM reports r WHERE r.listing_id = l.id AND r.rating IS NOT NULL) AS average_rating
  FROM listings l
  JOIN profiles d ON d.id = l.donor_id
  LEFT JOIN profiles n ON n.id = l.claimed_by
`;

function getWeekStartLabel(date: Date): { key: string; label: string } {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utc.getUTCDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  utc.setUTCDate(utc.getUTCDate() + diffToMonday);
  const key = utc.toISOString().slice(0, 10);
  const label = utc.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  return { key, label };
}

export class LocalFoodBridgeBackend implements FoodBridgeBackend {
  readonly mode = "local" as const;

  private db(): DatabaseSync {
    return getLocalDb();
  }

  private expireStaleListings(nowIso: string = new Date().toISOString()): void {
    this.db()
      .prepare(
        `UPDATE listings SET status = 'expired', updated_at = ? WHERE status = 'available' AND safe_until <= ?`
      )
      .run(nowIso, nowIso);
  }

  private async setSessionCookie(user: Profile): Promise<void> {
    const token = await signSessionToken({ userId: user.id, role: user.role });
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7,
    });
  }

  async getCurrentUser(): Promise<Profile | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const session = await verifySessionToken(token);
    if (!session) return null;
    return this.getProfileById(session.userId);
  }

  async getProfileById(id: string): Promise<Profile | null> {
    const row = this.db()
      .prepare("SELECT * FROM profiles WHERE id = ?")
      .get(id) as ProfileRow | undefined;
    return row ? mapProfile(row) : null;
  }

  async signup(input: SignupInput) {
    const email = input.email.toLowerCase();
    const existing = this.db()
      .prepare("SELECT id FROM profiles WHERE email = ?")
      .get(email) as { id: string } | undefined;

    if (existing) {
      return { error: "An account with this email already exists." };
    }

    const id = randomUUID();
    const nowIso = new Date().toISOString();
    // Donors can post right away (and Admin can moderate/unverify if needed);
    // NGOs require Admin verification before claiming food.
    const verified = input.role === "donor" ? 1 : 0;

    this.db()
      .prepare(
        `INSERT INTO profiles (
          id, email, password_hash, role, org_name, contact_name, phone, address, lat, lng, verified, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        email,
        hashPassword(input.password),
        input.role,
        input.orgName,
        input.contactName,
        input.phone,
        input.address,
        input.lat,
        input.lng,
        verified,
        nowIso,
        nowIso
      );

    const user = (await this.getProfileById(id))!;
    await this.setSessionCookie(user);
    return { user };
  }

  async login(email: string, password: string) {
    const row = this.db()
      .prepare("SELECT * FROM profiles WHERE email = ?")
      .get(email.toLowerCase()) as ProfileRow | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      return { error: "Invalid email or password." };
    }

    const user = mapProfile(row);
    await this.setSessionCookie(user);
    return { user };
  }

  async logout(): Promise<void> {
    const cookieStore = await cookies();
    cookieStore.delete(SESSION_COOKIE_NAME);
  }

  async listNearbyVerifiedNgos(
    lat: number,
    lng: number,
    radiusKm: number
  ): Promise<Array<Profile & { distanceKm: number }>> {
    const rows = this.db()
      .prepare("SELECT * FROM profiles WHERE role = 'ngo' AND verified = 1")
      .all() as unknown as ProfileRow[];

    return rows
      .map((row) => {
        const profile = mapProfile(row);
        return {
          ...profile,
          distanceKm: haversineKm(lat, lng, profile.lat, profile.lng),
        };
      })
      .filter((n) => n.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }

  async createListing(
    donorId: string,
    input: CreateListingInput
  ): Promise<ListingWithContext> {
    const donor = await this.getProfileById(donorId);
    if (!donor || (donor.role !== "donor" && donor.role !== "admin")) {
      throw new AppError(403, "Only donor accounts can publish surplus listings.");
    }

    const id = randomUUID();
    const nowIso = new Date().toISOString();
    const quantityKg = quantityToKg(input.quantity, input.unit);

    this.db()
      .prepare(
        `INSERT INTO listings (
          id, donor_id, title, food_type, veg_flag, quantity, unit, quantity_kg,
          prepared_at, safe_until, pickup_address, lat, lng,
          pickup_window_start, pickup_window_end, photo_url, notes,
          safety_hygienic, safety_covered, safety_not_served,
          status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 1, 'available', ?, ?)`
      )
      .run(
        id,
        donorId,
        input.title,
        input.foodType,
        input.vegFlag ? 1 : 0,
        input.quantity,
        input.unit,
        quantityKg,
        new Date(input.preparedAt).toISOString(),
        new Date(input.safeUntil).toISOString(),
        input.pickupAddress,
        input.lat,
        input.lng,
        new Date(input.pickupWindowStart).toISOString(),
        new Date(input.pickupWindowEnd).toISOString(),
        input.photoUrl,
        input.notes,
        nowIso,
        nowIso
      );

    return (await this.getListingById(id))!;
  }

  async getListingById(id: string): Promise<ListingWithContext | null> {
    this.expireStaleListings();
    const row = this.db()
      .prepare(`${LISTING_SELECT_SQL} WHERE l.id = ?`)
      .get(id) as ListingJoinRow | undefined;
    return row ? mapListing(row) : null;
  }

  async listDonorListings(donorId: string): Promise<ListingWithContext[]> {
    this.expireStaleListings();
    const rows = this.db()
      .prepare(`${LISTING_SELECT_SQL} WHERE l.donor_id = ? ORDER BY l.created_at DESC`)
      .all(donorId) as unknown as ListingJoinRow[];
    return rows.map(mapListing);
  }

  async listNgoFeed(
    ngo: Profile,
    filter: NgoFeedFilter
  ): Promise<ListingWithContext[]> {
    const now = new Date();
    const nowIso = now.toISOString();
    this.expireStaleListings(nowIso);

    const rows = this.db()
      .prepare(
        `${LISTING_SELECT_SQL} WHERE l.status = 'available' AND l.safe_until > ?`
      )
      .all(nowIso) as unknown as ListingJoinRow[];

    let items = rows.map(mapListing);

    if (filter.foodType && filter.foodType !== "all") {
      items = items.filter((item) => item.foodType === filter.foodType);
    }

    if (filter.vegOnly) {
      items = items.filter((item) => item.vegFlag);
    }

    if (filter.minQuantityKg && filter.minQuantityKg > 0) {
      items = items.filter((item) => item.quantityKg >= filter.minQuantityKg!);
    }

    const originLat = filter.originLat ?? ngo.lat;
    const originLng = filter.originLng ?? ngo.lng;

    return filterAndSortByDistance(
      items,
      originLat,
      originLng,
      filter.radiusKm,
      filter.sort ?? "recommended",
      now
    );
  }

  async listNgoClaims(ngoId: string): Promise<ListingWithContext[]> {
    this.expireStaleListings();
    const rows = this.db()
      .prepare(
        `${LISTING_SELECT_SQL} WHERE l.claimed_by = ? ORDER BY l.claimed_at DESC`
      )
      .all(ngoId) as unknown as ListingJoinRow[];
    return rows.map(mapListing);
  }

  async claimListing(
    listingId: string,
    ngoId: string
  ): Promise<ListingWithContext> {
    const db = this.db();
    const nowIso = new Date().toISOString();

    db.exec("BEGIN IMMEDIATE;");
    try {
      const ngo = db
        .prepare("SELECT role, verified FROM profiles WHERE id = ?")
        .get(ngoId) as { role: string; verified: number } | undefined;

      if (!ngo || ngo.role !== "ngo") {
        throw new AppError(403, "Only NGO accounts can claim food listings.");
      }
      if (!ngo.verified) {
        throw new AppError(
          403,
          "Your NGO account is pending admin verification and cannot claim yet."
        );
      }

      db.prepare(
        `UPDATE listings SET status = 'expired', updated_at = ? WHERE id = ? AND status = 'available' AND safe_until <= ?`
      ).run(nowIso, listingId, nowIso);

      const res = db
        .prepare(
          `UPDATE listings
           SET status = 'claimed', claimed_by = ?, claimed_at = ?, updated_at = ?
           WHERE id = ? AND status = 'available' AND safe_until > ?`
        )
        .run(ngoId, nowIso, nowIso, listingId, nowIso);

      if (res.changes !== 1) {
        throw new AppError(
          409,
          "This listing was already claimed by another NGO or has expired."
        );
      }

      db.exec("COMMIT;");
    } catch (err) {
      db.exec("ROLLBACK;");
      throw err;
    }

    return (await this.getListingById(listingId))!;
  }

  async cancelClaim(
    listingId: string,
    ngoId: string
  ): Promise<ListingWithContext> {
    const db = this.db();
    const nowIso = new Date().toISOString();

    const current = await this.getListingById(listingId);
    if (!current) {
      throw new AppError(404, "Listing not found.");
    }
    if (current.claimedBy !== ngoId || current.status !== "claimed") {
      throw new AppError(403, "You can only cancel an active claim held by your NGO.");
    }

    const nextStatus: ListingStatus =
      new Date(current.safeUntil).getTime() > Date.now() ? "available" : "expired";

    db.prepare(
      `UPDATE listings
       SET status = ?, claimed_by = NULL, claimed_at = NULL, updated_at = ?
       WHERE id = ? AND status = 'claimed' AND claimed_by = ?`
    ).run(nextStatus, nowIso, listingId, ngoId);

    return (await this.getListingById(listingId))!;
  }

  async confirmCollection(
    listingId: string,
    actorId: string,
    actualQuantity: number
  ): Promise<ListingWithContext> {
    const db = this.db();
    const actor = await this.getProfileById(actorId);
    if (!actor) throw new AppError(401, "Authentication required.");

    const current = await this.getListingById(listingId);
    if (!current) throw new AppError(404, "Listing not found.");

    const canConfirm =
      actor.role === "admin" ||
      current.donorId === actorId ||
      current.claimedBy === actorId;

    if (!canConfirm) {
      throw new AppError(403, "Only the donor, claiming NGO, or admin can confirm collection.");
    }

    if (current.status !== "claimed") {
      throw new AppError(
        409,
        `Listing must be in 'claimed' status before collection (currently '${current.status}').`
      );
    }

    const nowIso = new Date().toISOString();
    const res = db
      .prepare(
        `UPDATE listings
         SET status = 'collected', collected_at = ?, collected_by = ?, actual_quantity = ?, updated_at = ?
         WHERE id = ? AND status = 'claimed'`
      )
      .run(nowIso, actorId, actualQuantity, nowIso, listingId);

    if (res.changes !== 1) {
      throw new AppError(409, "Could not confirm collection due to concurrent update.");
    }

    return (await this.getListingById(listingId))!;
  }

  async removeOrCancelListing(
    listingId: string,
    actorId: string,
    isAdmin: boolean
  ): Promise<ListingWithContext> {
    const db = this.db();
    const current = await this.getListingById(listingId);
    if (!current) throw new AppError(404, "Listing not found.");

    if (!isAdmin && current.donorId !== actorId) {
      throw new AppError(403, "You do not have permission to remove this listing.");
    }

    if (!isAdmin && current.status === "collected") {
      throw new AppError(409, "Collected listings cannot be cancelled.");
    }

    const nowIso = new Date().toISOString();
    db.prepare(
      `UPDATE listings SET status = 'cancelled', updated_at = ? WHERE id = ?`
    ).run(nowIso, listingId);

    return (await this.getListingById(listingId))!;
  }

  async createReport(
    listingId: string,
    reporterId: string,
    input: CreateReportInput
  ): Promise<Report> {
    const current = await this.getListingById(listingId);
    if (!current) throw new AppError(404, "Listing not found.");

    if (current.status !== "collected") {
      throw new AppError(409, "Feedback or issue reports can only be submitted after collection.");
    }

    const actor = await this.getProfileById(reporterId);
    if (!actor) throw new AppError(401, "Authentication required.");

    if (
      actor.role !== "admin" &&
      current.donorId !== reporterId &&
      current.claimedBy !== reporterId
    ) {
      throw new AppError(403, "Only participants of this donation can submit feedback.");
    }

    const id = randomUUID();
    const nowIso = new Date().toISOString();

    this.db()
      .prepare(
        `INSERT INTO reports (id, listing_id, reporter_id, rating, reason, details, resolved, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?)`
      )
      .run(
        id,
        listingId,
        reporterId,
        input.rating ?? null,
        input.reason,
        input.details ?? null,
        nowIso
      );

    return {
      id,
      listingId,
      listingTitle: current.title,
      reporterId,
      reporterOrgName: actor.orgName,
      rating: input.rating ?? null,
      reason: input.reason,
      details: input.details ?? null,
      resolved: false,
      createdAt: nowIso,
    };
  }

  async logNotification(
    input: CreateNotificationInput
  ): Promise<NotificationLog> {
    const id = randomUUID();
    const nowIso = new Date().toISOString();

    this.db()
      .prepare(
        `INSERT INTO notifications_log (
          id, recipient_id, recipient_email, listing_id, event_type, channel, provider, status, subject, payload, error_message, created_at
        ) VALUES (?, ?, ?, ?, ?, 'email', ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.recipientId,
        input.recipientEmail,
        input.listingId,
        input.eventType,
        input.provider,
        input.status,
        input.subject,
        JSON.stringify(input.payload),
        input.errorMessage ?? null,
        nowIso
      );

    return {
      id,
      recipientId: input.recipientId,
      recipientEmail: input.recipientEmail,
      listingId: input.listingId,
      eventType: input.eventType,
      channel: "email",
      provider: input.provider,
      status: input.status,
      subject: input.subject,
      payload: input.payload,
      errorMessage: input.errorMessage ?? null,
      createdAt: nowIso,
    };
  }

  async getImpactStats(): Promise<ImpactStats> {
    this.expireStaleListings();
    const db = this.db();

    const collectedRows = db
      .prepare(
        `SELECT actual_quantity, quantity, unit, collected_at, created_at
         FROM listings
         WHERE status = 'collected'`
      )
      .all() as Array<{
      actual_quantity: number | null;
      quantity: number;
      unit: QuantityUnit;
      collected_at: string | null;
      created_at: string;
    }>;

    let totalKgRedirected = 0;
    const weeklyMap = new Map<
      string,
      { label: string; kgRedirected: number; donationsCount: number }
    >();

    // Seed last 4 weeks so the chart always has consistent weekly buckets
    const now = new Date();
    for (let w = 3; w >= 0; w -= 1) {
      const ref = new Date(now.getTime() - w * 7 * 86_400_000);
      const { key, label } = getWeekStartLabel(ref);
      weeklyMap.set(key, { label, kgRedirected: 0, donationsCount: 0 });
    }

    for (const row of collectedRows) {
      const qty = row.actual_quantity ?? row.quantity;
      const kg = quantityToKg(qty, row.unit);
      totalKgRedirected += kg;

      const date = new Date(row.collected_at ?? row.created_at);
      const { key, label } = getWeekStartLabel(date);
      const bucket = weeklyMap.get(key) ?? {
        label,
        kgRedirected: 0,
        donationsCount: 0,
      };
      bucket.kgRedirected = roundToTwo(bucket.kgRedirected + kg);
      bucket.donationsCount += 1;
      weeklyMap.set(key, bucket);
    }

    totalKgRedirected = roundToTwo(totalKgRedirected);

    const counts = db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM listings WHERE status = 'available' AND safe_until > ?) AS active_listings,
          (SELECT COUNT(*) FROM profiles WHERE role = 'donor') AS donors_count,
          (SELECT COUNT(*) FROM profiles WHERE role = 'ngo' AND verified = 1) AS verified_ngos`
      )
      .get(new Date().toISOString()) as {
      active_listings: number;
      donors_count: number;
      verified_ngos: number;
    };

    const weeklySeries: WeeklyImpactPoint[] = Array.from(weeklyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => ({
        week: val.label,
        kgRedirected: val.kgRedirected,
        donationsCount: val.donationsCount,
        mealsEstimated: estimateMealsFromKg(val.kgRedirected),
      }));

    return {
      totalKgRedirected,
      estimatedMeals: estimateMealsFromKg(totalKgRedirected),
      mealWeightKg: APP_CONFIG.mealWeightKg,
      co2AvoidedKg: estimateCo2AvoidedKg(totalKgRedirected),
      totalDonationsCollected: collectedRows.length,
      activeListingsCount: counts.active_listings,
      donorsCount: counts.donors_count,
      verifiedNgosCount: counts.verified_ngos,
      weeklySeries,
    };
  }

  async getAdminOverview(): Promise<AdminOverview> {
    this.expireStaleListings();
    const db = this.db();

    const users = (
      db
        .prepare("SELECT * FROM profiles ORDER BY created_at DESC")
        .all() as unknown as ProfileRow[]
    ).map(mapProfile);

    const listings = (
      db
        .prepare(`${LISTING_SELECT_SQL} ORDER BY l.created_at DESC`)
        .all() as unknown as ListingJoinRow[]
    ).map(mapListing);

    const reportRows = db
      .prepare(
        `SELECT r.*, l.title AS listing_title, p.org_name AS reporter_org_name
         FROM reports r
         JOIN listings l ON l.id = r.listing_id
         JOIN profiles p ON p.id = r.reporter_id
         ORDER BY r.created_at DESC`
      )
      .all() as Array<{
      id: string;
      listing_id: string;
      listing_title: string;
      reporter_id: string;
      reporter_org_name: string;
      rating: number | null;
      reason: string;
      details: string | null;
      resolved: number;
      created_at: string;
    }>;

    const reports: Report[] = reportRows.map((r) => ({
      id: r.id,
      listingId: r.listing_id,
      listingTitle: r.listing_title,
      reporterId: r.reporter_id,
      reporterOrgName: r.reporter_org_name,
      rating: r.rating,
      reason: r.reason,
      details: r.details,
      resolved: Boolean(r.resolved),
      createdAt: r.created_at,
    }));

    const notifRows = db
      .prepare(
        `SELECT * FROM notifications_log ORDER BY created_at DESC LIMIT 40`
      )
      .all() as Array<{
      id: string;
      recipient_id: string | null;
      recipient_email: string;
      listing_id: string | null;
      event_type: NotificationLog["eventType"];
      channel: "email";
      provider: string;
      status: NotificationLog["status"];
      subject: string;
      payload: string;
      error_message: string | null;
      created_at: string;
    }>;

    const notifications: NotificationLog[] = notifRows.map((n) => ({
      id: n.id,
      recipientId: n.recipient_id,
      recipientEmail: n.recipient_email,
      listingId: n.listing_id,
      eventType: n.event_type,
      channel: n.channel,
      provider: n.provider,
      status: n.status,
      subject: n.subject,
      payload: JSON.parse(n.payload || "{}") as Record<string, unknown>,
      errorMessage: n.error_message,
      createdAt: n.created_at,
    }));

    return {
      stats: {
        totalUsers: users.length,
        pendingNgos: users.filter((u) => u.role === "ngo" && !u.verified).length,
        verifiedNgos: users.filter((u) => u.role === "ngo" && u.verified).length,
        donorsCount: users.filter((u) => u.role === "donor").length,
        availableListings: listings.filter((l) => l.status === "available").length,
        claimedListings: listings.filter((l) => l.status === "claimed").length,
        collectedListings: listings.filter((l) => l.status === "collected").length,
        expiredListings: listings.filter((l) => l.status === "expired").length,
        unresolvedReports: reports.filter((r) => !r.resolved).length,
      },
      users,
      listings,
      reports,
      notifications,
    };
  }

  async setUserVerified(userId: string, verified: boolean): Promise<Profile> {
    const user = await this.getProfileById(userId);
    if (!user) throw new AppError(404, "User not found.");

    this.db()
      .prepare("UPDATE profiles SET verified = ?, updated_at = ? WHERE id = ?")
      .run(verified ? 1 : 0, new Date().toISOString(), userId);

    return (await this.getProfileById(userId))!;
  }

  async resolveReport(reportId: string, resolved: boolean): Promise<Report> {
    const db = this.db();
    const res = db
      .prepare("UPDATE reports SET resolved = ? WHERE id = ?")
      .run(resolved ? 1 : 0, reportId);

    if (res.changes !== 1) throw new AppError(404, "Report not found.");

    const row = db
      .prepare(
        `SELECT r.*, l.title AS listing_title, p.org_name AS reporter_org_name
         FROM reports r
         JOIN listings l ON l.id = r.listing_id
         JOIN profiles p ON p.id = r.reporter_id
         WHERE r.id = ?`
      )
      .get(reportId) as {
      id: string;
      listing_id: string;
      listing_title: string;
      reporter_id: string;
      reporter_org_name: string;
      rating: number | null;
      reason: string;
      details: string | null;
      resolved: number;
      created_at: string;
    };

    return {
      id: row.id,
      listingId: row.listing_id,
      listingTitle: row.listing_title,
      reporterId: row.reporter_id,
      reporterOrgName: row.reporter_org_name,
      rating: row.rating,
      reason: row.reason,
      details: row.details,
      resolved: Boolean(row.resolved),
      createdAt: row.created_at,
    };
  }

  async savePhoto(
    fileName: string,
    _contentType: string,
    data: Uint8Array
  ): Promise<string> {
    const ext = path.extname(fileName).toLowerCase() || ".jpg";
    const safeExt = [".jpg", ".jpeg", ".png", ".webp"].includes(ext) ? ext : ".jpg";
    const outName = `${randomUUID()}${safeExt}`;
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    mkdirSync(uploadsDir, { recursive: true });
    writeFileSync(path.join(uploadsDir, outName), data);
    return `/uploads/${outName}`;
  }
}
