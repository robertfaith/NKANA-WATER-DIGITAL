import { Router } from "express";
import * as ctrl from "../controllers/auth.controller";
import { requireAuth } from "../middleware/auth";
import { lookupLimiter, otpRequestLimiter, otpVerifyLimiter } from "../middleware/rateLimit";
import { validate } from "../middleware/validate";
import { lookupSchema, otpRequestSchema, otpVerifySchema } from "../validators/auth.validator";

const router = Router();

router.post("/lookup", lookupLimiter, validate(lookupSchema), ctrl.lookup);
router.post("/otp/request", otpRequestLimiter, validate(otpRequestSchema), ctrl.requestOtp);
router.post("/otp/verify", otpVerifyLimiter, validate(otpVerifySchema), ctrl.verifyOtp);
router.get("/me", requireAuth, ctrl.me);

export default router;
