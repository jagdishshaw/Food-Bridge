import type { NotificationEventType } from "@/types/domain";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
  eventType: NotificationEventType;
  listingId?: string | null;
  recipientId?: string | null;
  payload?: Record<string, unknown>;
}

export interface EmailSendResult {
  provider: string;
  status: "sent" | "logged" | "failed";
  errorMessage?: string;
}

export interface EmailProvider {
  readonly name: string;
  send(message: EmailMessage): Promise<EmailSendResult>;
}
