export interface DigestMatchItem {
  companyName: string;
  stage: string;
  amountRaised: string | null;
  reason: string;
}

export interface DigestAwaitingReplyItem {
  toEmail: string;
  subject: string;
  markReplyUrl: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ id: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not configured.");
  }

  const from =
    process.env.RESEND_FROM_EMAIL || "Freshround <noreply@freshround.app>";

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
      text: params.text,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Resend API error (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { id?: string };
  return { id: data.id || "" };
}

export function buildDailyDigestEmail(params: {
  appUrl: string;
  matches: DigestMatchItem[];
  awaitingReply: DigestAwaitingReplyItem[];
}): { subject: string; html: string; text: string } {
  const { appUrl, matches, awaitingReply } = params;
  const reviewUrl = `${appUrl}/app/matches`;
  const settingsUrl = `${appUrl}/app/profile`;

  const subject =
    matches.length > 0
      ? `Freshround: ${matches.length} startup match${matches.length === 1 ? "" : "es"} today`
      : "Freshround: Quick check-in on your sent outreach";

  const matchBlocksHtml = matches
    .map((m) => {
      const meta = [m.stage !== "unknown" ? m.stage : null, m.amountRaised]
        .filter(Boolean)
        .join(" · ");
      return `
        <tr>
          <td style="padding:14px 16px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;">
            <div style="font-size:16px;font-weight:600;color:#0f172a;">${escapeHtml(
              m.companyName
            )}</div>
            ${
              meta
                ? `<div style="margin-top:2px;font-size:12px;color:#475569;">${escapeHtml(
                    meta
                  )}</div>`
                : ""
            }
            <div style="margin-top:8px;font-size:14px;line-height:1.5;color:#1e293b;">${escapeHtml(
              m.reason
            )}</div>
          </td>
        </tr>
        <tr><td style="height:10px;"></td></tr>
      `;
    })
    .join("");

  const replyBlocksHtml = awaitingReply
    .map(
      (item) => `
        <tr>
          <td style="padding:12px 14px;border:1px solid #e2e8f0;border-radius:10px;background:#ffffff;">
            <div style="font-size:14px;font-weight:600;color:#0f172a;">${escapeHtml(
              item.subject
            )}</div>
            <div style="margin-top:2px;font-size:12px;color:#475569;">To: ${escapeHtml(
              item.toEmail
            )}</div>
            <div style="margin-top:10px;">
              <a href="${escapeHtml(
                item.markReplyUrl
              )}" style="display:inline-block;padding:8px 14px;border-radius:8px;background:#0f766e;color:#ffffff;font-size:13px;font-weight:500;text-decoration:none;">Got a reply</a>
            </div>
          </td>
        </tr>
        <tr><td style="height:8px;"></td></tr>
      `
    )
    .join("");

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#ffffff;">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;">
          <tr>
            <td style="padding-bottom:16px;font-size:22px;font-weight:600;color:#0f766e;">freshround</td>
          </tr>
          ${
            matches.length > 0
              ? `
          <tr>
            <td style="padding-bottom:12px;font-size:18px;font-weight:600;color:#0f172a;">Today's startup matches</td>
          </tr>
          ${matchBlocksHtml}
          <tr>
            <td style="padding:8px 0 24px 0;">
              <a href="${escapeHtml(
                reviewUrl
              )}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#0f766e;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;">Review drafts</a>
            </td>
          </tr>`
              : ""
          }
          ${
            awaitingReply.length > 0
              ? `
          <tr>
            <td style="padding-top:8px;padding-bottom:6px;font-size:16px;font-weight:600;color:#0f172a;">Awaiting reply</td>
          </tr>
          <tr>
            <td style="padding-bottom:12px;font-size:13px;color:#475569;">Heard back from a founder? Tap below to stop scheduled follow-ups immediately.</td>
          </tr>
          ${replyBlocksHtml}`
              : ""
          }
          <tr>
            <td style="padding-top:20px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
              Manage digest settings in <a href="${escapeHtml(
                settingsUrl
              )}" style="color:#0f766e;">Profile</a>.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const textLines: string[] = ["Freshround Daily Digest", ""];
  if (matches.length > 0) {
    textLines.push("Today's matches:");
    for (const m of matches) {
      textLines.push(`- ${m.companyName} (${m.stage}): ${m.reason}`);
    }
    textLines.push(`Review drafts: ${reviewUrl}`, "");
  }
  if (awaitingReply.length > 0) {
    textLines.push("Awaiting reply (one-click stop follow-ups):");
    for (const item of awaitingReply) {
      textLines.push(
        `- ${item.subject} (${item.toEmail}) -> Got a reply: ${item.markReplyUrl}`
      );
    }
    textLines.push("");
  }
  textLines.push(`Digest settings: ${settingsUrl}`);

  return { subject, html, text: textLines.join("\n") };
}
