/**
 * Email delivery via Resend.
 *
 * Currently used for the email-verification OTP at signup. The Resend
 * client is created lazily so the package can be imported in contexts
 * where RESEND_API_KEY isn't set (e.g. tests) without throwing.
 *
 * Brand: symbolic, no slogans, no human imagery. Cream + green palette,
 * Uzbek (Latin) copy. The OTP is shown large and monospace.
 */

import { Resend } from 'resend'
import { serverEnv } from '@ilmmate/env/server'

let client: Resend | null = null

function getClient(): Resend | null {
  if (!serverEnv.RESEND_API_KEY) return null
  if (!client) client = new Resend(serverEnv.RESEND_API_KEY)
  return client
}

/**
 * Send the 4-digit email-verification code.
 *
 * In dev (no RESEND_API_KEY), logs the code to the console instead of
 * sending — so the flow is testable without a Resend account.
 */
export async function sendVerificationOtpEmail(params: {
  to: string
  otp: string
}): Promise<void> {
  const { to, otp } = params

  const resend = getClient()
  if (!resend) {
    // Dev fallback — no email provider configured.
    console.log(
      `[email] (dev) Verification code for ${to}: ${otp} ` +
        `(set RESEND_API_KEY to send real emails)`,
    )
    return
  }

  const { error } = await resend.emails.send({
    from: serverEnv.RESEND_FROM_EMAIL,
    replyTo: serverEnv.RESEND_REPLY_TO,
    to,
    subject: `ilmmate — tasdiqlash kodi: ${otp}`,
    html: renderOtpEmail(otp),
    text: `ilmmate tasdiqlash kodi: ${otp}\n\nKod 10 daqiqa ichida amal qiladi. Agar bu siz bo'lmasangiz, bu xabarni e'tiborsiz qoldiring.`,
  })

  if (error) {
    throw new Error(`Resend error: ${error.message}`)
  }
}

/**
 * Minimal, symbolic HTML email. Inline styles only (email clients strip
 * <style>/external CSS). Cream background, green accent dot, large mono OTP.
 */
function renderOtpEmail(otp: string): string {
  const digits = otp
    .split('')
    .map(
      (d) =>
        `<span style="display:inline-block;min-width:44px;padding:14px 0;margin:0 4px;background:#FFFDF4;border:1px solid #E7E4D6;border-radius:10px;font-family:'JetBrains Mono',ui-monospace,monospace;font-size:30px;font-weight:600;color:#2F2A1E;text-align:center;">${d}</span>`,
    )
    .join('')

  return `<!doctype html>
<html lang="uz">
  <body style="margin:0;padding:0;background:#F0EEE3;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F0EEE3;padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background:#FFFDF4;border:1px solid #E7E4D6;border-radius:18px;overflow:hidden;">
            <tr>
              <td style="padding:32px 36px 0;">
                <div style="display:flex;align-items:center;gap:8px;font-family:Georgia,'Times New Roman',serif;font-size:20px;color:#468432;">
                  <span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#FFA02E;"></span>
                  ilmmate
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 36px 8px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
                <h1 style="margin:0 0 6px;font-size:18px;font-weight:600;color:#2F2A1E;">Emailingizni tasdiqlang</h1>
                <p style="margin:0;font-size:14px;line-height:1.5;color:#6B6555;">
                  Quyidagi kodni saytga kiriting. Kod 10 daqiqa ichida amal qiladi.
                </p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:24px 36px;">
                ${digits}
              </td>
            </tr>
            <tr>
              <td style="padding:0 36px 32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
                <p style="margin:0;font-size:12px;line-height:1.5;color:#9A9382;">
                  Agar bu siz bo'lmasangiz, bu xabarni e'tiborsiz qoldiring. Hech qanday harakat talab qilinmaydi.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}
