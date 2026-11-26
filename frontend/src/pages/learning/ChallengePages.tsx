import { useEffect, useMemo, useState, type ChangeEvent } from 'react'
import { Link, useBlocker, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ArrowLeft, ArrowRight, Clock3, Grid2X2, List, RotateCcw, Upload, X } from 'lucide-react'
import {
  PageHeader,
  EmptyState,
  ErrorState,
  MarkdownView,
  PriceTag,
  SkillBadge,
  StatusBadge,
  Stepper,
} from '@/components/common'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAppSelector } from '@/lib/hooks'
import {
  useGetChallengeQuery,
  useGetChallengesQuery,
  useGetLeaderboardQuery,
  useGetMyBadgesQuery,
  useGetSkillsQuery,
  useCreateSubmissionMutation,
  useGetSubmissionsQuery,
  useGetSubmissionQuery,
  useUpdateSubmissionMutation,
  type Challenge,
  type Submission,
} from '@/features/learning/learningApi'
import {
  useCreateReviewDisputeMutation,
  useRateReviewMutation,
} from '@/features/verifier/verifierApi'
import { PaymentCheckoutPanel } from '@/pages/payments/PaymentPages'
import { ChatPanel } from '@/pages/ChatPages'
import { ScheduleCallDialog } from '@/pages/CallPages'

const apiBase = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '')
const levels = ['beginner', 'intermediate', 'advanced']
const statusOptions = [
  'all',
  'draft',
  'pending_payment',
  'paid',
  'under_review',
  'revision_requested',
  'approved',
  'rejected',
]
const skillName = (skill: Challenge['skill']) =>
  typeof skill === 'string' ? 'Skill' : skill?.name || 'Skill'

function updateParams(current: URLSearchParams, changes: Record<string, string | undefined>) {
  const next = new URLSearchParams(current)
  Object.entries(changes).forEach(([key, value]) =>
    value ? next.set(key, value) : next.delete(key),
  )
  return next
}

