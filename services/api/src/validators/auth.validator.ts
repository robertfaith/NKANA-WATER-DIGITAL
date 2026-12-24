import { z } from "zod";

const method = z.enum(["registered", "update", "tenant"]);
const phone9 = z.string().regex(/^\d{9}$/, "Enter a valid 9-digit mobile number.");
const accountNumber = z.string().trim().min(3).max(40);

export const lookupSchema = z.object({
  meterOrAccount: z.string().trim().min(3).max(40),
});

const otpBase = z.object({
  accountNumber,
  method,
  phone: phone9.optional(),
});

const needsPhone = (v: { method: string; phone?: string }) =>
  v.method === "registered" || !!v.phone;

export const otpRequestSchema = otpBase.refine(needsPhone, {
  message: "Mobile number is required.",
  path: ["phone"],
});

export const otpVerifySchema = otpBase
  .extend({ code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code.") })
  .refine(needsPhone, { message: "Mobile number is required.", path: ["phone"] });
