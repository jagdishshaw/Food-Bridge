import type { EmailMessage, EmailProvider, EmailSendResult } from "./types";

export class LocalLogEmailProvider implements EmailProvider {
  readonly name = "local_log";

  async send(message: EmailMessage): Promise<EmailSendResult> {
    if (process.env.NODE_ENV !== "test") {
      console.info(
        `[FoodBridge Email:${message.eventType}] To=${message.to} Subject="${message.subject}"`
      );
    }
    return {
      provider: this.name,
      status: "logged",
    };
  }
}
