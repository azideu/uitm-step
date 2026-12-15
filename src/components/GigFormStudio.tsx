import { useForm } from '@tanstack/react-form'
import { Link } from '@tanstack/react-router'
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  Trash2,
  Upload,
  Video,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import {
  extractYouTubeVideoId,
  getCampusCode,
  GIG_CATEGORIES,
  shortCampusName,
} from '../lib/uitm'
import type { AuthUser } from '../server/auth'
import { createGig, updateGig } from '../server/gigs'
import type { GigListItem, TagSummary } from '../server/marketplace'
import { uploadGigImage } from '../server/storage'
import { FlyerCard } from './FlyerCard'

interface GigFormInitialValues {
  gigId?: number
  title: string
  category: string
  price: string
  description: string
  imageUrl: string | null
  youtubeUrl: string | null
  tagIds: number[]
}

interface GigFormStudioProps {
  mode: 'create' | 'edit'
  currentUser: AuthUser
  tags: TagSummary[]
  initialValues?: GigFormInitialValues
  onSubmitSuccess: (gigId: number) => void | Promise<void>
}

const MAX_INPUT_IMAGE_BYTES = 15 * 1024 * 1024
const ACCEPTED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp'])

async function compressImageFileToDataUrl(file: File): Promise<string> {
  if (!ACCEPTED_MIMES.has(file.type)) {
    throw new Error('Select a JPG, PNG, or WEBP image file.')
  }
  if (file.size > MAX_INPUT_IMAGE_BYTES) {
    throw new Error('Source image is larger than 15 MB. Choose a smaller image.')
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not decode selected image.'))
      el.src = objectUrl
    })

    const maxWidth = 1280
    const scale = img.width > maxWidth ? maxWidth / img.width : 1
    const targetWidth = Math.max(1, Math.round(img.width * scale))
    const targetHeight = Math.max(1, Math.round(img.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetWidth
    canvas.height = targetHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas image processing is unavailable in this browser.')
    }
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight)

    let dataUrl = canvas.toDataURL('image/webp', 0.82)
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.84)
    }
    return dataUrl
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export function GigFormStudio({
  mode,
  currentUser,
  tags,
  initialValues,
  onSubmitSuccess,
}: GigFormStudioProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const [uploadState, setUploadState] = useState<{
    uploading: boolean
    error: string | null
  }>({ uploading: false, error: null })
  const [isDragging, setIsDragging] = useState(false)

  const form = useForm({
    defaultValues: {
      title: initialValues?.title ?? '',
      category: initialValues?.category ?? 'Tech',
      price: initialValues?.price ?? '35.00',
      description: initialValues?.description ?? '',
      imageUrl: initialValues?.imageUrl ?? '',
      youtubeUrl: initialValues?.youtubeUrl ?? '',
      tagIds: initialValues?.tagIds ?? ([] as number[]),
    },
    onSubmit: async ({ value }) => {
      setServerError(null)

      const trimmedTitle = value.title.trim()
      const trimmedDesc = value.description.trim()
      const numericPrice = Number.parseFloat(value.price)
      const trimmedYoutube = value.youtubeUrl.trim()

      if (trimmedTitle.length < 5) {
        setServerError('Service title must be at least 5 characters.')
        return
      }
      if (!Number.isFinite(numericPrice) || numericPrice < 1 || numericPrice > 9999) {
        setServerError('Enter a fixed price between RM 1.00 and RM 9,999.00.')
        return
      }
      if (trimmedDesc.length < 20) {
        setServerError('Service description must be at least 20 characters.')
        return
      }
      if (trimmedYoutube && !extractYouTubeVideoId(trimmedYoutube)) {
        setServerError('Enter a valid YouTube link or clear the video field.')
        return
      }

      const payload = {
        title: trimmedTitle,
        category: value.category as
          | 'Tech'
          | 'Creative'
          | 'Writing'
          | 'Education'
          | 'Admin'
          | 'Other',
        price: numericPrice,
        description: trimmedDesc,
        imageUrl: value.imageUrl.trim() || null,
        youtubeUrl: trimmedYoutube || null,
        tagIds: value.tagIds,
      }

      if (mode === 'edit' && initialValues?.gigId) {
        const res = await updateGig({
          data: { gigId: initialValues.gigId, ...payload },
        })
        if (!res.ok) {
          setServerError(res.error)
          return
        }
        await onSubmitSuccess(res.gigId)
        return
      }

      const res = await createGig({ data: payload })
      if (!res.ok) {
        setServerError(res.error)
        return
      }
      await onSubmitSuccess(res.gigId)
    },
  })

  async function handleFileUpload(file: File | undefined) {
    if (!file) return
    setUploadState({ uploading: true, error: null })
    try {
      const dataUrl = await compressImageFileToDataUrl(file)
      const res = await uploadGigImage({ data: { dataUrl } })
      if (!res.ok) {
        setUploadState({ uploading: false, error: res.error })
        return
      }
      form.setFieldValue('imageUrl', res.imageUrl)
      setUploadState({ uploading: false, error: null })
    } catch (err) {
      setUploadState({
        uploading: false,
        error:
          err instanceof Error ? err.message : 'Failed to process cover image.',
      })
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <Card className="border border-[#DCD3EC] p-6 shadow-[0_6px_20px_-8px_rgba(51,0,102,0.08)] ring-0 sm:p-8 lg:col-span-7">
        <div className="border-b border-[#E5DFEF] pb-5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#330066] sm:text-3xl">
            {mode === 'edit' ? 'Edit Student Gig' : 'Post a New Student Gig'}
          </h1>
          <p className="mt-1.5 text-sm text-[#4B3D60]">
            List a clear deliverable, fixed MYR rate, and campus context for fellow
            UiTM students.
          </p>
        </div>

        {serverError && (
          <Alert
            variant="destructive"
            className="rounded-xl border-rose-300 bg-rose-50"
          >
            <AlertDescription className="text-xs font-semibold text-rose-800">
              {serverError}
            </AlertDescription>
          </Alert>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
          className="mt-6 space-y-5"
        >
          <form.Field name="title">
            {(field) => (
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <Label
                    htmlFor="gig-title"
                    className="text-xs font-bold text-[#1B112B]"
                  >
                    Service Title
                  </Label>
                  <span className="font-mono text-xs text-[#65577B] tabular-nums">
                    {field.state.value.trim().length}/120
                  </span>
                </div>
                <Input
                  id="gig-title"
                  type="text"
                  required
                  minLength={5}
                  maxLength={120}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="e.g. Figma UI Prototype for FYP Mobile App"
                  className="h-10 bg-[#FAF9FC] px-3 text-[#14111D]"
                />
              </div>
            )}
          </form.Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <form.Field name="category">
              {(field) => (
                <div>
                  <Label
                    htmlFor="gig-category"
                    className="mb-1.5 text-xs font-bold text-[#1B112B]"
                  >
                    Category
                  </Label>
                  <Select
                    value={field.state.value}
                    onValueChange={(val) => field.handleChange(val)}
                  >
                    <SelectTrigger
                      id="gig-category"
                      aria-label="Category"
                      className="h-10 w-full bg-[#FAF9FC] px-3 text-sm text-[#14111D]"
                    >
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {GIG_CATEGORIES.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </form.Field>

            <form.Field name="price">
              {(field) => (
                <div>
                  <label
                    htmlFor="gig-price"
                    className="mb-1.5 block text-xs font-bold text-[#1B112B]"
                  >
                    Fixed Price (RM)
                  </label>
                  <div className="flex items-center rounded-lg border border-[#DCD3EC] bg-[#FAF9FC] px-3 focus-within:border-[#330066] focus-within:bg-white">
                    <span className="mr-2 font-mono text-xs font-bold text-[#330066]">
                      RM
                    </span>
                    <input
                      id="gig-price"
                      type="number"
                      step="0.50"
                      min={1}
                      max={9999}
                      required
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      className="w-full bg-transparent py-2 font-mono text-sm font-bold text-[#14111D] tabular-nums focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </form.Field>
          </div>

          <form.Field name="description">
            {(field) => (
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <Label
                    htmlFor="gig-description"
                    className="text-xs font-bold text-[#1B112B]"
                  >
                    Service Description & Deliverables
                  </Label>
                  <span className="font-mono text-xs text-[#65577B] tabular-nums">
                    {field.state.value.trim().length}/3000
                  </span>
                </div>
                <Textarea
                  id="gig-description"
                  rows={5}
                  minLength={20}
                  maxLength={3000}
                  required
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="State exact deliverables, revision limits, turnaround time, and whether campus meetup or remote delivery applies..."
                  className="min-h-32 bg-[#FAF9FC] p-3 text-[#14111D]"
                />
              </div>
            )}
          </form.Field>

          <form.Field name="imageUrl">
            {(field) => (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-[#1B112B]">
                    Cover Image (Optional)
                  </label>
                  {field.state.value && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => {
                        field.handleChange('')
                        setUploadState({ uploading: false, error: null })
                      }}
                      className="rounded-full px-2.5 text-xs font-bold text-[#BE123C] hover:bg-[#FFF1F2] hover:text-[#BE123C]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove cover
                    </Button>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    e.target.value = ''
                    void handleFileUpload(f)
                  }}
                />

                <div
                  role="button"
                  tabIndex={0}
                  aria-label="Upload gig cover image"
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      fileInputRef.current?.click()
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setIsDragging(true)
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setIsDragging(false)
                    const dropped = e.dataTransfer.files?.[0]
                    void handleFileUpload(dropped)
                  }}
                  className={`mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors ${
                    isDragging
                      ? 'border-[#330066] bg-[#F2EFF7]'
                      : 'border-[#D7CDE6] bg-[#FAF9FC] hover:border-[#330066] hover:bg-[#F6F4FA]'
                  }`}
                >
                  {uploadState.uploading ? (
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#330066]">
                      <Loader2 className="h-4 w-4 animate-spin text-[#330066]" />
                      Compressing and uploading cover...
                    </div>
                  ) : field.state.value ? (
                    <div className="flex flex-col items-center gap-2">
                      <img
                        src={field.state.value}
                        alt="Uploaded gig cover"
                        className="h-24 w-40 rounded-md border border-[#E2DAEE] object-cover"
                      />
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B5E48]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Cover ready · click or drop to replace
                      </span>
                    </div>
                  ) : (
                    <>
                      <ImagePlus className="h-6 w-6 text-[#330066]" />
                      <p className="mt-2 text-xs font-semibold text-[#1B112B]">
                        Click or drop a cover photo (JPG, PNG, WEBP)
                      </p>
                      <p className="mt-0.5 text-xs text-[#65577B]">
                        Auto-resized to 1280px max (≤ 5 MB). Optional — falls back
                        to a clean discipline specimen plate.
                      </p>
                    </>
                  )}
                </div>

                {uploadState.error && (
                  <Alert
                    variant="destructive"
                    className="mt-2 rounded-xl border-rose-300 bg-rose-50"
                  >
                    <AlertDescription className="text-xs font-semibold text-rose-800">
                      {uploadState.error}
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            )}
          </form.Field>

          <form.Field name="youtubeUrl">
            {(field) => {
              const raw = field.state.value.trim()
              const parsedId = raw ? extractYouTubeVideoId(raw) : null
              const invalid = Boolean(raw && !parsedId)
              return (
                <div>
                  <label
                    htmlFor="gig-youtube"
                    className="mb-1.5 block text-xs font-bold text-[#1B112B]"
                  >
                    YouTube Demo URL (Optional)
                  </label>
                  <div className="flex items-center rounded-lg border border-[#DCD3EC] bg-[#FAF9FC] px-3 focus-within:border-[#330066] focus-within:bg-white">
                    <Video className="mr-2 h-4 w-4 shrink-0 text-[#330066]" />
                    <input
                      id="gig-youtube"
                      type="url"
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=..."
                      aria-invalid={invalid}
                      className="w-full bg-transparent py-2 text-sm text-[#14111D] placeholder-[#65577B] focus:outline-none"
                    />
                  </div>
                  {raw && (
                    <p
                      className={`mt-1 text-xs font-semibold ${
                        invalid ? 'text-[#BE123C]' : 'text-[#0B5E48]'
                      }`}
                    >
                      {parsedId
                        ? `Valid YouTube embed detected (ID: ${parsedId})`
                        : 'Link must be a standard YouTube watch, youtu.be, or shorts URL.'}
                    </p>
                  )}
                </div>
              )
            }}
          </form.Field>

          <form.Field name="tagIds">
            {(field) => (
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1B112B]">
                    Skill Tags (Select up to 8)
                  </span>
                  <span className="font-mono text-xs text-[#65577B] tabular-nums">
                    {field.state.value.length}/8 selected
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {tags.map((tag) => {
                    const selected = field.state.value.includes(tag.tagId)
                    return (
                      <button
                        key={tag.tagId}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          if (selected) {
                            field.handleChange(
                              field.state.value.filter((id) => id !== tag.tagId),
                            )
                          } else if (field.state.value.length < 8) {
                            field.handleChange([...field.state.value, tag.tagId])
                          }
                        }}
                        className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                          selected
                            ? 'border-[#330066] bg-[#330066] text-white'
                            : 'border-[#E2DAEE] bg-white text-[#1B112B] hover:border-[#330066] hover:text-[#330066]'
                        }`}
                      >
                        {tag.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </form.Field>

          <Separator className="bg-[#E5DFEF]" />

          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <Button
                  asChild
                  variant="outline"
                  className="rounded-full border-[#DCD3EC] bg-white px-5 font-bold text-[#330066] hover:border-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
                >
                  <Link
                    to="/dashboard"
                    search={{ mode: 'selling', search: undefined, status: undefined }}
                  >
                    Cancel
                  </Link>
                </Button>
                <Button
                  type="submit"
                  size="lg"
                  disabled={isSubmitting || uploadState.uploading}
                  className="h-10 rounded-full px-6 text-sm font-bold"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  {isSubmitting
                    ? mode === 'edit'
                      ? 'Saving Changes...'
                      : 'Publishing Gig...'
                    : mode === 'edit'
                      ? 'Save Listing Changes'
                      : 'Publish to Pinboard'}
                </Button>
              </div>
            )}
          </form.Subscribe>
        </form>
      </Card>

      <aside className="lg:col-span-5">
        <div className="sticky top-24 space-y-4">
          <Card className="gap-0 border border-[#DCD3EC] p-5 ring-0">
            <div className="flex items-center justify-between border-b border-[#E5DFEF] pb-3">
              <h2 className="text-sm font-bold text-[#330066]">
                Live Pinboard Preview
              </h2>
              <span className="font-mono text-xs font-semibold text-[#4B3D60]">
                {shortCampusName(currentUser.campus)} ({getCampusCode(currentUser.campus)})
              </span>
            </div>

            <div className="mt-5 rounded-xl bg-[#F2EFF7] p-5">
              <form.Subscribe selector={(state) => state.values}>
                {(values) => {
                  const selectedTagNames = tags
                    .filter((t) => values.tagIds.includes(t.tagId))
                    .map((t) => t.name)
                  const parsedPrice = Number.parseFloat(values.price)
                  const previewGig: GigListItem = {
                    gigId: initialValues?.gigId ?? 0,
                    title:
                      values.title.trim() ||
                      'Your service headline will appear here',
                    description:
                      values.description.trim() ||
                      'Add clear deliverables, scope limits, and turnaround time so classmates know what they get.',
                    price:
                      Number.isFinite(parsedPrice) && parsedPrice > 0
                        ? parsedPrice
                        : 35,
                    category: values.category || 'Tech',
                    imageUrl: values.imageUrl.trim() || null,
                    youtubeUrl: extractYouTubeVideoId(values.youtubeUrl)
                      ? values.youtubeUrl.trim()
                      : null,
                    createdAt: new Date().toISOString(),
                    sellerId: currentUser.userId,
                    sellerName: currentUser.name,
                    sellerCampus: currentUser.campus,
                    sellerCampusShort: shortCampusName(currentUser.campus),
                    sellerCampusCode: getCampusCode(currentUser.campus),
                    sellerProfilePicture: currentUser.profilePicture,
                    avgRating: 0,
                    reviewCount: 0,
                    completedOrderCount: 0,
                    tags: selectedTagNames,
                  }

                  return (
                    <div className="mx-auto max-w-[310px]">
                      <FlyerCard
                        previewMode
                        gig={previewGig}
                        headingLevel="h3"
                        userCampus={currentUser.campus}
                      />
                    </div>
                  )
                }}
              </form.Subscribe>
            </div>

            <ul className="mt-4 space-y-1.5 text-xs text-[#4B3D60]">
              <li>• Campus tag automatically matches local students first.</li>
              <li>• Fixed RM rate appears on the flyer tear-off strip.</li>
              <li>• You can pause or edit your gig anytime from Selling mode.</li>
            </ul>
          </Card>
        </div>
      </aside>
    </div>
  )
}
