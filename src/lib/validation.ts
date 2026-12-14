import { z } from "zod";
import { validateSafeWindow } from "@/lib/domain/expiry";

export const USER_ROLES = ["donor", "ngo"] as const;
export const FOOD_TYPES = [
  "cooked_meals",
  "bakery",
  "packaged",
  "fruits_veg",
  "beverages",
  "other",
] as const;
export const QUANTITY_UNITS = ["kg", "servings"] as const;

export const signupSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters.")
    .max(100, "Password is too long."),
  role: z.enum(USER_ROLES, {
    message: "Please select Donor or NGO.",
  }),
  orgName: z
    .string()
    .trim()
    .min(2, "Organization / Kitchen name is required.")
    .max(120),
  contactName: z
    .string()
    .trim()
    .min(2, "Contact person name is required.")
    .max(100),
  phone: z
    .string()
    .trim()
    .min(7, "Valid phone number is required.")
    .max(20),
  address: z.string().trim().min(5, "Pickup or NGO address is required.").max(300),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const createListingSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Food name must be at least 3 characters.")
      .max(120, "Food name cannot exceed 120 characters."),
    foodType: z.enum(FOOD_TYPES),
    vegFlag: z.boolean(),
    quantity: z.coerce
      .number()
      .positive("Quantity must be greater than 0.")
      .max(5000, "Quantity exceeds maximum single-listing limit."),
    unit: z.enum(QUANTITY_UNITS),
    preparedAt: z.string().min(1, "Prepared time is required."),
    safeUntil: z.string().min(1, "Safe-to-consume-until time is required."),
    pickupAddress: z
      .string()
      .trim()
      .min(5, "Pickup address is required.")
      .max(300),
    lat: z.coerce.number().min(-90).max(90),
    lng: z.coerce.number().min(-180).max(180),
    pickupWindowStart: z.string().min(1, "Pickup window start is required."),
    pickupWindowEnd: z.string().min(1, "Pickup window end is required."),
    photoUrl: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
    notes: z
      .string()
      .trim()
      .max(500, "Notes cannot exceed 500 characters.")
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
    safetyHygienic: z
      .boolean()
      .refine((value): value is true => value, "You must confirm the food was stored hygienically."),
    safetyCovered: z
      .boolean()
      .refine((value): value is true => value, "You must confirm the food is properly covered/sealed."),
    safetyNotServed: z
      .boolean()
      .refine((value): value is true => value, "You must confirm the food has not been previously served."),
  })
  .superRefine((data, ctx) => {
    const safeCheck = validateSafeWindow(data.preparedAt, data.safeUntil);
    if (!safeCheck.ok) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["safeUntil"],
        message: safeCheck.error ?? "Invalid safe-until window.",
      });
    }

    const startMs = new Date(data.pickupWindowStart).getTime();
    const endMs = new Date(data.pickupWindowEnd).getTime();
    const safeMs = new Date(data.safeUntil).getTime();

    if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["pickupWindowEnd"],
        message: "Pickup window start and end must be valid times.",
      });
      return;
    }

    if (endMs < startMs) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["pickupWindowEnd"],
        message: "Pickup window end must be after pickup window start.",
      });
    }

    if (!Number.isNaN(safeMs) && endMs > safeMs) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["pickupWindowEnd"],
        message: "Pickup window cannot end after the food's safe-until deadline.",
      });
    }
  });

export const collectListingSchema = z.object({
  actualQuantity: z.coerce
    .number()
    .positive("Actual collected quantity must be greater than 0.")
    .max(5000, "Quantity seems too large."),
});

export const reportSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5).nullable().optional(),
  reason: z.string().trim().min(3, "Please choose or enter a reason.").max(120),
  details: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const verifyUserSchema = z.object({
  verified: z.boolean(),
});

export const FOOD_TYPE_LABELS: Record<(typeof FOOD_TYPES)[number], string> = {
  cooked_meals: "Cooked Meals",
  bakery: "Bakery & Breads",
  packaged: "Packaged / Dry Rations",
  fruits_veg: "Fruits & Vegetables",
  beverages: "Beverages & Dairy",
  other: "Other Edible Surplus",
};
