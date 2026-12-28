/* =============================================================
   Moderator alerts for Ummah.
   Sends a short notice when something is reported or held for review,
   so nothing waits until a moderator happens to open the queue.

   Set either or both as Worker secrets (wrangler secret put NAME):
     RESEND_API_KEY + ALERT_EMAIL   email through Resend (resend.com)
     ALERT_NTFY_URL                 a push to a phone through ntfy (ntfy.sh/your-topic)
   With neither set, alerts are skipped and moderation works as before.
   ============================================================= */

export function alertsEnabled(env) {
  return !!((env.RESEND_API_KEY && env.ALERT_EMAIL) || env.ALERT_NTFY_URL);
}

export async function sendAlert(env, subject, text) {
  const jobs = [];
  if (env.RESEND_API_KEY && env.ALERT_EMAIL) {
    jobs.push(fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.ALERT_FROM || 'Noor moderation <onboarding@resend.dev>',
        to: [env.ALERT_EMAIL],
        subject,
        text
      })
    }));
  }
  if (env.ALERT_NTFY_URL) {
    jobs.push(fetch(env.ALERT_NTFY_URL, {
      method: 'POST',
      headers: { Title: subject, Tags: 'warning' },
      body: text
    }));
  }
  const results = await Promise.allSettled(jobs);
  for (const r of results) {
    if (r.status === 'rejected') console.error('alert failed', r.reason);
    else if (!r.value.ok) console.error('alert failed', r.value.status);
  }
}

// Runs the alert after the response is sent, so a slow mail service never delays the app.
export function queueAlert(env, ctx, subject, text) {
  if (!alertsEnabled(env)) return;
  const job = sendAlert(env, subject, text).catch(e => console.error('alert failed', e));
  if (ctx && ctx.waitUntil) ctx.waitUntil(job);
}
