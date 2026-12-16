export const CANONICAL_APP_NAME = 'UiTM STEP'
export const CANONICAL_FULL_NAME = 'UiTM STEP — Student Talent Exchange Platform'
export const SUPPORT_EMAIL = 'support@step.uitm.edu.my'

export const GIG_CATEGORIES = [
  { value: 'Tech', label: 'Tech / Programming' },
  { value: 'Creative', label: 'Creative / Design' },
  { value: 'Writing', label: 'Writing / Translation' },
  { value: 'Education', label: 'Education / Tutoring' },
  { value: 'Admin', label: 'Admin / Data Entry' },
  { value: 'Other', label: 'Other' },
] as const

export type GigCategory = (typeof GIG_CATEGORIES)[number]['value']

export const STEP_PAY_FPX_BANKS = [
  'Maybank2u',
  'CIMB Clicks',
  'Bank Islam',
  'RHB Now',
  'Public Bank',
  'Hong Leong Connect',
  'AmOnline',
] as const

export const STEP_PAY_EWALLETS = [
  "Touch 'n Go eWallet",
  'GrabPay',
  'Boost',
  'MAE by Maybank',
] as const

export function extractYouTubeVideoId(url: string | null | undefined): string | null {
  if (!url) return null
  const trimmed = url.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
    let candidate: string | null = null
    if (host === 'youtu.be') {
      candidate = parsed.pathname.split('/').filter(Boolean)[0] ?? null
    } else if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      if (parsed.pathname === '/watch') {
        candidate = parsed.searchParams.get('v')
      } else {
        const parts = parsed.pathname.split('/').filter(Boolean)
        if (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') {
          candidate = parts[1] ?? null
        }
      }
    }
    if (candidate && /^[A-Za-z0-9_-]{11}$/.test(candidate)) {
      return candidate
    }
    return null
  } catch {
    return null
  }
}
export const ALLOWED_EMAIL_DOMAINS = (
  process.env.UITM_STUDENT_EMAIL_DOMAINS || 'student.uitm.edu.my'
)
  .split(',')
  .map((d) => d.trim().toLowerCase())
  .filter(Boolean)

export interface CampusInfo {
  value: string
  label: string
  code: string
  state: string
}

