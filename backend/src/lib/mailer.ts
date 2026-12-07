import nodemailer from 'nodemailer';
import { env } from '../config/env';

interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
}

const hasSmtp = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

const transporter = hasSmtp
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    })
  : null;

export async function sendEmail(options: SendMailOptions): Promise<void> {
  if (!transporter) {
    console.info(
      `[DEV MAIL] To: ${options.to} | Subject: ${options.subject}\n${options.text}`
    );
    return;
  }

  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
  });
}
