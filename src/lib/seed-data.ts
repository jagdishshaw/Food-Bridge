import type { FoodType, ListingStatus, QuantityUnit, UserRole } from "@/types/domain";
import { quantityToKg } from "@/lib/domain/units";

export interface SeedUser {
  id: string;
  email: string;
  password: string;
  role: UserRole;
  orgName: string;
  contactName: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
  verified: boolean;
}

export interface SeedListing {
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
  status: ListingStatus;
  claimedBy: string | null;
  claimedAt: string | null;
  collectedAt: string | null;
  collectedBy: string | null;
  actualQuantity: number | null;
  createdAt: string;
}

export interface SeedReport {
  id: string;
  listingId: string;
  reporterId: string;
  rating: number | null;
  reason: string;
  details: string | null;
  resolved: boolean;
  createdAt: string;
}

function offsetHours(base: Date, hours: number): string {
  return new Date(base.getTime() + hours * 3_600_000).toISOString();
}

function offsetDays(base: Date, days: number): string {
  return new Date(base.getTime() + days * 24 * 3_600_000).toISOString();
}

export function buildSeedDataset(now: Date = new Date()): {
  users: SeedUser[];
  listings: SeedListing[];
  reports: SeedReport[];
} {
  const users: SeedUser[] = [
    // Admin
    {
      id: "10000000-0000-4000-8000-000000000001",
      email: "admin@foodbridge.in",
      password: "Password123!",
      role: "admin",
      orgName: "FoodBridge Pilot Ops",
      contactName: "Ananya Rao",
      phone: "+91 98450 00001",
      address: "MG Road, Bengaluru 560001",
      lat: 12.9756,
      lng: 77.6066,
      verified: true,
    },
    // 5 Donors across Bengaluru
    {
      id: "20000000-0000-4000-8000-000000000001",
      email: "donor1@foodbridge.in",
      password: "Password123!",
      role: "donor",
      orgName: "Annapoorna Grand Caterers",
      contactName: "Ramesh Kulkarni",
      phone: "+91 98451 11001",
      address: "80 Feet Rd, Koramangala 4th Block, Bengaluru 560034",
      lat: 12.9352,
      lng: 77.6245,
      verified: true,
    },
    {
      id: "20000000-0000-4000-8000-000000000002",
      email: "donor2@foodbridge.in",
      password: "Password123!",
      role: "donor",
      orgName: "Campus Central Hostel Mess",
      contactName: "Suresh Nair",
      phone: "+91 98451 11002",
      address: "CV Raman Rd, Malleswaram, Bengaluru 560012",
      lat: 13.0219,
      lng: 77.5671,
      verified: true,
    },
    {
      id: "20000000-0000-4000-8000-000000000003",
      email: "donor3@foodbridge.in",
      password: "Password123!",
      role: "donor",
      orgName: "Royal Orchid Wedding Hall",
      contactName: "Meera Deshmukh",
      phone: "+91 98451 11003",
      address: "100 Feet Rd, Indiranagar, Bengaluru 560038",
      lat: 12.9784,
      lng: 77.6408,
      verified: true,
    },
    {
      id: "20000000-0000-4000-8000-000000000004",
      email: "donor4@foodbridge.in",
      password: "Password123!",
      role: "donor",
      orgName: "Dakshin Spice Kitchen",
      contactName: "Vikram Shetty",
      phone: "+91 98451 11004",
      address: "11th Main, Jayanagar 4th Block, Bengaluru 560011",
      lat: 12.9299,
      lng: 77.5824,
      verified: true,
    },
    {
      id: "20000000-0000-4000-8000-000000000005",
      email: "donor5@foodbridge.in",
      password: "Password123!",
      role: "donor",
      orgName: "GreenLeaf Tech Park Cafeteria",
      contactName: "Priya Menon",
      phone: "+91 98451 11005",
      address: "ITPL Main Rd, Whitefield, Bengaluru 560066",
      lat: 12.9698,
      lng: 77.7499,
      verified: true,
    },
    // 5 NGOs (4 verified + 1 pending admin verification)
    {
      id: "30000000-0000-4000-8000-000000000001",
      email: "ngo1@foodbridge.in",
      password: "Password123!",
      role: "ngo",
      orgName: "Akshaya Hope Foundation",
      contactName: "Kavita Joshi",
      phone: "+91 98452 22001",
      address: "20th Main, Koramangala 6th Block, Bengaluru 560095",
      lat: 12.9385,
      lng: 77.6192,
      verified: true,
    },
    {
      id: "30000000-0000-4000-8000-000000000002",
      email: "ngo2@foodbridge.in",
      password: "Password123!",
      role: "ngo",
      orgName: "Bengaluru Night Shelter Trust",
      contactName: "Arjun Verma",
      phone: "+91 98452 22002",
      address: "Tasker Town, Shivajinagar, Bengaluru 560051",
      lat: 12.9857,
      lng: 77.6057,
      verified: true,
    },
    {
      id: "30000000-0000-4000-8000-000000000003",
      email: "ngo3@foodbridge.in",
      password: "Password123!",
      role: "ngo",
      orgName: "Karuna Community Kitchen",
      contactName: "Deepa Krishnan",
      phone: "+91 98452 22003",
      address: "South End Circle, Jayanagar, Bengaluru 560004",
      lat: 12.9363,
      lng: 77.5791,
      verified: true,
    },
    {
      id: "30000000-0000-4000-8000-000000000004",
      email: "ngo4@foodbridge.in",
      password: "Password123!",
      role: "ngo",
      orgName: "Seva Bharat Childrens Home",
      contactName: "Nikhil Hegde",
      phone: "+91 98452 22004",
      address: "27th Main, HSR Layout Sector 1, Bengaluru 560102",
      lat: 12.9121,
      lng: 77.6446,
      verified: true,
    },
    {
      id: "30000000-0000-4000-8000-000000000005",
      email: "ngo5@foodbridge.in",
      password: "Password123!",
      role: "ngo",
      orgName: "Sunrise Outreach Collective",
      contactName: "Farhan Ali",
      phone: "+91 98452 22005",
      address: "Brookefield Main Rd, Whitefield, Bengaluru 560037",
      lat: 12.9668,
      lng: 77.7176,
      verified: false, // Pending admin verification for demo
    },
  ];

  const donorMap = new Map(users.filter((u) => u.role === "donor").map((u) => [u.id, u]));

  const makeListing = (params: {
    index: number;
    donorIdx: number;
    title: string;
    foodType: FoodType;
    vegFlag: boolean;
    quantity: number;
    unit: QuantityUnit;
    preparedOffsetH: number;
    safeOffsetH: number;
    pickupEndOffsetH?: number;
    notes: string;
    status: ListingStatus;
    claimedByIdx?: number | null;
    claimedOffsetH?: number | null;
    collectedOffsetH?: number | null;
    actualQuantity?: number | null;
    daysAgo?: number;
  }): SeedListing => {
    const donor = donorMap.get(`20000000-0000-4000-8000-00000000000${params.donorIdx}`)!;
    const base = params.daysAgo ? new Date(now.getTime() - params.daysAgo * 86_400_000) : now;
    const preparedAt = offsetHours(base, params.preparedOffsetH);
    const safeUntil = offsetHours(base, params.safeOffsetH);
    const pickupWindowStart = offsetHours(base, Math.max(params.preparedOffsetH, 0));
    const pickupWindowEnd = offsetHours(
      base,
      params.pickupEndOffsetH ?? params.safeOffsetH
    );
    const claimedBy = params.claimedByIdx
      ? `30000000-0000-4000-8000-00000000000${params.claimedByIdx}`
      : null;

    return {
      id: `40000000-0000-4000-8000-${String(params.index).padStart(12, "0")}`,
      donorId: donor.id,
      title: params.title,
      foodType: params.foodType,
      vegFlag: params.vegFlag,
      quantity: params.quantity,
      unit: params.unit,
      quantityKg: quantityToKg(params.quantity, params.unit),
      preparedAt,
      safeUntil,
      pickupAddress: donor.address,
      lat: donor.lat,
      lng: donor.lng,
      pickupWindowStart,
      pickupWindowEnd,
      photoUrl: null,
      notes: params.notes,
      status: params.status,
      claimedBy,
      claimedAt:
        params.claimedOffsetH !== undefined && params.claimedOffsetH !== null
          ? offsetHours(base, params.claimedOffsetH)
          : null,
      collectedAt:
        params.collectedOffsetH !== undefined && params.collectedOffsetH !== null
          ? offsetHours(base, params.collectedOffsetH)
          : null,
      collectedBy:
        params.status === "collected" ? claimedBy ?? donor.id : null,
      actualQuantity: params.actualQuantity ?? null,
      createdAt: offsetHours(base, params.preparedOffsetH + 0.1),
    };
  };

  // 20 listings in varied states (8 available, 3 claimed, 6 collected, 2 expired, 1 cancelled)
  const listings: SeedListing[] = [
    // --- 8 Available ---
    makeListing({
      index: 1,
      donorIdx: 1,
      title: "Veg Pulao, Dal Fry & Chapati Trays",
      foodType: "cooked_meals",
      vegFlag: true,
      quantity: 28,
      unit: "kg",
      preparedOffsetH: -1.5,
      safeOffsetH: 2.2,
      notes: "Packed in 4 sealed stainless steel gastronorm containers. Bring thermal boxes.",
      status: "available",
    }),
    makeListing({
      index: 2,
      donorIdx: 3,
      title: "Wedding Buffet Paneer Butter Masala & Naan",
      foodType: "cooked_meals",
      vegFlag: true,
      quantity: 120,
      unit: "servings",
      preparedOffsetH: -1,
      safeOffsetH: 3.5,
      notes: "Fresh untouched buffet trays from banquet kitchen back door.",
      status: "available",
    }),
    makeListing({
      index: 3,
      donorIdx: 4,
      title: "Steamed Idli, Sambar & Coconut Chutney",
      foodType: "cooked_meals",
      vegFlag: true,
      quantity: 45,
      unit: "servings",
      preparedOffsetH: -2,
      safeOffsetH: 1.4,
      notes: "Urgent pickup — sambar is hot in sealed cans.",
      status: "available",
    }),
    makeListing({
      index: 4,
      donorIdx: 2,
      title: "Hostel Mess Steamed Rice & Rajma Curry",
      foodType: "cooked_meals",
      vegFlag: true,
      quantity: 35,
      unit: "kg",
      preparedOffsetH: -1.2,
      safeOffsetH: 4.0,
      notes: "Available near Block B mess loading bay.",
      status: "available",
    }),
    makeListing({
      index: 5,
      donorIdx: 5,
      title: "Corporate Lunch Chicken Biryani & Raita",
      foodType: "cooked_meals",
      vegFlag: false,
      quantity: 22,
      unit: "kg",
      preparedOffsetH: -1,
      safeOffsetH: 3.0,
      notes: "Sealed foil trays kept in warmer at 65C. Gate pass ready at security.",
      status: "available",
    }),
    makeListing({
      index: 6,
      donorIdx: 3,
      title: "Assorted Croissants, Multigrain Loaves & Buns",
      foodType: "bakery",
      vegFlag: true,
      quantity: 14,
      unit: "kg",
      preparedOffsetH: -0.8,
      safeOffsetH: 5.0,
      notes: "Individually boxed bakery surplus from morning conference.",
      status: "available",
    }),
    makeListing({
      index: 7,
      donorIdx: 1,
      title: "Cut Seasonal Fruits & Bottled Buttermilk",
      foodType: "fruits_veg",
      vegFlag: true,
      quantity: 18,
      unit: "kg",
      preparedOffsetH: -0.5,
      safeOffsetH: 4.5,
      notes: "Chilled crates, ready for immediate pickup.",
      status: "available",
    }),
    makeListing({
      index: 8,
      donorIdx: 4,
      title: "Packed Mini Meals (Curd Rice & Lemon Rice)",
      foodType: "packaged",
      vegFlag: true,
      quantity: 60,
      unit: "servings",
      preparedOffsetH: -1.8,
      safeOffsetH: 2.8,
      notes: "60 sealed food-grade meal boxes with spoons.",
      status: "available",
    }),

    // --- 3 Claimed ---
    makeListing({
      index: 9,
      donorIdx: 1,
      title: "South Indian Thali Surplus (Sambar, Rasam, Rice)",
      foodType: "cooked_meals",
      vegFlag: true,
      quantity: 30,
      unit: "kg",
      preparedOffsetH: -1.5,
      safeOffsetH: 3.0,
      notes: "NGO van arriving shortly.",
      status: "claimed",
      claimedByIdx: 1,
      claimedOffsetH: -0.3,
    }),
    makeListing({
      index: 10,
      donorIdx: 2,
      title: "Breakfast Poha & Boiled Eggs",
      foodType: "cooked_meals",
      vegFlag: false,
      quantity: 55,
      unit: "servings",
      preparedOffsetH: -2,
      safeOffsetH: 2.0,
      notes: "Separate containers for veg poha and eggs.",
      status: "claimed",
      claimedByIdx: 2,
      claimedOffsetH: -0.5,
    }),
    makeListing({
      index: 11,
      donorIdx: 4,
      title: "Whole Wheat Sandwich Boxes & Juice Packs",
      foodType: "bakery",
      vegFlag: true,
      quantity: 16,
      unit: "kg",
      preparedOffsetH: -1,
      safeOffsetH: 4.2,
      notes: "Stacked in 3 crates at reception.",
      status: "claimed",
      claimedByIdx: 3,
      claimedOffsetH: -0.2,
    }),

    // --- 6 Collected (across past 4 weeks for rich Impact Dashboard & Recharts weekly chart) ---
    makeListing({
      index: 12,
      donorIdx: 3,
      title: "Reception Dinner Veg Biryani & Mirchi Ka Salan",
      foodType: "cooked_meals",
      vegFlag: true,
      quantity: 52,
      unit: "kg",
      preparedOffsetH: -4,
      safeOffsetH: 1,
      notes: "Collected smoothly by Akshaya Hope Foundation.",
      status: "collected",
      claimedByIdx: 1,
      claimedOffsetH: -3,
      collectedOffsetH: -2,
      actualQuantity: 50,
      daysAgo: 1,
    }),
    makeListing({
      index: 13,
      donorIdx: 2,
      title: "Hostel Dinner Rotis, Dal Tadka & Jeera Rice",
      foodType: "cooked_meals",
      vegFlag: true,
      quantity: 38,
      unit: "kg",
      preparedOffsetH: -4,
      safeOffsetH: 1,
      notes: "Served at evening shelter kitchen.",
      status: "collected",
      claimedByIdx: 2,
      claimedOffsetH: -3.2,
      collectedOffsetH: -2.1,
      actualQuantity: 38,
      daysAgo: 4,
    }),
    makeListing({
      index: 14,
      donorIdx: 5,
      title: "Cafeteria Buffet Pasta, Bread Rolls & Salad",
      foodType: "cooked_meals",
      vegFlag: true,
      quantity: 95,
      unit: "servings",
      preparedOffsetH: -3.5,
      safeOffsetH: 1.5,
      notes: "All 95 boxes distributed within 45 mins.",
      status: "collected",
      claimedByIdx: 4,
      claimedOffsetH: -2.5,
      collectedOffsetH: -1.5,
      actualQuantity: 92,
      daysAgo: 8,
    }),
    makeListing({
      index: 15,
      donorIdx: 1,
      title: "Corporate Seminar Snacks & Veg Cutlets",
      foodType: "bakery",
      vegFlag: true,
      quantity: 24,
      unit: "kg",
      preparedOffsetH: -3,
      safeOffsetH: 2,
      notes: "Cleanly packed in aluminium trays.",
      status: "collected",
      claimedByIdx: 1,
      claimedOffsetH: -2,
      collectedOffsetH: -1,
      actualQuantity: 24,
      daysAgo: 12,
    }),
    makeListing({
      index: 16,
      donorIdx: 4,
      title: "Festival Sadhya Rice, Avial & Payasam",
      foodType: "cooked_meals",
      vegFlag: true,
      quantity: 44,
      unit: "kg",
      preparedOffsetH: -4,
      safeOffsetH: 1.5,
      notes: "Delivered to Jayanagar elderly care home.",
      status: "collected",
      claimedByIdx: 3,
      claimedOffsetH: -3,
      collectedOffsetH: -1.8,
      actualQuantity: 42,
      daysAgo: 17,
    }),
    makeListing({
      index: 17,
      donorIdx: 3,
      title: "Sangeet Night Paneer Tikka & Dal Makhani",
      foodType: "cooked_meals",
      vegFlag: true,
      quantity: 64,
      unit: "kg",
      preparedOffsetH: -4.5,
      safeOffsetH: 1,
      notes: "Two NGO vans picked up together.",
      status: "collected",
      claimedByIdx: 2,
      claimedOffsetH: -3.5,
      collectedOffsetH: -2,
      actualQuantity: 61,
      daysAgo: 23,
    }),

    // --- 2 Expired ---
    makeListing({
      index: 18,
      donorIdx: 5,
      title: "Morning Upma & Chutney Cups",
      foodType: "cooked_meals",
      vegFlag: true,
      quantity: 12,
      unit: "kg",
      preparedOffsetH: -7,
      safeOffsetH: -1.5,
      notes: "Auto-expired after safe-until window elapsed.",
      status: "expired",
    }),
    makeListing({
      index: 19,
      donorIdx: 2,
      title: "Afternoon Curd & Fruit Bowls",
      foodType: "beverages",
      vegFlag: true,
      quantity: 30,
      unit: "servings",
      preparedOffsetH: -6.5,
      safeOffsetH: -0.8,
      notes: "Auto-expired because no pickup arrived before safe deadline.",
      status: "expired",
    }),

    // --- 1 Cancelled ---
    makeListing({
      index: 20,
      donorIdx: 1,
      title: "Evening Tea Snacks & Biscuits",
      foodType: "packaged",
      vegFlag: true,
      quantity: 10,
      unit: "kg",
      preparedOffsetH: -2,
      safeOffsetH: 3.5,
      notes: "Cancelled by donor because staff distributed locally.",
      status: "cancelled",
    }),
  ];

  const reports: SeedReport[] = [
    {
      id: "50000000-0000-4000-8000-000000000001",
      listingId: "40000000-0000-4000-8000-000000000012",
      reporterId: "30000000-0000-4000-8000-000000000001",
      rating: 5,
      reason: "Excellent packaging & hygiene",
      details: "Food was hot, neatly sealed, and loading staff helped us load in 5 minutes.",
      resolved: true,
      createdAt: offsetDays(now, -1),
    },
    {
      id: "50000000-0000-4000-8000-000000000002",
      listingId: "40000000-0000-4000-8000-000000000014",
      reporterId: "30000000-0000-4000-8000-000000000004",
      rating: 3,
      reason: "Pickup gate delay",
      details: "Security took 20 minutes to clear pickup pass; food quality itself was good.",
      resolved: false,
      createdAt: offsetDays(now, -8),
    },
  ];

  return { users, listings, reports };
}