export const UITM_CAMPUSES: CampusInfo[] = [
  // Selangor (6)
  { value: 'UiTM Shah Alam', label: 'Shah Alam', code: 'SHA', state: 'Selangor' },
  { value: 'UiTM Kampus Puncak Alam', label: 'Puncak Alam', code: 'PAL', state: 'Selangor' },
  { value: 'UiTM Kampus Puncak Perdana', label: 'Puncak Perdana', code: 'PPD', state: 'Selangor' },
  { value: 'UiTM Kampus Hospital Sg Buloh', label: 'Hospital Sg Buloh', code: 'HSB', state: 'Selangor' },
  { value: 'UiTM Kampus Dengkil', label: 'Dengkil', code: 'DGK', state: 'Selangor' },
  { value: 'UiTM Kampus Selayang', label: 'Selayang', code: 'SLY', state: 'Selangor' },
  // Perlis (1)
  { value: 'UiTM Kampus Arau', label: 'Arau', code: 'ARA', state: 'Perlis' },
  // Kedah (1)
  { value: 'UiTM Kampus Sungai Petani', label: 'Sungai Petani', code: 'SPT', state: 'Kedah' },
  // Pulau Pinang (2)
  { value: 'UiTM Kampus Permatang Pauh', label: 'Permatang Pauh', code: 'PPH', state: 'Pulau Pinang' },
  { value: 'UiTM Kampus Bertam', label: 'Bertam', code: 'BTM', state: 'Pulau Pinang' },
  // Perak (3)
  { value: 'UiTM Kampus Seri Iskandar', label: 'Seri Iskandar', code: 'SIK', state: 'Perak' },
  { value: 'UiTM Kampus Tapah', label: 'Tapah', code: 'TPH', state: 'Perak' },
  { value: 'UiTM Kampus Teluk Intan', label: 'Teluk Intan', code: 'TLI', state: 'Perak' },
  // Negeri Sembilan (3)
  { value: 'UiTM Kampus Kuala Pilah Beting', label: 'Kuala Pilah Beting', code: 'KPB', state: 'Negeri Sembilan' },
  { value: 'UiTM Kampus Seremban 3', label: 'Seremban 3', code: 'SR3', state: 'Negeri Sembilan' },
  { value: 'UiTM Kampus Rembau', label: 'Rembau', code: 'RMB', state: 'Negeri Sembilan' },
  // Melaka (3)
  { value: 'UiTM Kampus Alor Gajah', label: 'Alor Gajah', code: 'ALG', state: 'Melaka' },
  { value: 'UiTM Kampus Bandaraya Melaka', label: 'Bandaraya Melaka', code: 'BMK', state: 'Melaka' },
  { value: 'UiTM Kampus Jasin', label: 'Jasin', code: 'JSN', state: 'Melaka' },
  // Johor (2)
  { value: 'UiTM Kampus Segamat', label: 'Segamat', code: 'SGM', state: 'Johor' },
  { value: 'UiTM Kampus Pasir Gudang', label: 'Pasir Gudang', code: 'PGD', state: 'Johor' },
  // Pahang (3)
  { value: 'UiTM Kampus Jengka', label: 'Jengka', code: 'JGK', state: 'Pahang' },
  { value: 'UiTM Kampus Raub', label: 'Raub', code: 'RUB', state: 'Pahang' },
  { value: 'UiTM Kampus Kuantan', label: 'Kuantan', code: 'KTN', state: 'Pahang' },
  // Terengganu (3)
  { value: 'UiTM Kampus Dungun', label: 'Dungun', code: 'DGN', state: 'Terengganu' },
  { value: 'UiTM Kampus Kuala Terengganu Cendering', label: 'Kuala Terengganu Cendering', code: 'KTC', state: 'Terengganu' },
  { value: 'UiTM Kampus Bukit Besi', label: 'Bukit Besi', code: 'BBS', state: 'Terengganu' },
  // Kelantan (2)
  { value: 'UiTM Kampus Machang', label: 'Machang', code: 'MCH', state: 'Kelantan' },
  { value: 'UiTM Kampus Kota Bharu', label: 'Kota Bharu', code: 'KKB', state: 'Kelantan' },
  // Sabah (2)
  { value: 'UiTM Kampus Kota Kinabalu', label: 'Kota Kinabalu', code: 'KKN', state: 'Sabah' },
  { value: 'UiTM Kampus Tawau', label: 'Tawau', code: 'TWU', state: 'Sabah' },
  // Sarawak (3)
  { value: 'UiTM Kampus Samarahan', label: 'Samarahan', code: 'SMR', state: 'Sarawak' },
  { value: 'UiTM Kampus Samarahan 2', label: 'Samarahan 2', code: 'SM2', state: 'Sarawak' },
  { value: 'UiTM Kampus Mukah', label: 'Mukah', code: 'MKH', state: 'Sarawak' },
]

export const CAMPUS_STATES = Array.from(new Set(UITM_CAMPUSES.map((c) => c.state)))

export function shortCampusName(campus: string | null | undefined): string {
  if (!campus) return 'Shah Alam'
  const cleaned = campus.replace(/^UiTM\s+(Kampus\s+)?/i, '').trim()
  return cleaned || campus
}

export function getCampusCode(campus: string | null | undefined): string {
  if (!campus) return 'SHA'
  const short = shortCampusName(campus).toLowerCase()
  const found = UITM_CAMPUSES.find(
    (c) =>
      c.value.toLowerCase() === campus.toLowerCase() ||
      c.label.toLowerCase() === short,
  )
  if (found) return found.code
  return short.slice(0, 3).toUpperCase()
}

export function getCampusMatchValues(campus: string): string[] {
  const lower = campus.trim().toLowerCase()
  if (!lower) return []
  const short = shortCampusName(campus).toLowerCase()
  const found = UITM_CAMPUSES.find(
    (c) =>
      c.value.toLowerCase() === lower ||
      c.label.toLowerCase() === short ||
      (c.code === 'KTC' && short === 'kuala terengganu'),
  )
  const values = new Set<string>([lower, short])
  if (found) {
    values.add(found.value.toLowerCase())
    values.add(found.label.toLowerCase())
    if (found.code === 'KTC') {
      values.add('kuala terengganu')
    }
  }
  return Array.from(values)
}

