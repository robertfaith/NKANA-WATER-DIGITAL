import "dotenv/config";

const required = (key: string): string => {
  const v = process.env[key];
  if (!v) throw new Error(`Missing required env var: ${key}`);
  return v;
};

export const env = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: process.env.NODE_ENV ?? "development",
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  otpSecret: required("OTP_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  customerJwtIssuer: process.env.CUSTOMER_JWT_ISSUER ?? "nkana-api",
  customerJwtAudience: process.env.CUSTOMER_JWT_AUDIENCE ?? "nkana-customer-app",
};
