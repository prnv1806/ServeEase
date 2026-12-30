import twilio from 'twilio';

/**
 * Send an SMS via Twilio when configured, or fall back to console logging in local dev.
 * Never throws so booking status transitions remain reliable even if SMS delivery fails.
 *
 * @param {string | null | undefined} to - Recipient phone number.
 * @param {string} message - SMS text body.
 * @returns {Promise<{ mocked: boolean; sid?: string; skipped?: boolean; error?: string }>}
 */
export async function sendSms(to, message) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const fromNumber = process.env.TWILIO_PHONE_NUMBER?.trim();

  if (!to) {
    console.log(`[SMS MOCK] To: (missing phone) | Message: ${message}`);
    return { mocked: true, skipped: true };
  }

  if (!accountSid || !authToken || !fromNumber) {
    console.log(`[SMS MOCK] To: ${to} | Message: ${message}`);
    return { mocked: true };
  }

  try {
    const client = twilio(accountSid, authToken);
    const result = await client.messages.create({
      body: message,
      from: fromNumber,
      to,
    });
    return { mocked: false, sid: result.sid };
  } catch (err) {
    console.error(`[SMS ERROR] Failed to send SMS to ${to}:`, err?.message || err);
    return { mocked: false, error: err?.message || 'Twilio send failed' };
  }
}
