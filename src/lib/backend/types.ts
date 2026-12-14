import type { FeedSortMode } from "@/lib/domain/distance";
import type {
  AdminOverview,
  FoodType,
  ImpactStats,
  ListingWithContext,
  NotificationLog,
  Profile,
  Report,
  UserRole,
} from "@/types/domain";

export interface SignupInput {
  email: string;
  password: string;
  role: Exclude<UserRole, "admin">;
  orgName: string;
  contactName: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
}

export interface CreateListingInput {
  title: string;
  foodType: FoodType;
  vegFlag: boolean;
  quantity: number;
  unit: "kg" | "servings";
  preparedAt: string;
  safeUntil: string;
  pickupAddress: string;
  lat: number;
  lng: number;
  pickupWindowStart: string;
  pickupWindowEnd: string;
  photoUrl: string | null;
  notes: string | null;
  safetyHygienic: true;
  safetyCovered: true;
  safetyNotServed: true;
}

export interface NgoFeedFilter {
  radiusKm: number;
  foodType?: FoodType | "all";
  vegOnly?: boolean;
  minQuantityKg?: number;
  sort?: FeedSortMode;
  originLat?: number;
  originLng?: number;
}

export interface CreateNotificationInput {
  recipientId: string | null;
  recipientEmail: string;
  listingId: string | null;
  eventType: NotificationLog["eventType"];
  provider: string;
  status: NotificationLog["status"];
  subject: string;
  payload: Record<string, unknown>;
  errorMessage?: string | null;
}

export interface CreateReportInput {
  rating: number | null;
  reason: string;
  details: string | null;
}

export interface FoodBridgeBackend {
  readonly mode: "local" | "supabase";

  // Auth & profiles
  getCurrentUser(): Promise<Profile | null>;
  signup(input: SignupInput): Promise<{ user: Profile; error?: never } | { user?: never; error: string }>;
  login(email: string, password: string): Promise<{ user: Profile; error?: never } | { user?: never; error: string }>;
  logout(): Promise<void>;
  getProfileById(id: string): Promise<Profile | null>;
  listNearbyVerifiedNgos(lat: number, lng: number, radiusKm: number): Promise<Array<Profile & { distanceKm: number }>>;

  // Listings
  createListing(donorId: string, input: CreateListingInput): Promise<ListingWithContext>;
  getListingById(id: string): Promise<ListingWithContext | null>;
  listDonorListings(donorId: string): Promise<ListingWithContext[]>;
  listNgoFeed(ngo: Profile, filter: NgoFeedFilter): Promise<ListingWithContext[]>;
  listNgoClaims(ngoId: string): Promise<ListingWithContext[]>;
  claimListing(listingId: string, ngoId: string): Promise<ListingWithContext>;
  cancelClaim(listingId: string, ngoId: string): Promise<ListingWithContext>;
  confirmCollection(listingId: string, actorId: string, actualQuantity: number): Promise<ListingWithContext>;
  removeOrCancelListing(listingId: string, actorId: string, isAdmin: boolean): Promise<ListingWithContext>;

  // Reports & notifications
  createReport(listingId: string, reporterId: string, input: CreateReportInput): Promise<Report>;
  logNotification(input: CreateNotificationInput): Promise<NotificationLog>;

  // Public impact
  getImpactStats(): Promise<ImpactStats>;

  // Admin
  getAdminOverview(): Promise<AdminOverview>;
  setUserVerified(userId: string, verified: boolean): Promise<Profile>;
  resolveReport(reportId: string, resolved: boolean): Promise<Report>;

  // Uploads
  savePhoto(fileName: string, contentType: string, data: Uint8Array): Promise<string>;
}
