import { CustomerContext, NotImplementedError } from "./types";

/**
 * What the routes need from your data layer. Every method receives the verified
 * CustomerContext and MUST scope every query by ctx.accountId (and ctx.userId for
 * per-user data such as notification read state). Implement with Prisma.
 */
/** Where the phone was when a leak or sewer problem was reported. */
export interface GpsInput {
  latitude: number;
  longitude: number;
  /** Radius in metres. */
  accuracyMetres: number;
}

export interface CustomerService {
  getMe(ctx: CustomerContext): Promise<unknown>;
  getProfile(ctx: CustomerContext): Promise<unknown>;
  getDashboard(ctx: CustomerContext): Promise<unknown>;
  getBills(ctx: CustomerContext): Promise<unknown>;
  getTransactions(ctx: CustomerContext): Promise<unknown>;
  getConsumption(ctx: CustomerContext, q: { period: "day" | "week" | "month"; offset: number }): Promise<unknown>;

  updateContact(ctx: CustomerContext, input: { email: string; address: string }): Promise<unknown>;
  requestPhoneChangeOtp(ctx: CustomerContext, input: { phone: string }): Promise<unknown>;
  confirmPhoneChange(ctx: CustomerContext, input: { phone: string; code: string }): Promise<unknown>;

  createPayment(
    ctx: CustomerContext,
    input: { amount: number; method: "mtn" | "airtel" | "zamtel" | "bank"; kind: "bill" | "credit"; payerNumber?: string },
  ): Promise<unknown>;

  listNotifications(ctx: CustomerContext): Promise<unknown>;
  markNotificationRead(ctx: CustomerContext, id: string): Promise<unknown>;
  markAllNotificationsRead(ctx: CustomerContext): Promise<unknown>;
  deleteNotification(ctx: CustomerContext, id: string): Promise<unknown>;
  restoreNotification(ctx: CustomerContext, id: string): Promise<unknown>;
  setNotificationPreference(ctx: CustomerContext, input: { category: string; enabled: boolean }): Promise<unknown>;

  createComplaint(
    ctx: CustomerContext,
    input: { category: string; subject: string; description: string; contactNumber: string },
    /** No photo, or one. */
    files: unknown[],
  ): Promise<unknown>;
  createLeakReport(
    ctx: CustomerContext,
    input: { leakType: string; location: string; description: string; contactNumber: string } & GpsInput,
    /** Always exactly one photo. */
    files: unknown[],
  ): Promise<unknown>;
  createSewerReport(
    ctx: CustomerContext,
    input: { problemType: string; location: string; description: string; contactNumber: string; overflowing: boolean } & GpsInput,
    /** Always exactly one photo. */
    files: unknown[],
  ): Promise<unknown>;
  createApplication(
    ctx: CustomerContext,
    input: {
      fullName: string;
      nrc: string;
      phone: string;
      email: string;
      propertyAddress: string;
      applicationType: string;
    },
    files: unknown[],
  ): Promise<unknown>;
}

const todo = (feature: string) => async (): Promise<never> => {
  throw new NotImplementedError(feature);
};

/** Default: every feature answers 501 until a real implementation is provided. No fake success. */
export const notImplementedService: CustomerService = {
  getMe: todo("Account lookup"),
  getProfile: todo("Account profile"),
  getDashboard: todo("The dashboard"),
  getBills: todo("Bills"),
  getTransactions: todo("Transactions"),
  getConsumption: todo("Water usage"),
  updateContact: todo("Profile updates"),
  requestPhoneChangeOtp: todo("Phone number changes"),
  confirmPhoneChange: todo("Phone number changes"),
  createPayment: todo("Online payments"),
  listNotifications: todo("Notifications"),
  markNotificationRead: todo("Notifications"),
  markAllNotificationsRead: todo("Notifications"),
  deleteNotification: todo("Notifications"),
  restoreNotification: todo("Notifications"),
  setNotificationPreference: todo("Notification preferences"),
  createComplaint: todo("Complaints"),
  createLeakReport: todo("Leak reports"),
  createSewerReport: todo("Sewer reports"),
  createApplication: todo("Water applications"),
};