export function extractStudentId(email: string): string | null {
  const normalized = email.trim().toLowerCase()
  const atIdx = normalized.indexOf('@')
  if (atIdx === -1) return null
  const local = normalized.slice(0, atIdx)
  return /^\d{10}$/.test(local) ? local : null
}

export function isUitmStudentEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase()
  const atIdx = normalized.indexOf('@')
  if (atIdx === -1) return false
  const local = normalized.slice(0, atIdx)
  const domain = normalized.slice(atIdx + 1)
  return (
    /^\d{10}$/.test(local) &&
    ['student.uitm.edu.my', 'siswa.uitm.edu.my'].includes(domain)
  )
}

export const MALAYSIA_MOBILE_RE =
  /^011-\d{4}\s\d{4}$|^01[02-9]-\d{3}\s\d{4}$/

export function isValidMalaysiaPhone(phone: string): boolean {
  return MALAYSIA_MOBILE_RE.test(phone.trim())
}

export function formatMalaysiaPhone(input: string): string {
  const rawDigits = input.replace(/\D/g, '')
  if (!rawDigits) return ''
  const is011 = rawDigits.startsWith('011')
  const digits = rawDigits.slice(0, is011 ? 11 : 10)
  if (digits.length <= 3) return digits
  const midLen = is011 ? 7 : 6
  if (digits.length <= midLen) {
    return `${digits.slice(0, 3)}-${digits.slice(3)}`
  }
  return `${digits.slice(0, 3)}-${digits.slice(3, midLen)} ${digits.slice(midLen)}`
}

export function resolveCampusValue(campus: string | null | undefined): string {
  if (!campus) return ''
  const trimmed = campus.trim().toLowerCase()
  if (!trimmed) return ''
  const short = shortCampusName(campus).toLowerCase()
  const found = UITM_CAMPUSES.find(
    (c) =>
      c.value.toLowerCase() === trimmed ||
      c.label.toLowerCase() === trimmed ||
      c.label.toLowerCase() === short ||
      (c.code === 'KTC' && short === 'kuala terengganu'),
  )
  return found?.value ?? ''
}

export function formatRm(amount: number | string): string {
  const num = typeof amount === 'string' ? Number.parseFloat(amount) : amount
  if (!Number.isFinite(num)) return 'RM 0'
  return Number.isInteger(num) ? `RM ${num}` : `RM ${num.toFixed(2)}`
}

const FALLBACK_IMAGES_BY_CATEGORY = {
  programming: ['/images/cat_programming.jpg', '/images/hero_bg.jpg'],
  design: ['/images/cat_design.jpg', '/images/guide_portfolio.jpg'],
  video: ['/images/cat_video.jpg', '/images/cat_design.jpg'],
  writing: ['/images/cat_writing.jpg', '/images/guide_portfolio.jpg', '/images/guide_time.jpg'],
  tutor: ['/images/guide_time.jpg', '/images/hero_bg.jpg'],
}

export function getTagFallbackImage(categoryOrTag: string, gigId = 0): string {
  const key = categoryOrTag.toLowerCase()
  let pool: string[] = FALLBACK_IMAGES_BY_CATEGORY.tutor
  if (key.includes('program') || key.includes('tech')) {
    pool = FALLBACK_IMAGES_BY_CATEGORY.programming
  } else if (key.includes('design') || key.includes('creative')) {
    pool = FALLBACK_IMAGES_BY_CATEGORY.design
  } else if (key.includes('video') || key.includes('sound')) {
    pool = FALLBACK_IMAGES_BY_CATEGORY.video
  } else if (key.includes('writ') || key.includes('admin') || key.includes('career')) {
    pool = FALLBACK_IMAGES_BY_CATEGORY.writing
  }
  return pool[Math.abs(gigId) % pool.length]
}
