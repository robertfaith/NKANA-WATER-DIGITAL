import { z } from "zod";

/** Zambian mobile numbers start with 9, 7 or 5 (after the leading 0). */
const phone9 = z.string().regex(/^[579]\d{8}$/, "Enter a valid 9-digit mobile number.");

/** Forms send numbers as text. Empty text must not turn into 0. */
const formNumber = (message: string) =>
  z
    .union([z.number(), z.string().trim().min(1, message)], { errorMap: () => ({ message }) })
    .transform(Number)
    .refine(Number.isFinite, message);

/** Worst GPS reading accepted. Keep the same as MAX_ACCURACY_METRES in the mobile app. */
export const MAX_ACCURACY_METRES = 50;

const NO_GPS = "The exact GPS location is required.";
const gpsFields = {
  latitude: formNumber(NO_GPS).refine((v) => v >= -90 && v <= 90, NO_GPS),
  longitude: formNumber(NO_GPS).refine((v) => v >= -180 && v <= 180, NO_GPS),
  accuracyMetres: formNumber(NO_GPS).refine(
    (v) => v >= 0 && v <= MAX_ACCURACY_METRES,
    "The GPS reading is not accurate enough. Move into the open and try again.",
  ),
};

export const consumptionQuery = z.object({
  period: z.enum(["day", "week", "month"]),
  offset: z.coerce.number().int().min(-100).max(0).default(0),
});

export const contactBody = z.object({
  email: z.union([z.literal(""), z.string().trim().email("Enter a valid email address.")]),
  address: z.string().trim().min(5, "Enter your residential address.").max(160),
});

export const phoneOtpBody = z.object({ phone: phone9 });
export const phoneVerifyBody = z.object({ phone: phone9, code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code.") });

export const paymentBody = z.object({
  amount: z.number().positive().max(50000).multipleOf(0.01),
  method: z.enum(["mtn", "airtel", "zamtel", "bank"]),
  kind: z.enum(["bill", "credit"]),
  payerNumber: phone9.optional(),
});

export const complaintBody = z.object({
  category: z.string().trim().min(1).max(80),
  subject: z.string().trim().min(5).max(80),
  description: z.string().trim().min(20).max(600),
  contactNumber: phone9,
});

export const leakBody = z.object({
  leakType: z.string().trim().min(1).max(80),
  location: z.string().trim().min(5).max(120),
  description: z.string().trim().min(10).max(500),
  contactNumber: phone9,
  ...gpsFields,
});

export const sewerBody = z.object({
  problemType: z.string().trim().min(1).max(80),
  location: z.string().trim().min(5).max(120),
  description: z.string().trim().min(10).max(500),
  contactNumber: phone9,
  // multipart forms send text, JSON clients may send a boolean
  overflowing: z
    .any()
    .refine((v) => typeof v === "boolean" || v === "true" || v === "false")
    .transform((v): boolean => v === true || v === "true"),
  ...gpsFields,
});

export const applicationBody = z.object({
  fullName: z.string().trim().min(3).max(120),
  nrc: z.string().trim().regex(/^\d{6}\/\d{2}\/\d$/, "Enter your NRC in the format 123456/10/1."),
  phone: phone9,
  email: z.string().trim().email(),
  propertyAddress: z.string().trim().min(8).max(160),
  applicationType: z.string().trim().min(1).max(80),
});

export const notificationPrefBody = z.object({
  category: z.enum(["billing", "supply", "alert", "request", "tip"]),
  enabled: z.boolean(),
});
