import nodemailer from 'nodemailer'

/** Sends the 6-digit sign-in code. Any SMTP provider works (Resend's free tier is what the author uses). */
export function createMailer(config) {
  if ((!config.smtpUrl || !config.mailFrom) && config.devLoginLog) {
    return { async sendCode(email, code) { console.warn(`[DEV ONLY] sign-in code for ${email}: ${code}`) } }
  }
  if (!config.smtpUrl || !config.mailFrom) return null
  const transport = nodemailer.createTransport(config.smtpUrl)
  return {
    async sendCode(email, code) {
      await transport.sendMail({
        from: config.mailFrom,
        to: email,
        subject: `${code} is your Yum Yum code`,
        text: `Your Yum Yum sign-in code is ${code}\n\nIt works for 10 minutes. If you did not ask for it, ignore this email.`,
      })
    },
  }
}
