import { env } from "../config/env";

/**
 * Send an SMS. In development the message is printed to the API console so you
 * can test without an SMS provider. In production this throws until you plug in
 * a real provider (Africa's Talking, Twilio, a local aggregator, etc.).
 */
export async function sendSms(to: string, message: string): Promise<void> {
  if (env.nodeEnv !== "production") {
    console.log(`\n[DEV SMS] to ${to}: ${message}\n`);
    return;
  }
  // TODO: call your SMS provider here.
  throw new Error("SMS provider is not configured.");
}
