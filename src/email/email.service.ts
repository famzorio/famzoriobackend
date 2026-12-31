
import {
  Injectable,
  InternalServerErrorException,
} from "@nestjs/common";

import * as nodemailer from "nodemailer";

@Injectable()
export class EmailService {
  private getTransporter() {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const from = process.env.SMTP_FROM || user;

    if (!host || !user || !pass || !from) {
      throw new InternalServerErrorException(
        "Email configuration is missing. Check SMTP_HOST, SMTP_USER, SMTP_PASS and SMTP_FROM.",
      );
    }

    return {
      transporter: nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      }),
      from,
    };
  }

  // FAMILY PERSON INVITATION EMAIL
  async sendFamilyPersonInvitation(
    email: string,
    personName: string,
    senderName: string,
    invitationUrl: string,
  ): Promise<void> {
    const { transporter, from } = this.getTransporter();

    try {
      await transporter.sendMail({
        from: `"Famzora" <${from}>`,
        to: email,
        subject: `${senderName} invited you to join Famzora`,
        text: `
Hello ${personName},

${senderName} has added you to their family on Famzora.

Join your family using this invitation link:

${invitationUrl}

This invitation expires in 7 days.

Famzorio - AI-Powered Family Intelligence
        `,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:30px;color:#222;">
            <h2 style="color:#6d5dfc;">Welcome to Famzora</h2>
            <p>Hello ${this.escapeHtml(personName)},</p>
            <p>
              <strong>${this.escapeHtml(senderName)}</strong>
              has added you to their family on Famzora.
            </p>
            <p>Join your family and connect with your relatives.</p>
            <div style="margin:30px 0;">
              <a href="${this.escapeHtml(invitationUrl)}"
                style="background:#6d5dfc;color:white;padding:14px 24px;text-decoration:none;border-radius:8px;display:inline-block;">
                Join Famzora
              </a>
            </div>
            <p>This invitation expires in 7 days.</p>
            <p style="color:#777;font-size:13px;">
              If you did not expect this invitation, you can ignore this email.
            </p>
            <hr style="border:none;border-top:1px solid #eee;margin:25px 0;" />
            <p style="color:#777;font-size:13px;">
              Famzora - AI-Powered Family Intelligence
            </p>
          </div>
        `,
      });
    } catch (error) {
      console.error("Famzora invitation email failed:", error);

      throw new InternalServerErrorException(
        "Unable to send the invitation email. Check your SMTP configuration.",
      );
    }
  }

  // SIX-DIGIT REGISTRATION OTP EMAIL
  async sendVerificationCode(
    email: string,
    code: string,
  ): Promise<void> {
    const { transporter, from } = this.getTransporter();

    try {
      await transporter.sendMail({
        from: `"Famzora" <${from}>`,
        to: email,
        subject: "Famzora - Your Email Verification Code",

        text: `
Welcome to Famzorio!

Your email verification code is: ${code}

This code expires in 60 seconds.

Do not share this code with anyone.

Famzorio - AI-Powered Family Intelligence
        `,

        html: `
          <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:30px;color:#222;border:1px solid #eee;border-radius:12px;">
            <h2 style="color:#6d5dfc;">Welcome to Famzorio!</h2>

            <p>Verify your email address using this six-digit code.</p>

            <div style="background:#f5f3ff;padding:25px;text-align:center;border-radius:10px;margin:25px 0;">
              <div style="font-size:36px;font-weight:bold;letter-spacing:12px;color:#6d5dfc;">
                ${this.escapeHtml(code)}
              </div>
            </div>

            <p style="color:#555;">
              This verification code expires in <strong>60 seconds</strong>.
            </p>

            <p style="color:#d33;font-size:13px;">
              Never share your verification code with anyone.
            </p>

            <hr style="border:none;border-top:1px solid #eee;margin:25px 0;" />

            <p style="color:#777;font-size:13px;">
              Famzorio - AI-Powered Family Intelligence
            </p>
          </div>
        `,
      });
    } catch (error) {
      console.error("Famzorio OTP email failed:", error);

      throw new InternalServerErrorException(
        "Unable to send verification email. Check your SMTP configuration.",
      );
    }
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };

      return entities[character];
    });
  }
}
