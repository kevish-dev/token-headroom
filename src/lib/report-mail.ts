import nodemailer from "nodemailer";
import { publicOrigin } from "./report-links";

export async function sendReportEmail(email: string, reportId: string) {
  const { SMTP_HOST: host, SMTP_FROM: from, SMTP_USER: user, SMTP_PASSWORD: pass } = process.env;
  const port = Number(process.env.SMTP_PORT || "587");
  if (!host || !from || !Number.isInteger(port) || port < 1 || port > 65535 || Boolean(user) !== Boolean(pass)) {
    throw new Error("SMTP settings are incomplete.");
  }

  // Local integration tests can use a loopback capture sink. Remote SMTP always requires TLS.
  const testSink = process.env.NODE_ENV === "test" && host === "127.0.0.1";
  const transport = nodemailer.createTransport({
    host, port,
    secure: port === 465,
    requireTLS: !testSink && port !== 465,
    auth: user && pass ? { user, pass } : undefined,
    connectionTimeout: 4000,
    greetingTimeout: 4000,
    socketTimeout: 5000,
    dnsTimeout: 4000,
  });
  try {
    const url = new URL(`/report/${reportId}`, publicOrigin());
    const result = await transport.sendMail({
      from, to: email, subject: "Your TokenHeadroom cost report",
      text: `Your saved TokenHeadroom cost estimate is available at:

${url.href}

Anyone with this link can view the report. Estimates use the rates and assumptions shown when the report was created.
`,
      disableFileAccess: true, disableUrlAccess: true,
    });
    if (!result.accepted.length) throw new Error("SMTP did not accept the recipient.");
  } finally {
    transport.close();
  }
}
