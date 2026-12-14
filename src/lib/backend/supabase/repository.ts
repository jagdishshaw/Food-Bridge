import { randomUUID } from "node:crypto";
import { APP_CONFIG } from "@/lib/config";
import { filterAndSortByDistance, haversineKm } from "@/lib/domain/distance";
import {
  estimateCo2AvoidedKg,
  estimateMealsFromKg,
  quantityToKg,
  roundToTwo,
} from "@/lib/domain/units";
import type {
  AdminOverview,
  ImpactStats,
  ListingStatus,
  ListingWithContext,
  NotificationLog,
  Profile,
  QuantityUnit,
  Report,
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
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "./client";

type DbProfile = {
  id: string;
  email: string;
  role: Profile["role"];
  org_name: string;
  contact_name: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
  verified: boolean;
  created_at: string;
  updated_at: string;
};

type DbListing = {
  id: string;
  donor_id: string;
  title: string;
  food_type: ListingWithContext["foodType"];
  veg_flag: boolean;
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
  safety_hygienic: boolean;
  safety_covered: boolean;
  safety_not_served: boolean;
  status: ListingStatus;
  claimed_by: string | null;
  claimed_at: string | null;
  collected_at: string | null;
  collected_by: string | null;
  actual_quantity: number | null;
  created_at: string;
  updated_at: string;
  donor?: DbProfile | DbProfile[] | null;
  claimer?: DbProfile | DbProfile[] | null;
};

function unwrap<T>(val: T | T[] | null | undefined): T | null {
  if (!val) return null;
  return Array.isArray(val) ? (val[0] ?? null) : val;
}

function mapProfile(row: DbProfile): Profile {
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
    verified: row.verified,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapListing(row: DbListing): ListingWithContext {
  const donor = unwrap(row.donor);
  const claimer = unwrap(row.claimer);

  return {
    id: row.id,
    donorId: row.donor_id,
    title: row.title,
    foodType: row.food_type,
    vegFlag: row.veg_flag,
    quantity: Number(row.quantity),
    unit: row.unit,
    quantityKg: Number(row.quantity_kg),
    preparedAt: row.prepared_at,
    safeUntil: row.safe_until,
    pickupAddress: row.pickup_address,
    lat: row.lat,
    lng: row.lng,
    pickupWindowStart: row.pickup_window_start,
    pickupWindowEnd: row.pickup_window_end,
    photoUrl: row.photo_url,
    notes: row.notes,
    safetyHygienic: row.safety_hygienic,
    safetyCovered: row.safety_covered,
    safetyNotServed: row.safety_not_served,
    status: row.status,
    claimedBy: row.claimed_by,
    claimedAt: row.claimed_at,
    collectedAt: row.collected_at,
    collectedBy: row.collected_by,
    actualQuantity:
      row.actual_quantity !== null ? Number(row.actual_quantity) : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    donorOrgName: donor?.org_name ?? "Verified Donor",
    donorContactName: donor?.contact_name ?? "Kitchen Contact",
    donorPhone: donor?.phone,
    donorVerified: donor?.verified ?? false,
    claimedByOrgName: claimer?.org_name ?? null,
    claimedByPhone: claimer?.phone ?? null,
  };
}

const LISTING_SELECT = `
  *,
  donor:profiles!listings_donor_id_fkey(*),
  claimer:profiles!listings_claimed_by_fkey(*)
`;

function getWeekStartLabel(date: Date): { key: string; label: string } {
  const utc = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
  const day = utc.getUTCDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  utc.setUTCDate(utc.getUTCDate() + diffToMonday);
  return {
    key: utc.toISOString().slice(0, 10),
    label: utc.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }),
  };
}

export class SupabaseFoodBridgeBackend implements FoodBridgeBackend {
  readonly mode = "supabase" as const;

  async getCurrentUser(): Promise<Profile | null> {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;
    return this.getProfileById(user.id);
  }

