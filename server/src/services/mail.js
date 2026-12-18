import nodemailer from 'nodemailer';

let transport;

export function mailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD);
}

export function sendAfterSave(res, purpose, message) {
  if (!mailConfigured()) return;
  res.once('finish', async () => {
    if (res.statusCode >= 400) return;
    try {
      const port = Number(process.env.SMTP_PORT || 465);
      transport ??= nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        requireTLS: port !== 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
      });
      await transport.sendMail({ from: process.env.SMTP_USER, ...message });
    } catch (error) {
      console.error(`Pixelsnove ${purpose} email failed`, error.code || error.name);
    }
  });
}
