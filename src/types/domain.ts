export type UserRole = "donor" | "ngo" | "admin";

export type FoodType =
  | "cooked_meals"
  | "bakery"
  | "packaged"
  | "fruits_veg"
  | "beverages"
  | "other";

export type QuantityUnit = "kg" | "servings";

export type ListingStatus =
  | "available"
  | "claimed"
  | "collected"
  | "expired"
  | "cancelled";

export type NotificationEventType =
  | "listing_posted"
  | "listing_claimed"
  | "listing_cancelled"
  | "listing_collected";

export interface Profile {
  id: string;
  email: string;
  role: UserRole;
  orgName: string;
  contactName: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
  verified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Listing {
  id: string;
  donorId: string;
  title: string;
  foodType: FoodType;
  vegFlag: boolean;
  quantity: number;
  unit: QuantityUnit;
  quantityKg: number;
  preparedAt: string;
  safeUntil: string;
  pickupAddress: string;
  lat: number;
  lng: number;
  pickupWindowStart: string;
  pickupWindowEnd: string;
  photoUrl: string | null;
  notes: string | null;
  safetyHygienic: boolean;
  safetyCovered: boolean;
  safetyNotServed: boolean;
  status: ListingStatus;
  claimedBy: string | null;
  claimedAt: string | null;
  collectedAt: string | null;
  collectedBy: string | null;
  actualQuantity: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface ListingWithContext extends Listing {
  donorOrgName: string;
  donorContactName: string;
  donorPhone?: string;
  donorVerified: boolean;
  claimedByOrgName?: string | null;
  claimedByPhone?: string | null;
  distanceKm?: number;
  reportCount?: number;
  averageRating?: number | null;
}

export interface NotificationLog {
  id: string;
  recipientId: string | null;
  recipientEmail: string;
  listingId: string | null;
  eventType: NotificationEventType;
  channel: "email";
  provider: string;
  status: "sent" | "queued" | "failed" | "logged";
  subject: string;
  payload: Record<string, unknown>;
  errorMessage: string | null;
  createdAt: string;
}

export interface Report {
  id: string;
  listingId: string;
  listingTitle?: string;
  reporterId: string;
  reporterOrgName?: string;
  rating: number | null;
  reason: string;
  details: string | null;
  resolved: boolean;
  createdAt: string;
}

export interface WeeklyImpactPoint {
  week: string;
  kgRedirected: number;
  donationsCount: number;
  mealsEstimated: number;
}

export interface ImpactStats {
  totalKgRedirected: number;
  estimatedMeals: number;
  mealWeightKg: number;
  co2AvoidedKg: number;
  totalDonationsCollected: number;
  activeListingsCount: number;
  donorsCount: number;
  verifiedNgosCount: number;
  weeklySeries: WeeklyImpactPoint[];
}

export interface AdminOverview {
  stats: {
    totalUsers: number;
    pendingNgos: number;
    verifiedNgos: number;
    donorsCount: number;
    availableListings: number;
    claimedListings: number;
    collectedListings: number;
    expiredListings: number;
    unresolvedReports: number;
  };
  users: Profile[];
  listings: ListingWithContext[];
  reports: Report[];
  notifications: NotificationLog[];
}