  async getProfileById(id: string): Promise<Profile | null> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error || !data) return null;
    return mapProfile(data as DbProfile);
  }

  async signup(input: SignupInput) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: input.email.toLowerCase(),
      password: input.password,
      options: {
        data: {
          role: input.role,
          org_name: input.orgName,
        },
      },
    });

    if (error || !data.user) {
      return { error: error?.message ?? "Signup failed." };
    }

    const writer = createSupabaseAdminClient() ?? supabase;
    const { data: profile, error: profileErr } = await writer
      .from("profiles")
      .insert({
        id: data.user.id,
        email: input.email.toLowerCase(),
        role: input.role,
        org_name: input.orgName,
        contact_name: input.contactName,
        phone: input.phone,
        address: input.address,
        lat: input.lat,
        lng: input.lng,
        verified: input.role === "donor",
      })
      .select("*")
      .single();

    if (profileErr || !profile) {
      return {
        error:
          profileErr?.message ?? "Could not create user profile after signup.",
      };
    }

    return { user: mapProfile(profile as DbProfile) };
  }

  async login(email: string, password: string) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.toLowerCase(),
      password,
    });

    if (error || !data.user) {
      return { error: error?.message ?? "Invalid email or password." };
    }

    const profile = await this.getProfileById(data.user.id);
    if (!profile) {
      return { error: "Profile not found for this account." };
    }

    return { user: profile };
  }

  async logout(): Promise<void> {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }

  async listNearbyVerifiedNgos(
    lat: number,
    lng: number,
    radiusKm: number
  ): Promise<Array<Profile & { distanceKm: number }>> {
    const client =
      createSupabaseAdminClient() ?? (await createSupabaseServerClient());
    const { data } = await client
      .from("profiles")
      .select("*")
      .eq("role", "ngo")
      .eq("verified", true);

    return ((data ?? []) as DbProfile[])
      .map((row) => {
        const p = mapProfile(row);
        return { ...p, distanceKm: haversineKm(lat, lng, p.lat, p.lng) };
      })
      .filter((n) => n.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }

  async createListing(
    donorId: string,
    input: CreateListingInput
  ): Promise<ListingWithContext> {
    const supabase = await createSupabaseServerClient();
    const quantityKg = quantityToKg(input.quantity, input.unit);

    const { data, error } = await supabase
      .from("listings")
      .insert({
        donor_id: donorId,
        title: input.title,
        food_type: input.foodType,
        veg_flag: input.vegFlag,
        quantity: input.quantity,
        unit: input.unit,
        quantity_kg: quantityKg,
        prepared_at: new Date(input.preparedAt).toISOString(),
        safe_until: new Date(input.safeUntil).toISOString(),
        pickup_address: input.pickupAddress,
        lat: input.lat,
        lng: input.lng,
        pickup_window_start: new Date(input.pickupWindowStart).toISOString(),
        pickup_window_end: new Date(input.pickupWindowEnd).toISOString(),
        photo_url: input.photoUrl,
        notes: input.notes,
        safety_hygienic: true,
        safety_covered: true,
        safety_not_served: true,
        status: "available",
      })
      .select("id")
      .single();

    if (error || !data) {
      throw new AppError(400, error?.message ?? "Failed to create listing.");
    }

    return (await this.getListingById((data as { id: string }).id))!;
  }

  async getListingById(id: string): Promise<ListingWithContext | null> {
    const supabase = await createSupabaseServerClient();
    await supabase.rpc("expire_stale_listings");
    const { data } = await supabase
      .from("listings")
      .select(LISTING_SELECT)
      .eq("id", id)
      .maybeSingle();

    return data ? mapListing(data as unknown as DbListing) : null;
  }

  async listDonorListings(donorId: string): Promise<ListingWithContext[]> {
    const supabase = await createSupabaseServerClient();
    await supabase.rpc("expire_stale_listings");
    const { data, error } = await supabase
      .from("listings")
      .select(LISTING_SELECT)
      .eq("donor_id", donorId)
      .order("created_at", { ascending: false });

    if (error) throw new AppError(400, error.message);
    return ((data ?? []) as unknown as DbListing[]).map(mapListing);
  }

  async listNgoFeed(
    ngo: Profile,
    filter: NgoFeedFilter
  ): Promise<ListingWithContext[]> {
    const supabase = await createSupabaseServerClient();
    await supabase.rpc("expire_stale_listings");

    const now = new Date();
    const { data, error } = await supabase
      .from("listings")
      .select(LISTING_SELECT)
      .eq("status", "available")
      .gt("safe_until", now.toISOString());

    if (error) throw new AppError(400, error.message);
    let items = ((data ?? []) as unknown as DbListing[]).map(mapListing);

    if (filter.foodType && filter.foodType !== "all") {
      items = items.filter((item) => item.foodType === filter.foodType);
    }
    if (filter.vegOnly) {
      items = items.filter((item) => item.vegFlag);
    }
    if (filter.minQuantityKg && filter.minQuantityKg > 0) {
      items = items.filter((item) => item.quantityKg >= filter.minQuantityKg!);
    }

    return filterAndSortByDistance(
      items,
      filter.originLat ?? ngo.lat,
      filter.originLng ?? ngo.lng,
      filter.radiusKm,
      filter.sort ?? "recommended",
      now
    );
  }

  async listNgoClaims(ngoId: string): Promise<ListingWithContext[]> {
    const supabase = await createSupabaseServerClient();
    await supabase.rpc("expire_stale_listings");
    const { data, error } = await supabase
      .from("listings")
      .select(LISTING_SELECT)
      .eq("claimed_by", ngoId)
      .order("claimed_at", { ascending: false });

    if (error) throw new AppError(400, error.message);
    return ((data ?? []) as unknown as DbListing[]).map(mapListing);
  }

  async claimListing(
    listingId: string,
    _ngoId: string
  ): Promise<ListingWithContext> {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("claim_listing", {
      p_listing_id: listingId,
    });

    if (error) {
      const status = error.code === "40001" ? 409 : error.code === "42501" ? 403 : 400;
      throw new AppError(status, error.message);
    }

    return (await this.getListingById(listingId))!;
  }

  async cancelClaim(
    listingId: string,
    _ngoId: string
  ): Promise<ListingWithContext> {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("cancel_claim", {
      p_listing_id: listingId,
    });

    if (error) throw new AppError(403, error.message);
    return (await this.getListingById(listingId))!;
  }

  async confirmCollection(
    listingId: string,
    _actorId: string,
    actualQuantity: number
  ): Promise<ListingWithContext> {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("confirm_collection", {
      p_listing_id: listingId,
      p_actual_quantity: actualQuantity,
    });

    if (error) throw new AppError(409, error.message);
    return (await this.getListingById(listingId))!;
  }

  async removeOrCancelListing(
    listingId: string,
    _actorId: string,
    _isAdmin: boolean
  ): Promise<ListingWithContext> {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("listings")
      .update({ status: "cancelled" })
      .eq("id", listingId);

    if (error) throw new AppError(403, error.message);
    return (await this.getListingById(listingId))!;
  }

  async createReport(
    listingId: string,
    reporterId: string,
    input: CreateReportInput
  ): Promise<Report> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("reports")
      .insert({
        listing_id: listingId,
        reporter_id: reporterId,
        rating: input.rating,
        reason: input.reason,
        details: input.details,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new AppError(400, error?.message ?? "Failed to submit report.");
    }

    const row = data as {
      id: string;
      listing_id: string;
      reporter_id: string;
      rating: number | null;
      reason: string;
      details: string | null;
      resolved: boolean;
      created_at: string;
    };

    return {
      id: row.id,
      listingId: row.listing_id,
      reporterId: row.reporter_id,
      rating: row.rating,
      reason: row.reason,
      details: row.details,
      resolved: row.resolved,
      createdAt: row.created_at,
    };
  }

  async logNotification(
    input: CreateNotificationInput
  ): Promise<NotificationLog> {
    const writer =
      createSupabaseAdminClient() ?? (await createSupabaseServerClient());
    const { data } = await writer
      .from("notifications_log")
      .insert({
        recipient_id: input.recipientId,
        recipient_email: input.recipientEmail,
        listing_id: input.listingId,
        event_type: input.eventType,
        channel: "email",
        provider: input.provider,
        status: input.status,
        subject: input.subject,
        payload: input.payload,
        error_message: input.errorMessage ?? null,
      })
      .select("*")
      .maybeSingle();

    const row = data as
      | {
          id: string;
          created_at: string;
        }
      | null;

    return {
      id: row?.id ?? randomUUID(),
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
      createdAt: row?.created_at ?? new Date().toISOString(),
    };
  }

  async getImpactStats(): Promise<ImpactStats> {
    const client =
      createSupabaseAdminClient() ?? (await createSupabaseServerClient());

    const [{ data: collected }, { count: activeCount }, { data: profiles }] =
      await Promise.all([
        client
          .from("listings")
          .select("actual_quantity, quantity, unit, collected_at, created_at")
          .eq("status", "collected"),
        client
          .from("listings")
          .select("id", { count: "exact", head: true })
          .eq("status", "available")
          .gt("safe_until", new Date().toISOString()),
        client.from("profiles").select("role, verified"),
      ]);

    const weeklyMap = new Map<
      string,
      { label: string; kgRedirected: number; donationsCount: number }
    >();
    const now = new Date();
    for (let w = 3; w >= 0; w -= 1) {
      const ref = new Date(now.getTime() - w * 7 * 86_400_000);
      const { key, label } = getWeekStartLabel(ref);
      weeklyMap.set(key, { label, kgRedirected: 0, donationsCount: 0 });
    }

    let totalKgRedirected = 0;
    const rows = (collected ?? []) as Array<{
      actual_quantity: number | null;
      quantity: number;
      unit: QuantityUnit;
      collected_at: string | null;
      created_at: string;
    }>;

    for (const row of rows) {
      const kg = quantityToKg(row.actual_quantity ?? row.quantity, row.unit);
      totalKgRedirected += kg;
      const { key, label } = getWeekStartLabel(
        new Date(row.collected_at ?? row.created_at)
      );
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
    const profList = (profiles ?? []) as Array<{
      role: string;
      verified: boolean;
    }>;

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
      totalDonationsCollected: rows.length,
      activeListingsCount: activeCount ?? 0,
      donorsCount: profList.filter((p) => p.role === "donor").length,
      verifiedNgosCount: profList.filter((p) => p.role === "ngo" && p.verified)
        .length,
      weeklySeries,
    };
  }

  async getAdminOverview(): Promise<AdminOverview> {
    const supabase = await createSupabaseServerClient();
    await supabase.rpc("expire_stale_listings");

    const [{ data: userRows }, { data: listingRows }, { data: reportRows }, { data: notifRows }] =
      await Promise.all([
        supabase.from("profiles").select("*").order("created_at", { ascending: false }),
        supabase.from("listings").select(LISTING_SELECT).order("created_at", { ascending: false }),
        supabase
          .from("reports")
          .select("*, listing:listings(title), reporter:profiles(org_name)")
          .order("created_at", { ascending: false }),
        supabase
          .from("notifications_log")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(40),
      ]);

    const users = ((userRows ?? []) as DbProfile[]).map(mapProfile);
    const listings = ((listingRows ?? []) as unknown as DbListing[]).map(mapListing);
    const reports: Report[] = ((reportRows ?? []) as Array<Record<string, unknown>>).map(
      (r) => ({
        id: String(r.id),
        listingId: String(r.listing_id),
        listingTitle: (r.listing as { title?: string } | null)?.title,
        reporterId: String(r.reporter_id),
        reporterOrgName: (r.reporter as { org_name?: string } | null)?.org_name,
        rating: (r.rating as number | null) ?? null,
        reason: String(r.reason),
        details: (r.details as string | null) ?? null,
        resolved: Boolean(r.resolved),
        createdAt: String(r.created_at),
      })
    );

    const notifications: NotificationLog[] = (
      (notifRows ?? []) as Array<Record<string, unknown>>
    ).map((n) => ({
      id: String(n.id),
      recipientId: (n.recipient_id as string | null) ?? null,
      recipientEmail: String(n.recipient_email),
      listingId: (n.listing_id as string | null) ?? null,
      eventType: n.event_type as NotificationLog["eventType"],
      channel: "email",
      provider: String(n.provider),
      status: n.status as NotificationLog["status"],
      subject: String(n.subject),
      payload: (n.payload as Record<string, unknown>) ?? {},
      errorMessage: (n.error_message as string | null) ?? null,
      createdAt: String(n.created_at),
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
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("profiles")
      .update({ verified })
      .eq("id", userId)
      .select("*")
      .single();

    if (error || !data) throw new AppError(404, error?.message ?? "User not found.");
    return mapProfile(data as DbProfile);
  }

  async resolveReport(reportId: string, resolved: boolean): Promise<Report> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("reports")
      .update({ resolved })
      .eq("id", reportId)
      .select("*")
      .single();

    if (error || !data) throw new AppError(404, error?.message ?? "Report not found.");
    const r = data as Record<string, unknown>;
    return {
      id: String(r.id),
      listingId: String(r.listing_id),
      reporterId: String(r.reporter_id),
      rating: (r.rating as number | null) ?? null,
      reason: String(r.reason),
      details: (r.details as string | null) ?? null,
      resolved: Boolean(r.resolved),
      createdAt: String(r.created_at),
    };
  }

  async savePhoto(
    fileName: string,
    contentType: string,
    data: Uint8Array
  ): Promise<string> {
    const supabase = await createSupabaseServerClient();
    const filePath = `${randomUUID()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error } = await supabase.storage
      .from("listing-photos")
      .upload(filePath, data, { contentType, upsert: false });

    if (error) throw new AppError(400, error.message);

    const { data: pub } = supabase.storage
      .from("listing-photos")
      .getPublicUrl(filePath);
    return pub.publicUrl;
  }
}
