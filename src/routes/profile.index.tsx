import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Eye,
  Flag,
  KeyRound,
  Loader2,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import { REPORT_REASON_LABELS } from '../components/ReportUserDialog'
import { shortCampusName, UITM_CAMPUSES } from '../lib/uitm'
import { getCurrentUser } from '../server/auth'
import {
  changeMyPassword,
  listMySubmittedReports,
  type SubmittedReportItem,
  updateMyProfile,
} from '../server/profile'
import { uploadAvatar } from '../server/storage'

export const Route = createFileRoute('/profile/')({
  loader: async () => {
    const currentUser = await getCurrentUser()
    return { currentUser }
  },
  component: ProfileSettingsPage,
})

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return (parts[0]?.slice(0, 2) || 'US').toUpperCase()
}

function formatReportDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-MY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const REPORT_STATUS_META: Record<
  SubmittedReportItem['status'],
  { label: string; className: string }
> = {
  pending: {
    label: 'Pending Review',
    className: 'border-[#B89200]/40 bg-[#FFFBE8] text-[#8A6D00]',
  },
  reviewed: {
    label: 'Reviewed',
    className: 'border-[#0F7B5F]/35 bg-[#F1F8F5] text-[#0B5E48]',
  },
  dismissed: {
    label: 'Dismissed',
    className: 'border-[#DCD3EC] bg-[#F7F5FB] text-[#4B3D60]',
  },
  banned: {
    label: 'Action Taken',
    className: 'border-rose-300 bg-rose-50 text-rose-800',
  },
}

async function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result
      if (typeof result !== 'string') {
        reject(new Error('Could not read image file.'))
        return
      }
      const img = new Image()
      img.onload = () => {
        const maxDim = 800
        let { width, height } = img
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width)
            width = maxDim
          } else {
            width = Math.round((width * maxDim) / height)
            height = maxDim
          }
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(result)
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        const mime =
          file.type === 'image/png' || file.type === 'image/webp'
            ? file.type
            : 'image/jpeg'
        resolve(canvas.toDataURL(mime, 0.85))
      }
      img.onerror = () => reject(new Error('Invalid image file.'))
      img.src = result
    }
    reader.onerror = () => reject(new Error('Could not read image file.'))
    reader.readAsDataURL(file)
  })
}