export function ChallengeCatalogPage() {
  const [params, setParams] = useSearchParams()
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const { data: skills = [] } = useGetSkillsQuery()
  const search = params.get('q') || ''
  const query = {
    page: params.get('page') || '1',
    limit: '9',
    search,
    skill: params.get('skill') || '',
    difficulty: params.get('difficulty') || '',
    sort: params.get('sort') || '-createdAt',
  }
  const { data, isLoading, isError, refetch } = useGetChallengesQuery(query)
  const { data: mySubmissions } = useGetSubmissionsQuery({ page: '1', limit: '100' })
  const [feeMin, setFeeMin] = useState(params.get('feeMin') || '')
  const [feeMax, setFeeMax] = useState(params.get('feeMax') || '')
  const filtered = useMemo(
    () =>
      (data?.items || []).filter(
        (c) =>
          c.reviewFee >= (Number(feeMin) || 0) * 100 &&
          (!feeMax || c.reviewFee <= Number(feeMax) * 100),
      ),
    [data, feeMin, feeMax],
  )
  const apply = (changes: Record<string, string | undefined>) =>
    setParams((prev) => updateParams(prev, { ...changes, page: changes.page || '1' }))
  return (
    <div className="space-y-6">
      <PageHeader
        title="Challenges"
        description="Build practical skills through reviewed, portfolio-ready work."
      />
      <div className="grid gap-3 rounded-2xl border bg-surface p-4 md:grid-cols-6">
        <Input
          className="md:col-span-2"
          placeholder="Search challenges"
          value={search}
          onChange={(e) => apply({ q: e.target.value })}
          aria-label="Search challenges"
        />
        <Select
          value={params.get('skill') || 'all'}
          onValueChange={(v) => apply({ skill: v === 'all' ? undefined : v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="All skills" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All skills</SelectItem>
            {skills.map((s) => (
              <SelectItem key={s._id} value={s.slug}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={params.get('difficulty') || 'all'}
          onValueChange={(v) => apply({ difficulty: v === 'all' ? undefined : v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="All levels" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All levels</SelectItem>
            {levels.map((v) => (
              <SelectItem key={v} value={v}>
                {v}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="number"
          min="0"
          placeholder="Min fee ₹"
          aria-label="Minimum review fee in rupees"
          value={feeMin}
          onChange={(e) => {
            setFeeMin(e.target.value)
            apply({ feeMin: e.target.value || undefined })
          }}
        />
        <Input
          type="number"
          min="0"
          placeholder="Max fee ₹"
          aria-label="Maximum review fee in rupees"
          value={feeMax}
          onChange={(e) => {
            setFeeMax(e.target.value)
            apply({ feeMax: e.target.value || undefined })
          }}
        />
        <div className="flex items-center gap-2 md:col-span-6">
          <Select
            value={params.get('sort') || '-createdAt'}
            onValueChange={(v) => apply({ sort: v })}
          >
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="-createdAt">Recently added</SelectItem>
              <SelectItem value="title">Title A–Z</SelectItem>
              <SelectItem value="-title">Title Z–A</SelectItem>
              <SelectItem value="reviewFee">Fee: low to high</SelectItem>
              <SelectItem value="-reviewFee">Fee: high to low</SelectItem>
            </SelectContent>
          </Select>
          <div className="ml-auto flex gap-1">
            <Button
              variant={view === 'grid' ? 'default' : 'outline'}
              size="icon"
              aria-label="Grid view"
              onClick={() => setView('grid')}
            >
              <Grid2X2 className="size-4" />
            </Button>
            <Button
              variant={view === 'list' ? 'default' : 'outline'}
              size="icon"
              aria-label="List view"
              onClick={() => setView('list')}
            >
              <List className="size-4" />
            </Button>
          </div>
        </div>
      </div>
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div className="h-56 animate-pulse rounded-2xl bg-surface-muted" key={i} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : filtered.length ? (
        <div className={view === 'grid' ? 'grid gap-4 md:grid-cols-2 xl:grid-cols-3' : 'space-y-3'}>
          {filtered.map((c) => (
            <ChallengeCard
              key={c._id}
              challenge={{
                ...c,
                attemptsUsed:
                  mySubmissions?.items.filter(
                    (s) =>
                      (typeof s.challenge === 'string' ? s.challenge : s.challenge._id) === c._id,
                  ).length ?? c.attemptsUsed,
              }}
              list={view === 'list'}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No challenges match these filters"
          description="Try another skill, difficulty, fee, or search term."
        />
      )}
      {data && data.pages > 1 && (
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            disabled={Number(query.page) <= 1}
            onClick={() => apply({ page: String(Number(query.page) - 1) })}
          >
            Previous
          </Button>
          <span className="self-center text-sm text-muted">
            Page {query.page} of {data.pages}
          </span>
          <Button
            variant="outline"
            disabled={Number(query.page) >= data.pages}
            onClick={() => apply({ page: String(Number(query.page) + 1) })}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  )
}

function ChallengeCard({ challenge: c, list }: { challenge: Challenge; list?: boolean }) {
  return (
    <Card className={list ? 'flex flex-col md:flex-row' : 'flex flex-col'}>
      <CardHeader className="flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SkillBadge name={skillName(c.skill)} />
          <StatusBadge status={c.difficulty} />
        </div>
        <CardTitle className="pt-2 text-xl">
          <Link className="hover:text-primary" to={`/challenges/${c.slug || c._id}`}>
            {c.title}
          </Link>
        </CardTitle>
        <p className="line-clamp-2 text-sm text-muted">
          {c.description.replace(/[#*_`]/g, '').slice(0, 160)}
        </p>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-5 border-t pt-4 md:min-w-60 md:flex-col md:items-start md:justify-center md:border-l md:border-t-0">
        <div className="flex gap-4 text-xs text-muted">
          <span className="flex items-center gap-1">
            <Clock3 className="size-3.5" />
            {c.estimatedHours}h
          </span>
          <span>Attempts used: {c.attemptsUsed ?? '—'}</span>
        </div>
        <div className="flex w-full items-center justify-between">
          <PriceTag paise={c.reviewFee} />
          <Button asChild size="sm">
            <Link to={`/challenges/${c.slug || c._id}`}>View challenge</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export function ChallengeDetailPage() {
  const { id = '' } = useParams()
  const { data: c, isLoading, isError, refetch } = useGetChallengeQuery(id)
  const { data: mySubmissions } = useGetSubmissionsQuery({ challenge: id, page: '1', limit: '100' })
  const navigate = useNavigate()
  if (isLoading) return <div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />
  if (isError || !c) return <ErrorState title="Challenge not found" onRetry={refetch} />
  const attemptsUsed = mySubmissions?.items.length ?? c.attemptsUsed ?? 0
  const remaining = c.attemptsLeft ?? Math.max(0, (c.maxAttempts ?? 3) - attemptsUsed)
  return (
    <div className="space-y-7">
      <PageHeader
        title={c.title}
        description={`${skillName(c.skill)} · ${c.difficulty} · ${c.estimatedHours} estimated hours`}
        actions={
          <Button variant="outline" asChild>
            <Link to="/challenges">Back to catalog</Link>
          </Button>
        }
      />
      <div className="grid gap-7 lg:grid-cols-[1fr_320px]">
        <div className="space-y-7">
          <Card>
            <CardContent className="p-6">
              <MarkdownView content={c.description} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Scoring rubric</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b text-muted">
                      <th className="pb-3">Criterion</th>
                      <th className="pb-3">Weight</th>
                      <th className="pb-3">Max score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.rubric.map((r) => (
                      <tr className="border-b last:border-0" key={r._id || r.criterion}>
                        <td className="py-3">
                          <b>{r.criterion}</b>
                          {r.description && <p className="text-xs text-muted">{r.description}</p>}
                        </td>
                        <td>{r.weight}%</td>
                        <td>{r.maxScore}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Deliverables</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {c.deliverables.map((d) => (
                <div key={d} className="flex items-start gap-2 text-sm">
                  <Checkbox checked disabled />
                  <span>{d}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Challenge details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Review fee</span>
                <PriceTag paise={c.reviewFee} />
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Passing score</span>
                <b>{c.passingScore}%</b>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Attempts left</span>
                <b>{remaining ?? '—'}</b>
              </div>
              <Button
                className="w-full"
                disabled={remaining === 0}
                onClick={() => navigate(`/challenges/${c.slug || c._id}/submit`)}
              >
                Start challenge <ArrowRight className="ml-2 size-4" />
              </Button>
              {remaining === 0 && (
                <p className="text-xs text-danger">
                  You have reached the maximum attempts for this challenge.
                </p>
              )}
            </CardContent>
          </Card>
          <Card className="border-dashed">
            <CardHeader>
              <CardTitle className="text-base">AI hint panel</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted">
                Hints and rubric prechecks are planned for a later AI phase.
              </p>
              <Button className="mt-3 w-full" variant="outline" disabled>
                Get a hint · coming soon
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}

type Draft = { repoUrl: string; liveUrl: string; writeup: string; files: File[] }
const emptyDraft: Draft = { repoUrl: '', liveUrl: '', writeup: '', files: [] }
function uploadFile(
  submissionId: string,
  file: File,
  token: string | null,
  progress: (n: number) => void,
) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${apiBase}/submissions/${submissionId}/files`)
    xhr.withCredentials = true
    if (token) xhr.setRequestHeader('authorization', `Bearer ${token}`)
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) progress(Math.round((event.loaded / event.total) * 100))
    }
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error(`Upload failed (${xhr.status}).`))
    xhr.onerror = () => reject(new Error('Network error while uploading.'))
    const body = new FormData()
    body.append('files', file)
    xhr.send(body)
  })
}

export function SubmissionWizardPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const token = useAppSelector((s) => s.auth.accessToken)
  const { data: challenge, isLoading } = useGetChallengeQuery(id)
  const [createSubmission, creating] = useCreateSubmissionMutation()
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [preview, setPreview] = useState(false)
  const [uploading, setUploading] = useState<Record<string, number>>({})
  const [submission, setSubmission] = useState<Submission | null>(null)
  const [paymentReady, setPaymentReady] = useState(false)
  const [dirty, setDirty] = useState(false)
  const blocker = useBlocker(dirty && step < 3)
  const storageKey = `submission-draft:${id}`
  useEffect(() => {
    try {
      const value = localStorage.getItem(storageKey)
      if (value) setDraft({ ...emptyDraft, ...JSON.parse(value), files: [] })
    } catch {
      /* discard invalid local draft */
    }
  }, [storageKey])
  useEffect(() => {
    const serializable = { repoUrl: draft.repoUrl, liveUrl: draft.liveUrl, writeup: draft.writeup }
    localStorage.setItem(storageKey, JSON.stringify(serializable))
  }, [draft, storageKey])
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm('Your draft is saved on this device. Leave the submission wizard?'))
      blocker.proceed()
    else blocker.reset()
  }, [blocker])
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty && step < 3) {
        event.preventDefault()
        event.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, step])
  const saveLinks = (field: 'repoUrl' | 'liveUrl' | 'writeup', value: string) => {
    setDirty(true)
    setDraft((d) => ({ ...d, [field]: value }))
  }
  const takeFiles = (files: FileList | null) => {
    if (!files) return
    const allowed = /\.(pdf|png|jpe?g|zip|md|txt)$/i
    const next = [...draft.files]
    for (const file of Array.from(files)) {
      if (!allowed.test(file.name)) {
        toast.error(`${file.name}: file type not allowed.`)
        continue
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name}: exceeds the 10MB limit.`)
        continue
      }
      if (next.length >= 5) {
        toast.error('You can attach up to 5 files.')
        break
      }
      if (!next.some((f) => f.name === file.name && f.size === file.size)) next.push(file)
    }
    setDirty(true)
    setDraft((d) => ({ ...d, files: next }))
  }
  const ensureSubmission = async () => {
    if (submission) return submission
    if (!challenge) throw new Error('Challenge details are not available.')
    const created = await createSubmission({
      challengeId: challenge._id,
      repoUrl: draft.repoUrl,
      liveUrl: draft.liveUrl,
      writeup: draft.writeup,
    }).unwrap()
    setSubmission(created)
    return created
  }
  const uploadSelected = async (items: File[]) => {
    try {
      const created = await ensureSubmission()
      const errors: File[] = []
      for (const file of items) {
        try {
          setUploading((p) => ({ ...p, [file.name]: 0 }))
          await uploadFile(created._id, file, token, (n) =>
            setUploading((p) => ({ ...p, [file.name]: n })),
          )
          setUploading((p) => {
            const copy = { ...p }
            delete copy[file.name]
            return copy
          })
        } catch {
          errors.push(file)
          setUploading((p) => ({ ...p, [file.name]: -1 }))
        }
      }
      if (errors.length)
        toast.error(
          `${errors.length} upload${errors.length > 1 ? 's' : ''} failed. Retry each file below.`,
        )
      else toast.success('Files uploaded.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create draft submission.')
    }
  }
  const next = async () => {
    if (step === 0 && !draft.repoUrl && !draft.liveUrl && !draft.writeup.trim()) {
      toast.error('Add a repository link, live link, or write-up before continuing.')
      return
    }
    if (step === 1) {
      await uploadSelected(draft.files)
    }
    setStep((n) => Math.min(3, n + 1))
  }
  const leave = () => navigate(`/challenges/${id}`)
  if (isLoading) return <div className="h-72 animate-pulse rounded-2xl bg-surface-muted" />
  if (!challenge) return <ErrorState title="Challenge could not be loaded" />
  return (
    <div className="space-y-7">
      <PageHeader
        title="Submit your work"
        description={challenge.title}
        actions={
          <Button variant="outline" onClick={leave}>
            <ArrowLeft className="mr-2 size-4" />
            Exit wizard
          </Button>
        }
      />
      <Stepper
        steps={['Links & write-up', 'Files', 'Review & self-check', 'Pay for review']}
        currentStep={step}
      />
      <Card>
        <CardContent className="space-y-6 p-6">
          {step === 0 && (
            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium">Repository URL</label>
                <Input
                  type="url"
                  placeholder="https://github.com/you/project"
                  value={draft.repoUrl}
                  onChange={(e) => saveLinks('repoUrl', e.target.value)}
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium">Live URL</label>
                <Input
                  type="url"
                  placeholder="https://your-project.example"
                  value={draft.liveUrl}
                  onChange={(e) => saveLinks('liveUrl', e.target.value)}
                />
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-medium">Write-up (Markdown)</label>
                  <Button variant="ghost" size="sm" onClick={() => setPreview((v) => !v)}>
                    {preview ? 'Edit' : 'Preview'}
                  </Button>
                </div>
                {preview ? (
                  <div className="min-h-40 rounded-xl border p-4">
                    <MarkdownView content={draft.writeup || '_Your preview appears here._'} />
                  </div>
                ) : (
                  <Textarea
                    rows={10}
                    placeholder="Explain your approach, decisions, and tradeoffs…"
                    value={draft.writeup}
                    onChange={(e) => saveLinks('writeup', e.target.value)}
                  />
                )}
              </div>
            </div>
          )}
          {step === 1 && (
            <div className="space-y-5">
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  takeFiles(e.dataTransfer.files)
                }}
                className="flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed p-6 text-center"
              >
                <Upload className="mb-3 size-6 text-primary" />
                <b>Drop files or browse</b>
                <span className="mt-1 text-xs text-muted">
                  PDF, PNG, JPG, ZIP, MD, TXT · max 5 files · 10MB each
                </span>
                <input
                  className="sr-only"
                  type="file"
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg,.zip,.md,.txt"
                  onChange={(e: ChangeEvent<HTMLInputElement>) => takeFiles(e.target.files)}
                />
              </label>
              {draft.files.map((f) => (
                <div
                  key={`${f.name}:${f.size}`}
                  className="flex items-center gap-3 rounded-xl border p-3 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate">
                    {f.name}{' '}
                    <span className="text-muted">({(f.size / 1024 / 1024).toFixed(1)} MB)</span>
                  </span>
                  {uploading[f.name] !== undefined && (
                    <span>{uploading[f.name] < 0 ? 'Failed' : `${uploading[f.name]}%`}</span>
                  )}
                  {uploading[f.name] === -1 && (
                    <Button size="sm" variant="outline" onClick={() => void uploadSelected([f])}>
                      <RotateCcw className="mr-1 size-3" />
                      Retry
                    </Button>
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Remove ${f.name}`}
                    onClick={() =>
                      setDraft((d) => ({ ...d, files: d.files.filter((x) => x !== f) }))
                    }
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
          {step === 2 && (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-3">
                {[
                  ['Repository', draft.repoUrl || 'Not provided'],
                  ['Live project', draft.liveUrl || 'Not provided'],
                  ['Files', `${draft.files.length} attached`],
                ].map(([a, b]) => (
                  <div className="rounded-xl bg-surface-muted p-4" key={a}>
                    <p className="text-xs text-muted">{a}</p>
                    <p className="mt-1 break-all text-sm font-medium">{b}</p>
                  </div>
                ))}
              </div>
              <div>
                <h3 className="mb-2 font-semibold">Rubric self-check</h3>
                <div className="space-y-2">
                  {challenge.rubric.map((r) => (
                    <label
                      key={r.criterion}
                      className="flex items-start gap-3 rounded-xl border p-3 text-sm"
                    >
                      <Checkbox />
                      <span>
                        <b>{r.criterion}</b>
                        <span className="ml-2 text-muted">{r.weight}%</span>
                        <span className="block text-muted">{r.description}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <Button
                variant="outline"
                disabled
                title="AI precheck is part of the AI assistant phase"
              >
                AI precheck · coming soon
              </Button>
            </div>
          )}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-semibold">Review fee</h2>
                <p className="mt-2 text-sm text-muted">
                  Your draft and uploaded files are ready. Continue to the payment step to submit it
                  for review.
                </p>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-surface-muted p-4">
                <span>Review fee</span>
                <PriceTag paise={challenge.reviewFee} />
              </div>
              {submission && (
                <p className="text-xs text-muted">Draft saved as submission {submission._id}.</p>
              )}
              {!paymentReady ? (
                <Button
                  onClick={async () => {
                    try {
                      const s = await ensureSubmission()
                      const finalized = await fetch(`${apiBase}/submissions/${s._id}`, {
                        method: 'PUT',
                        credentials: 'include',
                        headers: {
                          'content-type': 'application/json',
                          ...(token ? { authorization: `Bearer ${token}` } : {}),
                        },
                        body: JSON.stringify({ submit: true }),
                      })
                      if (!finalized.ok) throw new Error('Could not submit this work.')
                      setSubmission(s)
                      setPaymentReady(true)
                      localStorage.removeItem(storageKey)
                    } catch (e) {
                      toast.error(e instanceof Error ? e.message : 'Could not submit.')
                    }
                  }}
                  disabled={creating.isLoading}
                >
                  Continue to payment <ArrowRight className="ml-2 size-4" />
                </Button>
              ) : submission ? (
                <PaymentCheckoutPanel submissionId={submission._id} />
              ) : null}
            </div>
          )}
          <div className="flex justify-between border-t pt-5">
            {step > 0 ? (
              <Button variant="outline" onClick={() => setStep((n) => n - 1)}>
                <ArrowLeft className="mr-2 size-4" />
                Back
              </Button>
            ) : (
              <span />
            )}
            {step < 3 && (
              <Button
                onClick={() => void next()}
                disabled={
                  creating.isLoading ||
                  (step === 1 && Object.values(uploading).some((value) => value === -1))
                }
              >
                {step === 1 ? 'Save files & continue' : 'Continue'}
                <ArrowRight className="ml-2 size-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export function SubmissionListPage() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') || 'all'
  const page = params.get('page') || '1'
  const { data, isLoading, isError, refetch } = useGetSubmissionsQuery({
    page,
    limit: '10',
    status: status === 'all' ? undefined : status,
  })
  const items = data?.items || []
  const set = (key: string, value: string) =>
    setParams((old) => updateParams(old, { [key]: value === 'all' ? undefined : value, page: '1' }))
  return (
    <div className="space-y-6">
      <PageHeader
        title="My submissions"
        description="Track reviews, revisions, and credentials from your challenges."
      />
      <div className="max-w-xs">
        <Select value={status} onValueChange={(v) => set('status', v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {statusOptions.map((s) => (
              <SelectItem key={s} value={s}>
                {s === 'all' ? 'All statuses' : s.replaceAll('_', ' ')}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {isLoading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-surface-muted" />
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : items.length ? (
        <div className="overflow-x-auto rounded-2xl border bg-surface">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-muted">
                <th className="p-4">Challenge</th>
                <th className="p-4">Attempt</th>
                <th className="p-4">Status</th>
                <th className="p-4">Updated</th>
                <th className="p-4" />
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s._id} className="border-b last:border-0">
                  <td className="p-4 font-medium">
                    {typeof s.challenge === 'string' ? 'Challenge' : s.challenge.title}
                  </td>
                  <td className="p-4">{s.attempt}</td>
                  <td className="p-4">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="p-4">{new Date(s.updatedAt).toLocaleDateString()}</td>
                  <td className="p-4">
                    <Button size="sm" variant="outline" asChild>
                      <Link to={`/submissions/${s._id}`}>Open</Link>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title="No submissions yet"
          description="Start a challenge to see your work here."
          action={
            <Button asChild>
              <Link to="/challenges">Browse challenges</Link>
            </Button>
          }
        />
      )}
      {data && data.pages > 1 && (
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            disabled={Number(page) <= 1}
            onClick={() => set('page', String(Number(page) - 1))}
          >
            Previous
          </Button>
          <span className="self-center text-sm text-muted">
            {page} / {data.pages}
          </span>
          <Button
            variant="outline"
            disabled={Number(page) >= data.pages}
            onClick={() => set('page', String(Number(page) + 1))}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  )
}

export function SubmissionDetailPage() {
  const { id = '' } = useParams()
  const { data: s, isLoading, isError, refetch } = useGetSubmissionQuery(id)
  const [update, result] = useUpdateSubmissionMutation()
  const [rateReview] = useRateReviewMutation()
  const [createDispute] = useCreateReviewDisputeMutation()
  const [rating, setRating] = useState(5)
  const [ratingOpen, setRatingOpen] = useState(false)
  const [ratingComment, setRatingComment] = useState('')
  const [disputeReason, setDisputeReason] = useState('')
  const [repoUrl, setRepoUrl] = useState('')
  const [liveUrl, setLiveUrl] = useState('')
  const [writeup, setWriteup] = useState('')
  useEffect(() => {
    if (s) {
      setRepoUrl(s.repoUrl)
      setLiveUrl(s.liveUrl)
      setWriteup(s.writeup)
    }
  }, [s])
  if (isLoading) return <div className="h-80 animate-pulse rounded-2xl bg-surface-muted" />
  if (isError || !s) return <ErrorState title="Submission could not be loaded" onRetry={refetch} />
  const challenge = typeof s.challenge === 'string' ? null : s.challenge
  const revise = s.status === 'revision_requested'
  return (
    <div className="space-y-6">
      <PageHeader
        title={challenge?.title || 'Submission'}
        description={`Attempt ${s.attempt} · updated ${new Date(s.updatedAt).toLocaleString()}`}
        actions={<StatusBadge status={s.status} />}
      />
      {s.status === 'pending_payment' && <PaymentCheckoutPanel submissionId={s._id} />}
      <ChatPanel submissionId={s._id} title="Review chat" />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Submission timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { label: 'Draft created', date: s.createdAt },
                { label: 'Submitted', date: s.submittedAt },
                { label: s.status.replaceAll('_', ' '), date: s.updatedAt },
              ]
                .filter((x) => x.date)
                .map((item) => (
                  <div className="flex gap-3" key={item.label}>
                    <span className="mt-1 size-2 rounded-full bg-primary" />
                    <div>
                      <p className="text-sm font-medium capitalize">{item.label}</p>
                      <p className="text-xs text-muted">{new Date(item.date!).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Work submitted</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {s.repoUrl && (
                <p className="text-sm">
                  Repository:{' '}
                  <a
                    className="text-primary underline"
                    href={s.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {s.repoUrl}
                  </a>
                </p>
              )}
              {s.liveUrl && (
                <p className="text-sm">
                  Live project:{' '}
                  <a
                    className="text-primary underline"
                    href={s.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {s.liveUrl}
                  </a>
                </p>
              )}
              <MarkdownView content={s.writeup || '_No write-up provided._'} />
              <div className="space-y-2">
                {s.files.map((f) => (
                  <a
                    className="block rounded-lg border p-3 text-sm text-primary"
                    href={f.url}
                    target="_blank"
                    rel="noreferrer"
                    key={f._id || f.url}
                  >
                    {f.name} · {(f.size / 1024 / 1024).toFixed(1)} MB
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>
          {(s as Submission).review?.feedback && (
            <Card>
              <CardHeader>
                <CardTitle>Verifier feedback</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm">{(s as Submission).review?.feedback}</p>
              </CardContent>
            </Card>
          )}
          {(s as Submission).review?.status === 'completed' && (s as Submission).review?._id && (
            <Card>
              <CardHeader>
                <CardTitle>How was your review?</CardTitle>
                <CardDescription>
                  Rate the verifier and raise a dispute if you believe the decision was unfair.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button variant="outline" onClick={() => setRatingOpen(true)}>
                  Rate your review
                </Button>
                <div className="space-y-2 border-t pt-4">
                  <Label htmlFor="dispute-reason">Raise a dispute</Label>
                  <Textarea
                    id="dispute-reason"
                    minLength={10}
                    maxLength={3000}
                    placeholder="Explain what you would like reviewed (at least 10 characters)."
                    value={disputeReason}
                    onChange={(e) => setDisputeReason(e.target.value)}
                  />
                  <Button
                    variant="outline"
                    disabled={disputeReason.trim().length < 10}
                    onClick={async () => {
                      try {
                        await createDispute({
                          reviewId: (s as Submission).review!._id,
                          reason: disputeReason,
                          category: 'unfair_rejection',
                        }).unwrap()
                        toast.success('Dispute submitted.')
                      } catch {
                        toast.error('Could not submit the dispute.')
                      }
                    }}
                  >
                    Submit dispute
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
          <Dialog open={ratingOpen} onOpenChange={setRatingOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Rate your review</DialogTitle>
                <DialogDescription>
                  Your feedback helps learners choose trusted verifiers.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 py-3">
                <Label htmlFor="review-rating">Rating</Label>
                <select
                  id="review-rating"
                  className="h-10 w-full rounded-xl border bg-surface px-3"
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} / 5
                    </option>
                  ))}
                </select>
                <Input
                  placeholder="Optional comment"
                  maxLength={1000}
                  value={ratingComment}
                  onChange={(e) => setRatingComment(e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button
                  onClick={async () => {
                    try {
                      await rateReview({
                        id: (s as Submission).review!._id,
                        rating,
                        comment: ratingComment,
                      }).unwrap()
                      toast.success('Thanks for rating your review.')
                      setRatingOpen(false)
                    } catch {
                      toast.error('Could not save your rating.')
                    }
                  }}
                >
                  Submit rating
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          {s.revisionHistory?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Revision history</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {s.revisionHistory.map((r, i) => (
                  <div className="rounded-xl border p-3 text-sm" key={`${r.attempt}:${i}`}>
                    <b>Attempt {r.attempt}</b>
                    <p className="text-xs text-muted">
                      {new Date(r.submittedAt).toLocaleString()} · {r.note}
                    </p>
                    <p className="mt-2 line-clamp-3 text-muted">{r.writeup}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
          {revise && (
            <Card>
              <CardHeader>
                <CardTitle>Revise and resubmit</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-xl border-l-4 border-amber-500 bg-amber-50 p-4 text-sm dark:bg-amber-950/20">
                  <b>Verifier feedback</b>
                  <p className="mt-1">
                    {(s as Submission).review?.feedback ||
                      'Review the latest feedback in the review section, then update your work.'}
                  </p>
                </div>
                <Input
                  type="url"
                  aria-label="Updated repository URL"
                  placeholder="Repository URL"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                />
                <Input
                  type="url"
                  aria-label="Updated live URL"
                  placeholder="Live URL"
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                />
                <Textarea
                  rows={8}
                  aria-label="Updated write-up"
                  value={writeup}
                  onChange={(e) => setWriteup(e.target.value)}
                />
                <Button
                  disabled={result.isLoading}
                  onClick={async () => {
                    try {
                      await update({
                        id,
                        repoUrl,
                        liveUrl,
                        writeup,
                        submit: true,
                        note: 'Revision submitted',
                      }).unwrap()
                      toast.success('Revision resubmitted.')
                    } catch {
                      toast.error('Could not resubmit. Please try again.')
                    }
                  }}
                >
                  Resubmit for review
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
        <aside className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Next steps</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full" asChild>
                <Link to={`/learner/chats?submissionId=${id}`}>Open chat</Link>
              </Button>
              <ScheduleCallDialog submissionId={id} label="Schedule call" />
              <Button variant="outline" className="w-full" asChild>
                <Link to={`/learner/payments?submissionId=${id}`}>Payment details</Link>
              </Button>
              <Button variant="outline" className="w-full" asChild>
                <Link to={`/learner/credentials?submissionId=${id}`}>Credential</Link>
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}

export function LearnerDashboardPage() {
  const { data } = useGetSubmissionsQuery({ page: '1', limit: '100' })
  const { data: recommendations } = useGetChallengesQuery({
    page: '1',
    limit: '3',
    sort: '-createdAt',
  })
  const userId = useAppSelector((state) => state.auth.user?._id)
  const { data: badges = [] } = useGetMyBadgesQuery()
  const { data: leaderboard = [] } = useGetLeaderboardQuery({ page: 1, limit: 100 })
  const ownScore = leaderboard.find((entry) => entry.user?._id === userId)
  const submissions = data?.items || []
  const active = submissions.filter((s) => !['approved', 'rejected'].includes(s.status))
  const latest = active[0]
  return (
    <div className="space-y-7">
      <PageHeader
        title="Your learning dashboard"
        description="Pick up your progress and keep building evidence of your skills."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Active submissions', String(active.length)],
          ['Credentials', ownScore ? String(ownScore.credentialsCount) : '—'],
          ['Points', ownScore ? String(Math.round(ownScore.points)) : '—'],
          ['Badges', String(badges.length)],
        ].map(([title, count]) => (
          <Card key={title}>
            <CardContent className="p-5">
              <p className="text-sm text-muted">{title}</p>
              <p className="mt-2 text-3xl font-bold">{count}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Continue where you left off</CardTitle>
          </CardHeader>
          <CardContent>
            {latest ? (
              <div>
                <p className="font-semibold">
                  {typeof latest.challenge === 'string' ? 'Your challenge' : latest.challenge.title}
                </p>
                <div className="mt-2">
                  <StatusBadge status={latest.status} />
                </div>
                <Button className="mt-4" asChild>
                  <Link to={`/submissions/${latest._id}`}>Continue submission</Link>
                </Button>
              </div>
            ) : (
              <p className="text-sm text-muted">No active work yet. Start a challenge to begin.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recommended challenges</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(recommendations?.items || []).slice(0, 3).map((challenge) => (
                <Link
                  key={challenge._id}
                  to={`/challenges/${challenge.slug || challenge._id}`}
                  className="block rounded-xl border p-3 hover:border-primary"
                >
                  <b className="text-sm">{challenge.title}</b>
                  <span className="mt-1 block text-xs capitalize text-muted">
                    {skillName(challenge.skill)} · {challenge.difficulty}
                  </span>
                </Link>
              ))}
            </div>
            <Button className="mt-4" variant="outline" asChild>
              <Link to="/challenges">Browse all challenges</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
