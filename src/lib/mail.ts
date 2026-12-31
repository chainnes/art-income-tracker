export const DEFAULT_DIGEST_TO = "charlenecordero28@gmail.com";
export const DEFAULT_RESEND_FROM = "Art Income <onboarding@resend.dev>";

export type MailConfig = {
  to: string;
  gmailAddress: string;
  gmailAppPassword: string;
  resendApiKey: string;
  resendFrom: string;
};

export function readMailConfig(env: NodeJS.ProcessEnv = process.env): MailConfig {
  return {
    to: env.DIGEST_TO?.trim() || DEFAULT_DIGEST_TO,
    gmailAddress: env.GMAIL_ADDRESS?.trim() ?? "",
    gmailAppPassword: env.GMAIL_APP_PASSWORD?.trim() ?? "",
    resendApiKey: env.RESEND_API_KEY?.trim() ?? "",
    resendFrom: env.RESEND_FROM?.trim() || DEFAULT_RESEND_FROM,
  };
}

export function mailReady(config: MailConfig): { ok: boolean; reason: string } {
  if (config.resendApiKey) return { ok: true, reason: "resend" };
  if (config.gmailAddress && config.gmailAppPassword) return { ok: true, reason: "gmail" };
  return { ok: false, reason: "RESEND_API_KEY is not set and Gmail fallback secrets are missing" };
}

export async function sendDigestEmail(options: {
  subject: string;
  html: string;
  text: string;
  config?: MailConfig;
  idempotencyKey?: string;
}): Promise<{ sent: boolean; skipped: boolean; reason: string }> {
  const config = options.config ?? readMailConfig();
  const ready = mailReady(config);
  if (!ready.ok) return { sent: false, skipped: true, reason: ready.reason };

  if (config.resendApiKey) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${config.resendApiKey}`,
        "content-type": "application/json",
        ...(options.idempotencyKey ? { "idempotency-key": options.idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from: config.resendFrom,
        to: [config.to],
        subject: options.subject,
        html: options.html,
        text: options.text,
      }),
    });
    if (!response.ok) throw new Error(`Resend HTTP ${response.status}`);
    return { sent: true, skipped: false, reason: "resend" };
  }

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
