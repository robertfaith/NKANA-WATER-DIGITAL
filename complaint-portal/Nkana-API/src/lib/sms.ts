import { prisma } from '../config/db';
import { config } from '../config/env';

async function deliver(to: string, body: string) {
  const response = await fetch('https://api.africastalking.com/version1/messaging', {
    method: 'POST',
    headers: { apiKey: config.SMS_API_KEY!, Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      username: config.SMS_USERNAME!,
      to,
      message: body,
      ...(config.SMS_SENDER && { from: config.SMS_SENDER }),
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await response.json().catch(() => null)) as
    | { SMSMessageData?: { Recipients?: { status: string }[] } }
    | null;
  const status = data?.SMSMessageData?.Recipients?.[0]?.status;
  if (!response.ok || status !== 'Success') throw new Error(status ?? `Provider answered ${response.status}`);
}

/** Saves the message. The background job sends it, so a slow provider never holds anyone up. */
export const queueSms = (to: string, body: string) =>
  prisma.smsMessage.create({ data: { to, body, status: config.SMS_PROVIDER === 'none' ? 'not_configured' : 'queued' } });

/** Login codes are sent straight away and are never saved in readable form. */
export async function sendCode(to: string, code: string) {
  if (config.SMS_PROVIDER !== 'none')
    return deliver(to, `Nkana Water: your code is ${code}. It expires in 5 minutes. Never share it.`);
  if (config.NODE_ENV === 'production') throw new Error('Text messages are not set up');
  if (config.NODE_ENV === 'development') console.log(`\n[TEST CODE] ${to}: ${code}\n`);
}

export async function sendQueuedSms() {
  if (config.SMS_PROVIDER === 'none') return;
  const waiting = await prisma.smsMessage.findMany({ where: { status: 'queued' }, orderBy: { createdAt: 'asc' }, take: 50 });
  for (const sms of waiting) {
    // Claim it first, so it can never be sent twice
    const claimed = await prisma.smsMessage.updateMany({
      where: { id: sms.id, status: 'queued', attempts: sms.attempts },
      data: { status: 'sending', attempts: { increment: 1 } },
    });
    if (claimed.count === 0) continue;
    try {
      await deliver(sms.to, sms.body);
      await prisma.smsMessage.update({ where: { id: sms.id }, data: { status: 'sent', sentAt: new Date(), error: null } });
    } catch (error) {
      await prisma.smsMessage.update({
        where: { id: sms.id },
        data: { status: sms.attempts + 1 >= 3 ? 'failed' : 'queued', error: String((error as Error).message).slice(0, 200) },
      });
    }
  }
}
