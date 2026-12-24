import rateLimit from "express-rate-limit";

const make = (windowMinutes: number, max: number) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many attempts. Please try again later." },
  });

export const lookupLimiter = make(1, 20);
export const otpRequestLimiter = make(10, 8);
export const otpVerifyLimiter = make(10, 15);
