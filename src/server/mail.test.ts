import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  isEmailDeliveryConfigured,
  sendNotificationEmail,
  sendOtpEmail,
  sendPasswordResetEmail,
} from './mail'

const MAIL_ENV_KEYS = [
  'RESEND_API_KEY',
  'MAIL_FROM',
  'MAIL_WEBHOOK_URL',
  'MAIL_WEBHOOK_TOKEN',
] as const

describe('server/mail', () => {
  const savedEnv: Record<string, string | undefined> = {}
  for (const key of MAIL_ENV_KEYS) {
    savedEnv[key] = process.env[key]
  }

  afterEach(() => {
    vi.restoreAllMocks()
    for (const key of MAIL_ENV_KEYS) {
      if (savedEnv[key] === undefined) {
        delete process.env[key]
      } else {
        process.env[key] = savedEnv[key]
      }
    }
  })

  it('falls back to dev provider when no mail transport is configured', async () => {
    delete process.env.RESEND_API_KEY
    delete process.env.MAIL_WEBHOOK_URL
    expect(isEmailDeliveryConfigured()).toBe(false)

    const res = await sendOtpEmail({
      to: '2024000005@student.uitm.edu.my',
      name: 'Nadia',
      otpCode: '123456',
    })
    expect(res).toEqual({ delivered: false, provider: 'dev' })
  })

  it('delivers OTP emails via Resend when RESEND_API_KEY is configured', async () => {
    process.env.RESEND_API_KEY = 're_test_123'
    process.env.MAIL_FROM = 'UiTM STEP <auth@uitmstep.app>'
    expect(isEmailDeliveryConfigured()).toBe(true)

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'msg_1' }), { status: 200 }))

    const res = await sendOtpEmail({
      to: '2024000005@student.uitm.edu.my',
      name: 'Nadia',
      otpCode: '654321',
    })
    expect(res).toEqual({ delivered: true, provider: 'resend' })
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(String(fetchSpy.mock.calls[0]?.[0])).toBe('https://api.resend.com/emails')
  })

  it('delivers OTP emails via webhook when MAIL_WEBHOOK_URL is configured', async () => {
    delete process.env.RESEND_API_KEY
    process.env.MAIL_WEBHOOK_URL = 'https://mailer.uitmstep.app/otp'
    process.env.MAIL_WEBHOOK_TOKEN = 'hook-secret'
    expect(isEmailDeliveryConfigured()).toBe(true)

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('ok', { status: 202 }))

    const res = await sendOtpEmail({
      to: '2024000005@student.uitm.edu.my',
      name: 'Nadia',
      otpCode: '777888',
    })
    expect(res).toEqual({ delivered: true, provider: 'webhook' })
    const [url, init] = fetchSpy.mock.calls[0]
    expect(String(url)).toBe('https://mailer.uitmstep.app/otp')
    expect((init?.headers as Record<string, string>).Authorization).toBe(
      'Bearer hook-secret',
    )
  })

  it('sends password reset emails via dev fallback, Resend, and webhook', async () => {
    delete process.env.RESEND_API_KEY
    delete process.env.MAIL_WEBHOOK_URL

    const devRes = await sendPasswordResetEmail({
      to: '2024000005@student.uitm.edu.my',
      name: 'Nadia',
      resetCode: '112233',
    })
    expect(devRes).toEqual({ delivered: false, provider: 'dev' })

    process.env.RESEND_API_KEY = 're_test_reset'
    process.env.MAIL_FROM = 'UiTM STEP <auth@uitmstep.app>'
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'msg_reset' }), { status: 200 }),
      )

    const resendRes = await sendPasswordResetEmail({
      to: '2024000005@student.uitm.edu.my',
      name: 'Nadia',
      resetCode: '445566',
    })
    expect(resendRes).toEqual({ delivered: true, provider: 'resend' })
    const resendBody = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body))
    expect(resendBody.subject).toMatch(/password reset code: 445566/i)
    expect(resendBody.text).toMatch(/15 minutes/i)

    delete process.env.RESEND_API_KEY
    process.env.MAIL_WEBHOOK_URL = 'https://mailer.uitmstep.app/reset'
    process.env.MAIL_WEBHOOK_TOKEN = 'reset-hook-secret'
    fetchSpy.mockResolvedValueOnce(new Response('ok', { status: 202 }))

    const webhookRes = await sendPasswordResetEmail({
      to: '2024000005@student.uitm.edu.my',
      name: 'Nadia',
      resetCode: '998877',
    })
    expect(webhookRes).toEqual({ delivered: true, provider: 'webhook' })
    const [url, init] = fetchSpy.mock.calls[1]
    expect(String(url)).toBe('https://mailer.uitmstep.app/reset')
    expect((init?.headers as Record<string, string>).Authorization).toBe(
      'Bearer reset-hook-secret',
    )
    const webhookBody = JSON.parse(String(init?.body))
    expect(webhookBody.resetCode).toBe('998877')
    expect(webhookBody.purpose).toBe('password_reset')
  })

  it('sends notification emails via dev fallback and Resend', async () => {
    delete process.env.RESEND_API_KEY
    delete process.env.MAIL_WEBHOOK_URL

    const devRes = await sendNotificationEmail({
      to: '2024000005@student.uitm.edu.my',
      name: 'Nadia',
      title: 'New order #12',
      body: 'A student placed an order for your listing.',
    })
    expect(devRes).toEqual({ delivered: false, provider: 'dev' })

    process.env.RESEND_API_KEY = 're_test_notify'
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'msg_notify' }), { status: 200 }),
      )

    const resendRes = await sendNotificationEmail({
      to: '2024000005@student.uitm.edu.my',
      name: 'Nadia',
      title: 'Payment received for Order #12',
      body: 'Payment confirmed.',
    })
    expect(resendRes).toEqual({ delivered: true, provider: 'resend' })
    const payload = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body))
    expect(payload.subject).toBe('UiTM STEP: Payment received for Order #12')
    expect(payload.text).toMatch(/Payment confirmed\./)
  })
})
