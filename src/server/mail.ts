export interface SendOtpEmailResult {
  delivered: boolean
  provider: 'resend' | 'webhook' | 'dev'
}

export function isEmailDeliveryConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() || process.env.MAIL_WEBHOOK_URL?.trim(),
  )
}

async function deliverEmail(params: {
  to: string
  name: string
  subject: string
  text: string
  webhookPayload: Record<string, unknown>
}): Promise<SendOtpEmailResult> {
  const resendKey = process.env.RESEND_API_KEY?.trim() || ''
  const mailFrom =
    process.env.MAIL_FROM?.trim() || 'UiTM STEP <no-reply@uitmstep.app>'
  const webhookUrl = process.env.MAIL_WEBHOOK_URL?.trim() || ''
  const webhookToken = process.env.MAIL_WEBHOOK_TOKEN?.trim() || ''

  if (resendKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: mailFrom,
          to: [params.to],
          subject: params.subject,
          text: params.text,
        }),
        signal: AbortSignal.timeout(10_000),
      })
      return { delivered: res.ok, provider: 'resend' }
    } catch {
      return { delivered: false, provider: 'resend' }
    }
  }

  if (webhookUrl) {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      }
      if (webhookToken) {
        headers.Authorization = `Bearer ${webhookToken}`
      }
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          to: params.to,
          name: params.name,
          subject: params.subject,
          text: params.text,
          ...params.webhookPayload,
        }),
        signal: AbortSignal.timeout(10_000),
      })
      return { delivered: res.ok, provider: 'webhook' }
    } catch {
      return { delivered: false, provider: 'webhook' }
    }
  }

  return { delivered: false, provider: 'dev' }
}

export async function sendOtpEmail(params: {
  to: string
  name: string
  otpCode: string
}): Promise<SendOtpEmailResult> {
  const subject = `UiTM STEP verification code: ${params.otpCode}`
  const text = [
    `Hi ${params.name},`,
    '',
    `Your 6-digit UiTM STEP verification code is: ${params.otpCode}`,
    '',
    'Enter this code on the verification page to activate your @student.uitm.edu.my account.',
    'If you did not request this code, you can ignore this email.',
  ].join('\n')

  return deliverEmail({
    to: params.to,
    name: params.name,
    subject,
    text,
    webhookPayload: { otpCode: params.otpCode },
  })
}

export async function sendPasswordResetEmail(params: {
  to: string
  name: string
  resetCode: string
}): Promise<SendOtpEmailResult> {
  const subject = `UiTM STEP password reset code: ${params.resetCode}`
  const text = [
    `Hi ${params.name},`,
    '',
    `Your 6-digit UiTM STEP password reset code is: ${params.resetCode}`,
    '',
    'This code expires in 15 minutes. Enter it on the password reset page to set a new password for your @student.uitm.edu.my account.',
    'If you did not request a password reset, you can ignore this email.',
  ].join('\n')

  return deliverEmail({
    to: params.to,
    name: params.name,
    subject,
    text,
    webhookPayload: {
      resetCode: params.resetCode,
      purpose: 'password_reset',
    },
  })
}

export async function sendNotificationEmail(params: {
  to: string
  name: string
  title: string
  body: string
}): Promise<SendOtpEmailResult> {
  const subject = `UiTM STEP: ${params.title}`
  const text = [
    `Hi ${params.name},`,
    '',
    params.body,
    '',
    'Sign in to UiTM STEP to view details and take action.',
  ].join('\n')

  return deliverEmail({
    to: params.to,
    name: params.name,
    subject,
    text,
    webhookPayload: {
      purpose: 'notification',
      title: params.title,
    },
  })
}
