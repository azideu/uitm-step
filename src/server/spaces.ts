import crypto from 'node:crypto'

export interface SpacesConfig {
  accessKey: string
  secretKey: string
  endpointHost: string
  region: string
  bucket: string
  cdnUrl: string | null
}

const MANAGED_OBJECT_KEY_RE =
  /^((?:avatars\/avatar_|gigs\/gig_)[a-zA-Z0-9_-]+\.(?:jpg|png|webp))$/

export function getSpacesConfig(): SpacesConfig | null {
  const accessKey = process.env.DO_SPACES_KEY?.trim() || ''
  const secretKey = process.env.DO_SPACES_SECRET?.trim() || ''
  const rawEndpoint = process.env.DO_SPACES_ENDPOINT?.trim() || ''
  const bucket = process.env.DO_SPACES_BUCKET?.trim() || ''
  const rawCdn = process.env.DO_SPACES_CDN_URL?.trim() || ''

  if (!accessKey || !secretKey || !rawEndpoint || !bucket) {
    return null
  }

  const endpointHost = rawEndpoint
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '')
  if (!endpointHost) return null

  const region = endpointHost.split('.')[0] || 'sgp1'
  const cdnUrl = rawCdn ? rawCdn.replace(/\/+$/, '') : null

  return {
    accessKey,
    secretKey,
    endpointHost,
    region,
    bucket,
    cdnUrl,
  }
}

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash('sha256').update(data).digest('hex')
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac('sha256', key).update(data).digest()
}

export function signAwsV4Request(params: {
  method: 'PUT' | 'DELETE'
  host: string
  canonicalUri: string
  headers?: Record<string, string>
  payloadHash: string
  region: string
  service?: string
  accessKey: string
  secretKey: string
  now?: Date
}): Record<string, string> {
  const now = params.now ?? new Date()
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '')
  const dateStamp = amzDate.slice(0, 8)
  const service = params.service ?? 's3'

  const headerMap: Record<string, string> = {
    host: params.host,
    'x-amz-content-sha256': params.payloadHash,
    'x-amz-date': amzDate,
  }

  if (params.headers) {
    for (const [k, v] of Object.entries(params.headers)) {
      headerMap[k.toLowerCase()] = v.trim()
    }
  }

  const sortedKeys = Object.keys(headerMap).sort()
  const canonicalHeaders = sortedKeys
    .map((k) => `${k}:${headerMap[k]}\n`)
    .join('')
  const signedHeaders = sortedKeys.join(';')

  const canonicalRequest = [
    params.method,
    params.canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    params.payloadHash,
  ].join('\n')

  const credentialScope = `${dateStamp}/${params.region}/${service}/aws4_request`
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n')

  const kDate = hmacSha256(`AWS4${params.secretKey}`, dateStamp)
  const kRegion = hmacSha256(kDate, params.region)
  const kService = hmacSha256(kRegion, service)
  const kSigning = hmacSha256(kService, 'aws4_request')
  const signature = crypto
    .createHmac('sha256', kSigning)
    .update(stringToSign)
    .digest('hex')

  return {
    'x-amz-date': amzDate,
    'x-amz-content-sha256': params.payloadHash,
    Authorization: `AWS4-HMAC-SHA256 Credential=${params.accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  }
}

function encodeCanonicalKey(key: string): string {
  return (
    '/' +
    key
      .replace(/^\/+/, '')
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/')
  )
}

export function extractManagedSpacesKey(
  url: string,
  config: SpacesConfig | null = getSpacesConfig(),
): string | null {
  if (!config) return null
  try {
    const parsed = new URL(url.trim())
    if (parsed.protocol !== 'https:') return null

    const bucketOrigin = `https://${config.bucket}.${config.endpointHost}`
    const cdnOrigin = config.cdnUrl ? new URL(config.cdnUrl).origin : null
    const allowedOrigin =
      parsed.origin === bucketOrigin ||
      (cdnOrigin !== null && parsed.origin === cdnOrigin)
    if (!allowedOrigin) return null

    const trimmedPath = parsed.pathname.replace(/^\/+/, '')
    const match = MANAGED_OBJECT_KEY_RE.exec(trimmedPath)
    return match ? match[1] : null
  } catch {
    return null
  }
}

export function isConfiguredSpacesAvatarUrl(
  url: string,
  ownerUserId?: number,
): boolean {
  const key = extractManagedSpacesKey(url)
  if (!key || !key.startsWith('avatars/')) return false
  if (ownerUserId !== undefined) {
    return key.startsWith(`avatars/avatar_${ownerUserId}_`)
  }
  return true
}

export function isConfiguredSpacesGigUrl(url: string): boolean {
  const key = extractManagedSpacesKey(url)
  return Boolean(key && key.startsWith('gigs/'))
}

export async function uploadObjectToSpaces(params: {
  key: string
  body: Buffer
  contentType: string
}): Promise<string | null> {
  const config = getSpacesConfig()
  if (!config) return null

  const cleanKey = params.key.replace(/^\/+/, '')
  const host = `${config.bucket}.${config.endpointHost}`
  const canonicalUri = encodeCanonicalKey(cleanKey)
  const payloadHash = sha256Hex(params.body)
  const extraHeaders = {
    'content-type': params.contentType,
    'x-amz-acl': 'public-read',
  }

  const signedHeaders = signAwsV4Request({
    method: 'PUT',
    host,
    canonicalUri,
    headers: extraHeaders,
    payloadHash,
    region: config.region,
    service: 's3',
    accessKey: config.accessKey,
    secretKey: config.secretKey,
  })

  try {
    const res = await fetch(`https://${host}${canonicalUri}`, {
      method: 'PUT',
      headers: {
        ...extraHeaders,
        ...signedHeaders,
      },
      body: new Uint8Array(params.body),
      signal: AbortSignal.timeout(15_000),
    })

    if (!res.ok) {
      return null
    }

    return config.cdnUrl
      ? `${config.cdnUrl}/${cleanKey}`
      : `https://${host}/${cleanKey}`
  } catch {
    return null
  }
}

export async function deleteObjectFromSpaces(url: string): Promise<void> {
  const config = getSpacesConfig()
  if (!config) return

  const key = extractManagedSpacesKey(url, config)
  if (!key) return

  const host = `${config.bucket}.${config.endpointHost}`
  const canonicalUri = encodeCanonicalKey(key)
  const payloadHash = sha256Hex(Buffer.alloc(0))

  const signedHeaders = signAwsV4Request({
    method: 'DELETE',
    host,
    canonicalUri,
    payloadHash,
    region: config.region,
    service: 's3',
    accessKey: config.accessKey,
    secretKey: config.secretKey,
  })

  try {
    await fetch(`https://${host}${canonicalUri}`, {
      method: 'DELETE',
      headers: signedHeaders,
      signal: AbortSignal.timeout(10_000),
    })
  } catch {
    // Ignore cleanup errors for already-removed objects
  }
}
