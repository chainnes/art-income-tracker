export type MailConfig = {
  to: string;
  gmailAddress: string;
  gmailAppPassword: string;
  resendApiKey: string;
  digestFrom: string;
};

export function readMailConfig(env: NodeJS.ProcessEnv = process.env): MailConfig {
  return {
    to: env.DIGEST_TO?.trim() ?? "",
    gmailAddress: env.GMAIL_ADDRESS?.trim() ?? "",
    gmailAppPassword: env.GMAIL_APP_PASSWORD?.trim() ?? "",
    resendApiKey: env.RESEND_API_KEY?.trim() ?? "",
    digestFrom: env.DIGEST_FROM?.trim() ?? "",
  };
}

export function mailReady(config: MailConfig): { ok: boolean; reason: string } {
  if (!config.to) return { ok: false, reason: "DIGEST_TO is not set" };
  if (config.gmailAddress && config.gmailAppPassword) return { ok: true, reason: "gmail" };
  if (config.resendApiKey && config.digestFrom) return { ok: true, reason: "resend" };
  return { ok: false, reason: "Email secrets are not set yet" };
}

export async function sendDigestEmail(options: {
  subject: string;
  html: string;
  text: string;
  config?: MailConfig;
}): Promise<{ sent: boolean; skipped: boolean; reason: string }> {
  const config = options.config ?? readMailConfig();
  const ready = mailReady(config);
  if (!ready.ok) return { sent: false, skipped: true, reason: ready.reason };

  if (config.gmailAddress && config.gmailAppPassword) {
    const nodemailer = await import("nodemailer");
    const transport = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: config.gmailAddress, pass: config.gmailAppPassword },
    });
    await transport.sendMail({
      from: config.gmailAddress,
      to: config.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
    return { sent: true, skipped: false, reason: "gmail" };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${config.resendApiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: config.digestFrom,
      to: [config.to],
      subject: options.subject,
      html: options.html,
      text: options.text,
    }),
  });
  if (!response.ok) throw new Error(`Resend HTTP ${response.status}`);
  return { sent: true, skipped: false, reason: "resend" };
}
