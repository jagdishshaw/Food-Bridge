import { Resend } from "resend";
import type { EmailMessage, EmailProvider, EmailSendResult } from "./types";

export class ResendEmailProvider implements EmailProvider {
  readonly name = "resend";
  private client: Resend;
  private from: string;

  constructor(apiKey: string, from: string) {
    this.client = new Resend(apiKey);
    this.from = from;
  }

  async send(message: EmailMessage): Promise<EmailSendResult> {
    try {
      const { error } = await this.client.emails.send({
        from: this.from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });

      if (error) {
        return {
          provider: this.name,
          status: "failed",
          errorMessage: error.message,
        };
      }

      return { provider: this.name, status: "sent" };
    } catch (err) {
      return {
        provider: this.name,
        status: "failed",
        errorMessage: err instanceof Error ? err.message : "Resend send failed",
      };
    }
  }
}
