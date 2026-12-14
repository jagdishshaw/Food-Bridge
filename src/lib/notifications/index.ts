import { ResendEmailProvider } from "./resend";
import { NodemailerEmailProvider } from "./nodemailer";
import { LocalLogEmailProvider } from "./local";
import type { EmailProvider } from "./types";

let cachedProvider: EmailProvider | null = null;

export function getEmailProvider(): EmailProvider {
  if (cachedProvider) return cachedProvider;

  const from =
    process.env.EMAIL_FROM?.trim() || "FoodBridge <noreply@foodbridge.local>";

  if (process.env.RESEND_API_KEY?.trim()) {
    cachedProvider = new ResendEmailProvider(
      process.env.RESEND_API_KEY.trim(),
      from
    );
    return cachedProvider;
  }

  if (process.env.SMTP_HOST?.trim()) {
    cachedProvider = new NodemailerEmailProvider({
      host: process.env.SMTP_HOST.trim(),
      port: Number(process.env.SMTP_PORT || 587),
      user: process.env.SMTP_USER?.trim(),
      pass: process.env.SMTP_PASS?.trim(),
      from,
    });
    return cachedProvider;
  }

  cachedProvider = new LocalLogEmailProvider();
  return cachedProvider;
}
