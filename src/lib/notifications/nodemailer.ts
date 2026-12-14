import nodemailer, { type Transporter } from "nodemailer";
import type { EmailMessage, EmailProvider, EmailSendResult } from "./types";

export class NodemailerEmailProvider implements EmailProvider {
  readonly name = "nodemailer";
  private transporter: Transporter;
  private from: string;

  constructor(config: {
    host: string;
    port: number;
    user?: string;
    pass?: string;
    from: string;
  }) {
    this.from = config.from;
    this.transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      auth:
        config.user && config.pass
          ? { user: config.user, pass: config.pass }
          : undefined,
    });
  }

  async send(message: EmailMessage): Promise<EmailSendResult> {
    try {
      await this.transporter.sendMail({
        from: this.from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });
      return { provider: this.name, status: "sent" };
    } catch (err) {
      return {
        provider: this.name,
        status: "failed",
        errorMessage:
          err instanceof Error ? err.message : "Nodemailer send failed",
      };
    }
  }
}