function ProfileSettingsPage() {
  const { currentUser } = Route.useLoaderData()
  const router = useRouter()
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState(currentUser?.name ?? '')
  const [bio, setBio] = useState(currentUser?.bio ?? '')
  const [campus, setCampus] = useState(
    currentUser?.campus ?? UITM_CAMPUSES[0].value,
  )
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    currentUser?.profilePicture ?? null,
  )
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [profileFeedback, setProfileFeedback] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  useEffect(() => {
    if (!currentUser) return
    setName(currentUser.name)
    setBio(currentUser.bio ?? '')
    setCampus(currentUser.campus)
    setAvatarUrl(currentUser.profilePicture ?? null)
  }, [currentUser])

  const reportsQuery = useQuery({
    queryKey: ['my-submitted-reports'],
    queryFn: () => listMySubmittedReports(),
    enabled: Boolean(currentUser && currentUser.role === 'student'),
  })

  const saveProfileMutation = useMutation({
    mutationFn: () =>
      updateMyProfile({
        data: {
          name: name.trim(),
          bio: bio.trim(),
          campus,
          profilePicture: avatarUrl,
        },
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        setProfileFeedback({
          type: 'success',
          message: 'Profile changes saved.',
        })
        await router.invalidate()
        await queryClient.invalidateQueries({
          queryKey: ['public-profile', currentUser?.userId],
        })
      } else {
        setProfileFeedback({
          type: 'error',
          message: res.error,
        })
      }
    },
    onError: () => {
      setProfileFeedback({
        type: 'error',
        message: 'Could not save profile changes. Please try again.',
      })
    },
  })

  const changePasswordMutation = useMutation({
    mutationFn: () =>
      changeMyPassword({
        data: {
          currentPassword,
          newPassword,
        },
      }),
    onSuccess: (res) => {
      if (res.ok) {
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
        setPasswordFeedback({
          type: 'success',
          message: 'Password updated successfully.',
        })
      } else {
        setPasswordFeedback({
          type: 'error',
          message: res.error,
        })
      }
    },
    onError: () => {
      setPasswordFeedback({
        type: 'error',
        message: 'Could not update password. Please try again.',
      })
    },
  })

  async function handleAvatarSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setAvatarError(null)
    setProfileFeedback(null)

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setAvatarError('Upload a JPG, PNG, or WEBP photo.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError('Profile photo must be 5 MB or smaller.')
      return
    }

    setAvatarUploading(true)
    try {
      const dataUrl = await compressAvatarFile(file)
      const res = await uploadAvatar({ data: { dataUrl } })
      if (!res.ok) {
        setAvatarError(res.error)
      } else {
        setAvatarUrl(res.avatarUrl)
      }
    } catch {
      setAvatarError('Could not process the selected photo.')
    } finally {
      setAvatarUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault()
    setProfileFeedback(null)
    if (name.trim().length < 2) {
      setProfileFeedback({
        type: 'error',
        message: 'Full name must be at least 2 characters.',
      })
      return
    }
    saveProfileMutation.mutate()
  }

  function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPasswordFeedback(null)
    if (!currentPassword) {
      setPasswordFeedback({
        type: 'error',
        message: 'Enter your current password.',
      })
      return
    }
    if (newPassword.length < 8) {
      setPasswordFeedback({
        type: 'error',
        message: 'New password must be at least 8 characters.',
      })
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        message: 'New password and confirmation do not match.',
      })
      return
    }
    changePasswordMutation.mutate()
  }

  if (!currentUser) {
    return (
      <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
          <Card className="border border-[#DCD3EC] p-4 ring-0">
            <CardContent className="p-4">
              <h1 className="font-display text-2xl font-bold text-[#330066]">
                Sign in to manage your profile
              </h1>
              <p className="mt-2 text-sm text-[#4B3D60]">
                Update your UiTM campus, bio, profile photo, and track submitted
                safety reports from your student account.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild className="rounded-full px-5 font-bold">
                  <Link to="/login">Sign In</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="rounded-full border-[#330066] px-5 font-bold text-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
                >
                  <Link to="/register">Register Student ID</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    )
  }

  if (currentUser.role !== 'student') {
    return (
      <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
          <Card className="border border-[#DCD3EC] p-4 ring-0">
            <CardContent className="p-4">
              <h1 className="font-display text-2xl font-bold text-[#330066]">
                Student profile settings unavailable
              </h1>
              <p className="mt-2 text-sm text-[#4B3D60]">
                Profile customization is only available for active student
                accounts.
              </p>
              <div className="mt-6">
                <Button asChild className="rounded-full px-5 font-bold">
                  <Link
                    to="/marketplace"
                    search={{ search: '', campus: undefined, tag: '', page: 1 }}
                  >
                    Return to Marketplace
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    )
  }

  const submittedReports = reportsQuery.data?.ok
    ? reportsQuery.data.reports
    : []

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />

      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#DCD3EC] pb-5 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#330066]">
              Profile &amp; Account Settings
            </h1>
            <p className="mt-1 text-sm text-[#4B3D60]">
              {currentUser.email} · Student ID{' '}
              <span className="font-mono font-semibold text-[#1B112B]">
                {currentUser.studentId}
              </span>
            </p>
          </div>

          <Button
            asChild
            variant="outline"
            className="w-fit rounded-full border-[#330066] bg-white px-4 font-bold text-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
          >
            <Link
              to="/profile/$userId"
              params={{ userId: String(currentUser.userId) }}
              search={{ preview: true }}
            >
              <Eye aria-hidden="true" className="h-4 w-4" />
              Preview Public Profile
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left column: Public Profile Details */}
          <Card className="border border-[#DCD3EC] bg-white ring-0 lg:col-span-7">
            <CardHeader className="border-b border-[#E5DFEF]">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="font-display text-xl font-bold text-[#14111D]">
                  Public Student Profile
                </CardTitle>
                {currentUser.isVerified && (
                  <Badge className="rounded-full border border-[#0F7B5F]/30 bg-[#F1F8F5] text-xs font-semibold text-[#0B5E48]">
                    <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                    Verified Student
                  </Badge>
                )}
              </div>
              <p className="text-xs text-[#4B3D60]">
                Shown on your service flyers, reviews, and public portfolio page.
              </p>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleProfileSubmit} className="space-y-5">
                {/* Avatar Upload */}
                <div className="flex flex-col gap-4 rounded-xl border border-[#E5DFEF] bg-[#FAF9FC] p-4 sm:flex-row sm:items-center">
                  <Avatar className="h-20 w-20 shrink-0 border-2 border-[#330066]/20 after:border-transparent">
                    {avatarUrl && <AvatarImage src={avatarUrl} alt={name} />}
                    <AvatarFallback className="bg-[#330066] font-display text-xl font-bold text-[#FFD700]">
                      {getInitials(name || currentUser.name)}
                    </AvatarFallback>
                  </Avatar>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleAvatarSelect}
                        className="sr-only"
                        id="avatar-upload"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={avatarUploading}
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-full border-[#DCD3EC] bg-white font-semibold text-[#1B112B] hover:bg-[#F2EFF7]"
                      >
                        {avatarUploading ? (
                          <Loader2
                            aria-hidden="true"
                            className="h-3.5 w-3.5 animate-spin"
                          />
                        ) : (
                          <Camera aria-hidden="true" className="h-3.5 w-3.5" />
                        )}
                        {avatarUploading ? 'Uploading...' : 'Change Photo'}
                      </Button>

                      {avatarUrl && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setAvatarUrl(null)}
                          className="rounded-full text-xs font-semibold text-[#65577B] hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                          Remove
                        </Button>
                      )}
                    </div>
                    <p className="text-xs text-[#65577B]">
                      JPG, PNG, or WEBP up to 5 MB. Save changes below to
                      publish your updated photo.
                    </p>
                    {avatarError && (
                      <p className="text-xs font-semibold text-rose-700">
                        {avatarError}
                      </p>
                    )}
                  </div>
                </div>

                {/* Display Name */}
                <div>
                  <Label
                    htmlFor="profile-name"
                    className="mb-1.5 text-xs font-bold text-[#1B112B]"
                  >
                    Full Name
                  </Label>
                  <Input
                    id="profile-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={100}
                    required
                    className="h-10 bg-[#FAF9FC] text-sm text-[#14111D]"
                  />
                </div>

                {/* Campus */}
                <div>
                  <Label
                    htmlFor="profile-campus"
                    className="mb-1.5 text-xs font-bold text-[#1B112B]"
                  >
                    UiTM Campus
                  </Label>
                  <Select value={campus} onValueChange={setCampus}>
                    <SelectTrigger
                      id="profile-campus"
                      className="h-10 w-full bg-[#FAF9FC] text-sm text-[#14111D]"
                    >
                      <SelectValue placeholder="Select your campus" />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {UITM_CAMPUSES.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label} — {c.state}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="mt-1 text-xs text-[#65577B]">
                    Displayed as{' '}
                    <span className="font-mono font-semibold text-[#330066]">
                      {shortCampusName(campus)}
                    </span>{' '}
                    on flyers and marketplace filters.
                  </p>
                </div>

                {/* Bio */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <Label
                      htmlFor="profile-bio"
                      className="text-xs font-bold text-[#1B112B]"
                    >
                      Bio &amp; Skills
                    </Label>
                    <span className="font-mono text-xs text-[#65577B] tabular-nums">
                      {bio.length}/1000
                    </span>
                  </div>
                  <Textarea
                    id="profile-bio"
                    rows={5}
                    maxLength={1000}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Share your faculty, course, tools you use, and what kind of student projects you take on..."
                    className="bg-[#FAF9FC] p-3 text-sm leading-relaxed text-[#14111D]"
                  />
                </div>

                {profileFeedback && (
                  <Alert
                    variant={
                      profileFeedback.type === 'error'
                        ? 'destructive'
                        : 'default'
                    }
                    className={
                      profileFeedback.type === 'success'
                        ? 'rounded-xl border-[#0F7B5F]/35 bg-[#F1F8F5]'
                        : 'rounded-xl border-rose-300 bg-rose-50'
                    }
                  >
                    {profileFeedback.type === 'success' ? (
                      <CheckCircle2 className="h-4 w-4 text-[#0B5E48]" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-rose-700" />
                    )}
                    <AlertDescription
                      className={
                        profileFeedback.type === 'success'
                          ? 'text-xs font-semibold text-[#0B5E48]'
                          : 'text-xs font-semibold text-rose-800'
                      }
                    >
                      {profileFeedback.message}
                    </AlertDescription>
                  </Alert>
                )}

                <div className="flex justify-end pt-1">
                  <Button
                    type="submit"
                    disabled={saveProfileMutation.isPending || avatarUploading}
                    className="rounded-full px-6 font-bold"
                  >
                    {saveProfileMutation.isPending && (
                      <Loader2
                        aria-hidden="true"
                        className="h-4 w-4 animate-spin"
                      />
                    )}
                    {saveProfileMutation.isPending
                      ? 'Saving...'
                      : 'Save Profile Changes'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Right column: Password & Submitted Reports */}
          <div className="space-y-6 lg:col-span-5">
            {/* Change Password */}
            <Card className="border border-[#DCD3EC] bg-white ring-0">
              <CardHeader className="border-b border-[#E5DFEF]">
                <CardTitle className="flex items-center gap-2 font-display text-lg font-bold text-[#14111D]">
                  <KeyRound
                    aria-hidden="true"
                    className="h-4 w-4 text-[#330066]"
                  />
                  Change Password
                </CardTitle>
              </CardHeader>

              <CardContent>
                <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
                  <div>
                    <Label
                      htmlFor="current-password"
                      className="mb-1.5 text-xs font-bold text-[#1B112B]"
                    >
                      Current Password
                    </Label>
                    <Input
                      id="current-password"
                      type="password"
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="h-10 bg-[#FAF9FC] text-sm"
                    />
                  </div>

                  <div>
                    <Label
                      htmlFor="new-password"
                      className="mb-1.5 text-xs font-bold text-[#1B112B]"
                    >
                      New Password
                    </Label>
                    <Input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="h-10 bg-[#FAF9FC] text-sm"
                    />
                  </div>

                  <div>
                    <Label
                      htmlFor="confirm-password"
                      className="mb-1.5 text-xs font-bold text-[#1B112B]"
                    >
                      Confirm New Password
                    </Label>
                    <Input
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="h-10 bg-[#FAF9FC] text-sm"
                    />
                  </div>

                  {passwordFeedback && (
                    <Alert
                      variant={
                        passwordFeedback.type === 'error'
                          ? 'destructive'
                          : 'default'
                      }
                      className={
                        passwordFeedback.type === 'success'
                          ? 'rounded-xl border-[#0F7B5F]/35 bg-[#F1F8F5]'
                          : 'rounded-xl border-rose-300 bg-rose-50'
                      }
                    >
                      <AlertDescription
                        className={
                          passwordFeedback.type === 'success'
                            ? 'text-xs font-semibold text-[#0B5E48]'
                            : 'text-xs font-semibold text-rose-800'
                        }
                      >
                        {passwordFeedback.message}
                      </AlertDescription>
                    </Alert>
                  )}

                  <Button
                    type="submit"
                    variant="outline"
                    disabled={changePasswordMutation.isPending}
                    className="w-full rounded-full border-[#330066] font-bold text-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
                  >
                    {changePasswordMutation.isPending && (
                      <Loader2
                        aria-hidden="true"
                        className="h-4 w-4 animate-spin"
                      />
                    )}
                    {changePasswordMutation.isPending
                      ? 'Updating...'
                      : 'Update Password'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* My Submitted Reports */}
            <Card className="border border-[#DCD3EC] bg-white ring-0">
              <CardHeader className="border-b border-[#E5DFEF]">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 font-display text-lg font-bold text-[#14111D]">
                    <Flag
                      aria-hidden="true"
                      className="h-4 w-4 text-[#BE123C]"
                    />
                    My Submitted Reports
                  </CardTitle>
                  <span className="rounded-full bg-[#F2EFF7] px-2.5 py-0.5 font-mono text-xs font-bold text-[#330066] tabular-nums">
                    {submittedReports.length}
                  </span>
                </div>
                <p className="text-xs text-[#4B3D60]">
                  Track infraction reports you have filed from chat or student
                  profiles.
                </p>
              </CardHeader>

              <CardContent>
                {reportsQuery.isLoading ? (
                  <p className="py-4 text-center text-xs text-[#65577B]">
                    Loading reports...
                  </p>
                ) : submittedReports.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#DCD3EC] bg-[#FAF9FC] p-5 text-center">
                    <p className="text-sm font-semibold text-[#1B112B]">
                      No reports filed
                    </p>
                    <p className="mt-1 text-xs text-[#65577B]">
                      If you ever report a user from chat or their profile, its
                      review status will appear here.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {submittedReports.map((report, idx) => {
                      const statusMeta = REPORT_STATUS_META[report.status]
                      return (
                        <li key={report.reportId}>
                          {idx > 0 && <Separator className="mb-3 bg-[#ECE7F4]" />}
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <Link
                                to="/profile/$userId"
                                params={{ userId: String(report.reportedId) }}
                                search={{ preview: undefined }}
                                className="text-sm font-bold text-[#330066] hover:underline"
                              >
                                {report.reportedName}
                              </Link>
                              <Badge
                                variant="outline"
                                className={`rounded-full text-xs font-semibold ${statusMeta.className}`}
                              >
                                {statusMeta.label}
                              </Badge>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#65577B]">
                              <span className="font-medium text-[#1B112B]">
                                {REPORT_REASON_LABELS[report.reason]}
                              </span>
                              <span className="font-mono tabular-nums">
                                {formatReportDate(report.createdAt)}
                              </span>
                            </div>

                            {report.details && (
                              <p className="line-clamp-2 text-xs leading-relaxed text-[#4B3D60]">
                                {report.details}
                              </p>
                            )}

                            {report.adminNote && (
                              <div className="rounded-lg border border-[#DCD3EC] bg-[#F7F5FB] px-3 py-2 text-xs text-[#1B112B]">
                                <span className="font-semibold text-[#330066]">
                                  Moderator note:{' '}
                                </span>
                                {report.adminNote}
                              </div>
                            )}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
