import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ArrowRight, Clock3 } from 'lucide-react'
import { PageHeader, MarkdownView, StatusBadge, ErrorState, EmptyState } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useGetSkillsQuery } from '@/features/learning/learningApi'
import {
  useAcceptReviewMutation,
  useApplyVerifierMutation,
  useDeclineReviewMutation,
  useGetReviewQueueQuery,
  useGetReviewQuery,
  useGetVerifierProfileQuery,
  useGetVerifierRatingsQuery,
  useRequestRevisionMutation,
  useSubmitReviewMutation,
  useUploadReviewEvidenceMutation,
  useUpdateVerifierProfileMutation,
  type Review,
} from '@/features/verifier/verifierApi'
import { useGetVerifierPaymentsQuery } from '@/features/verifier/verifierApi'
import { formatINR } from '@/lib/utils'
import { ChatPanel } from '@/pages/ChatPages'
import { ScheduleCallDialog } from '@/pages/CallPages'

export function VerifierApplyPage() {
  const { data: skills = [] } = useGetSkillsQuery()
  const [apply, state] = useApplyVerifierMutation()
  const navigate = useNavigate()
  const [company, setCompany] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [yearsExperience, setYears] = useState('0')
  const [linkedinUrl, setLinkedin] = useState('')
  const [bio, setBio] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [proof, setProof] = useState<File | null>(null)
  async function submit(event: FormEvent) {
    event.preventDefault()
    const body = new FormData()
    body.append('company', company)
    body.append('jobTitle', jobTitle)
    body.append('yearsExperience', yearsExperience)
    body.append('linkedinUrl', linkedinUrl)
    body.append('bio', bio)
    body.append('expertise', JSON.stringify(selected))
    if (proof) body.append('proof', proof)
    try {
      await apply(body).unwrap()
      toast.success('Application submitted.')
      navigate('/verifier/status')
    } catch {
      toast.error(
        'Could not submit the verifier application. The verifier application API may not be enabled yet.',
      )
    }
  }
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Apply to become a verifier"
        description="Share your experience and expertise. An admin will review your application."
      />
      <Card>
        <CardContent className="p-6">
          <form className="space-y-5" onSubmit={submit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Company</Label>
                <Input required value={company} onChange={(e) => setCompany(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Job title</Label>
                <Input required value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Years of experience</Label>
                <Input
                  type="number"
                  min="0"
                  max="60"
                  required
                  value={yearsExperience}
                  onChange={(e) => setYears(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>LinkedIn URL</Label>
                <Input
                  type="url"
                  placeholder="https://linkedin.com/in/…"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedin(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Professional bio</Label>
              <Textarea
                required
                minLength={40}
                maxLength={3000}
                rows={5}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Skills you can review</Label>
              <div className="grid max-h-56 gap-2 overflow-auto rounded-xl border p-3 sm:grid-cols-2">
                {skills.map((skill) => (
                  <label key={skill._id} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={selected.includes(skill._id)}
                      onCheckedChange={(checked) =>
                        setSelected((old) =>
                          checked ? [...old, skill._id] : old.filter((id) => id !== skill._id),
                        )
                      }
                    />
                    {skill.name}
                  </label>
                ))}
              </div>
              <p className="text-xs text-muted">Choose at least one area of expertise.</p>
            </div>
            <div className="space-y-2">
              <Label>Proof of employment (PDF or image)</Label>
              <Input
                type="file"
                accept="application/pdf,image/png,image/jpeg"
                onChange={(e) => setProof(e.target.files?.[0] || null)}
              />
              <p className="text-xs text-muted">
                Your proof is shared with administrators for verification.
              </p>
            </div>
            <Button disabled={state.isLoading || selected.length === 0}>
              {state.isLoading ? 'Submitting…' : 'Submit application'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export function VerifierStatusPage() {
  const { data, isLoading, isError } = useGetVerifierProfileQuery()
  if (isLoading) return <div className="h-48 animate-pulse rounded-2xl bg-surface-muted" />
  if (isError || !data)
    return (
      <EmptyState
        title="No verifier application found"
        description="Submit your experience and skills to apply."
        action={
          <Button asChild>
            <Link to="/verifier/apply">Apply now</Link>
          </Button>
        }
      />
    )
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Application status"
        description="Your verifier application and current approval status."
      />
      <Card>
        <CardHeader>
          <CardTitle className="capitalize">{data.status.replaceAll('_', ' ')}</CardTitle>
          <CardDescription>
            {data.status === 'pending'
              ? 'Your application is in the admin review queue.'
              : data.status === 'approved'
                ? 'You can now accept and review assigned work.'
                : 'Review the application details and contact support if you need help.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <b>{data.jobTitle}</b> at {data.company}
          </p>
          <p>{data.yearsExperience} years experience</p>
          <Button asChild variant="outline">
            <Link to="/verifier/profile">View profile</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

function countdown(target?: string) {
  if (!target) return 'Deadline not set'
  const remaining = new Date(target).getTime() - Date.now()
  if (remaining <= 0) return 'Deadline passed'
  const hours = Math.floor(remaining / 3600000)
  const days = Math.floor(hours / 24)
  return days
    ? `${days}d ${hours % 24}h left`
    : `${hours}h ${Math.floor((remaining % 3600000) / 60000)}m left`
}
function urgency(target?: string) {
  if (!target) return 'text-muted'
  const hours = (new Date(target).getTime() - Date.now()) / 3600000
  return hours < 12 ? 'text-danger' : hours < 36 ? 'text-amber-600' : 'text-muted'
}

export function VerifierQueuePage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('status') || 'assigned'
  const { data = [], isLoading, isError, refetch } = useGetReviewQueueQuery()
  const [accept] = useAcceptReviewMutation()
  const [decline] = useDeclineReviewMutation()
  const [declining, setDeclining] = useState<Review | null>(null)
  const [reason, setReason] = useState('')
  const visible = data.filter((r) =>
    tab === 'assigned'
      ? r.status === 'assigned'
      : tab === 'in_progress'
        ? ['accepted', 'in_progress'].includes(r.status)
        : tab === 'revision_requested'
          ? r.status === 'revision_requested'
          : r.status === 'completed',
  )
  const tabs = ['assigned', 'in_progress', 'revision_requested', 'completed']
  async function acceptOne(id: string) {
    try {
      await accept(id).unwrap()
      toast.success('Review accepted.')
    } catch {
      toast.error('Could not accept this review.')
    }
  }
  async function declineOne(event: FormEvent) {
    event.preventDefault()
    if (!declining) return
    try {
      await decline({ id: declining._id, reason }).unwrap()
      toast.success('Review declined.')
      setDeclining(null)
      setReason('')
    } catch {
      toast.error('Could not decline this review.')
    }
  }
  return (
    <div className="space-y-6">
      <PageHeader
        title="Review queue"
        description="Accept assigned work and keep an eye on upcoming review deadlines."
      />
      <div className="flex flex-wrap gap-2">
        {tabs.map((value) => (
          <Button
            key={value}
            variant={tab === value ? 'default' : 'outline'}
            className="capitalize"
            onClick={() => setParams({ status: value })}
          >
            {value.replaceAll('_', ' ')}{' '}
            <span className="ml-2 opacity-70">
              {
                data.filter((r) =>
                  value === 'in_progress'
                    ? ['accepted', 'in_progress'].includes(r.status)
                    : r.status === value,
                ).length
              }
            </span>
          </Button>
        ))}
      </div>
      {isLoading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-surface-muted" />
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : visible.length ? (
        <div className="space-y-3">
          {visible.map((review) => (
            <Card key={review._id}>
              <CardContent className="flex flex-wrap items-center gap-5 p-5">
                <div className="min-w-52 flex-1">
                  <p className="text-xs text-muted">
                    {review.challenge?.title || 'Challenge review'}
                  </p>
                  <h2 className="mt-1 font-semibold">
                    {review.learner?.name || review.submission?.learner?.name || 'Learner'}
                  </h2>
                  <p className={`mt-2 flex items-center gap-1 text-sm ${urgency(review.deadline)}`}>
                    <Clock3 className="size-4" />
                    {countdown(review.deadline)}
                  </p>
                </div>
                <StatusBadge status={review.status} />
                <div className="flex gap-2">
                  {review.status === 'assigned' && (
                    <>
                      <Button onClick={() => void acceptOne(review._id)}>Accept</Button>
                      <Button variant="outline" onClick={() => setDeclining(review)}>
                        Decline
                      </Button>
                    </>
                  )}
                  <Button asChild variant="outline">
                    <Link to={`/reviews/${review._id}`}>
                      Open review <ArrowRight className="ml-2 size-4" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No reviews in this tab"
          description="New work will appear here when it is assigned to you."
        />
      )}
      <Dialog open={!!declining} onOpenChange={(open) => !open && setDeclining(null)}>
        <DialogContent>
          <form onSubmit={declineOne}>
            <DialogHeader>
              <DialogTitle>Decline this review?</DialogTitle>
              <DialogDescription>
                Provide a reason so the assignment team can reassign it.
              </DialogDescription>
            </DialogHeader>
            <Textarea
              className="my-4"
              required
              minLength={5}
              maxLength={1000}
              placeholder="Reason for declining"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <DialogFooter>
              <Button type="submit">Confirm decline</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

type CriterionScore = {
  criterion: string
  score: number
  maxScore: number
  comments: string
  weight: number
}
type EvidenceItem = { type: string; url: string; name: string; notes: string }
export function ReviewWorkspacePage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { data: review, isLoading, isError, refetch } = useGetReviewQuery(id)
  const [submitReview, submitState] = useSubmitReviewMutation()
  const [requestRevision, revisionState] = useRequestRevisionMutation()
  const [uploadEvidence, evidenceState] = useUploadReviewEvidenceMutation()
  const [scores, setScores] = useState<CriterionScore[]>([])
  const [feedback, setFeedback] = useState('')
  const [decision, setDecision] = useState('approved')
  const [evidence, setEvidence] = useState<EvidenceItem[]>([
    { type: 'link', url: '', name: '', notes: '' },
  ])
  useEffect(() => {
    if (review) {
      const saved = localStorage.getItem(`review-draft:${id}`)
      if (saved) {
        try {
          const draft = JSON.parse(saved)
          setScores(draft.scores)
          setFeedback(draft.feedback)
          setDecision(draft.decision)
          setEvidence(draft.evidence)
        } catch {
          setScores(review.challenge.rubric.map((r) => ({ ...r, score: 0, comments: '' })))
        }
      } else setScores(review.challenge.rubric.map((r) => ({ ...r, score: 0, comments: '' })))
    }
  }, [id, review])
  const total = useMemo(
    () => scores.reduce((sum, r) => sum + (r.maxScore ? (r.score / r.maxScore) * r.weight : 0), 0),
    [scores],
  )
  if (isLoading) return <div className="h-screen animate-pulse rounded-2xl bg-surface-muted" />
  if (isError || !review) return <ErrorState title="Review could not be loaded" onRetry={refetch} />
  const submission = review.submission
  const passingScore = review.challenge.passingScore
  const passed = total >= (passingScore || 70)
  const saveDraft = () => {
    localStorage.setItem(
      `review-draft:${id}`,
      JSON.stringify({ scores, feedback, decision, evidence }),
    )
    toast.success('Review draft saved on this device.')
  }
  const body = {
    id,
    decision,
    score: Math.round(total),
    feedback,
    rubricScores: scores.map(({ criterion, score, maxScore, comments }) => ({
      criterion,
      score,
      maxScore,
      comments,
    })),
    evidence: evidence.filter((e) => e.url && e.name),
  }
  async function finalize() {
    if (!feedback.trim()) {
      toast.error('Add overall feedback before submitting.')
      return
    }
    if (decision === 'approved' && body.evidence.length === 0) {
      toast.error('Add at least one evidence item to approve this submission.')
      return
    }
    if (scores.some((r) => r.score < 0 || r.score > r.maxScore)) {
      toast.error('Each score must be between zero and its maximum.')
      return
    }
    if (
      !window.confirm(
        `Submit review?\n\nDecision: ${decision.replaceAll('_', ' ')}\nWeighted score: ${Math.round(total)} / 100\nPassing score: ${passingScore}%`,
      )
    )
      return
    try {
      if (decision === 'revision_requested') await requestRevision({ ...body, feedback }).unwrap()
      else await submitReview(body).unwrap()
      localStorage.removeItem(`review-draft:${id}`)
      toast.success('Review submitted.')
      navigate('/reviews/queue')
    } catch {
      toast.error('Could not submit the review. Please retry.')
    }
  }
  return (
    <div className="space-y-5">
      <PageHeader
        title={review.challenge.title}
        description={`Review for ${review.learner?.name || 'learner'} · ${review.status}`}
        actions={
          <Button variant="outline" asChild>
            <Link to="/reviews/queue">Back to queue</Link>
          </Button>
        }
      />
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <section className="space-y-4 xl:sticky xl:top-4">
          <Card>
            <CardHeader>
              <CardTitle>Submission</CardTitle>
              <CardDescription>Review the learner’s evidence and submission notes.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {submission.repoUrl && (
                <p className="text-sm">
                  Repository{' '}
                  <a
                    className="text-primary underline"
                    href={submission.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {submission.repoUrl}
                  </a>
                </p>
              )}
              {submission.liveUrl && (
                <p className="text-sm">
                  Live project{' '}
                  <a
                    className="text-primary underline"
                    href={submission.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {submission.liveUrl}
                  </a>
                </p>
              )}
              <div className="max-h-[50vh] overflow-auto rounded-xl border p-4">
                <MarkdownView content={submission.writeup || '_No write-up supplied._'} />
              </div>
              <div className="space-y-2">
                {submission.files?.map((f) => (
                  <a
                    className="block rounded-xl border p-3 text-sm text-primary"
                    href={f.url}
                    target="_blank"
                    rel="noreferrer"
                    key={f._id}
                  >
                    {f.name} · {(f.size / 1024 / 1024).toFixed(1)} MB
                  </a>
                ))}
              </div>
              <p className="rounded-lg bg-surface-muted p-3 text-xs text-muted">
                AI hint usage details are not currently included in the review response.
              </p>
            </CardContent>
          </Card>
          <ChatPanel reviewId={id} title="Review chat" />
          <Card>
            <CardContent className="flex flex-wrap gap-2 p-4">
              <ScheduleCallDialog reviewId={id} label="Schedule call" />
              <Button variant="ghost" disabled>
                AI Assist · coming soon
              </Button>
            </CardContent>
          </Card>
        </section>
        <section className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Rubric scoring</CardTitle>
              <CardDescription>
                Scores are weighted against each criterion’s maximum.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {scores.map((r, index) => (
                <div key={r.criterion} className="space-y-3 rounded-xl border p-4">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <h3 className="font-semibold">{r.criterion}</h3>
                      <p className="text-xs text-muted">
                        Weight {r.weight}% · max score {r.maxScore}
                      </p>
                    </div>
                    <span className="text-sm font-semibold">
                      {r.score}/{r.maxScore}
                    </span>
                  </div>
                  <Input
                    aria-label={`${r.criterion} score`}
                    type="number"
                    min="0"
                    max={r.maxScore}
                    step="1"
                    value={r.score}
                    onChange={(e) =>
                      setScores((old) =>
                        old.map((item, i) =>
                          i === index
                            ? {
                                ...item,
                                score: Math.min(r.maxScore, Math.max(0, Number(e.target.value))),
                              }
                            : item,
                        ),
                      )
                    }
                  />
                  <Textarea
                    aria-label={`${r.criterion} comment`}
                    placeholder="Criterion feedback (optional)"
                    maxLength={2000}
                    value={r.comments}
                    onChange={(e) =>
                      setScores((old) =>
                        old.map((item, i) =>
                          i === index ? { ...item, comments: e.target.value } : item,
                        ),
                      )
                    }
                  />
                </div>
              ))}
              <div className="flex items-center justify-between rounded-xl bg-surface-muted p-4">
                <div>
                  <b>Weighted score</b>
                  <p className="text-xs text-muted">
                    Passing score: {review.challenge.passingScore}%
                  </p>
                </div>
                <div
                  className={`text-2xl font-bold ${passed ? 'text-emerald-600' : 'text-amber-600'}`}
                >
                  {Math.round(total)} / 100
                </div>
              </div>
              <div className="space-y-2">
                <Label>Overall feedback</Label>
                <Textarea
                  rows={5}
                  required
                  maxLength={5000}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Summarize strengths, gaps, and next steps…"
                />
              </div>
              <fieldset className="space-y-3">
                <legend className="text-sm font-medium">Decision</legend>
                <div className="flex flex-wrap gap-4">
                  {[
                    ['approved', 'Approve'],
                    ['revision_requested', 'Request revision'],
                    ['rejected', 'Reject'],
                  ].map(([value, label]) => (
                    <label key={value} className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name="decision"
                        value={value}
                        checked={decision === value}
                        onChange={() => setDecision(value)}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="space-y-3">
                <div>
                  <Label>Evidence supporting your decision</Label>
                  <p className="text-xs text-muted">
                    Approval requires at least one evidence link or file reference.
                  </p>
                </div>
                {evidence.map((item, index) => (
                  <div className="grid gap-2 rounded-xl border p-3 sm:grid-cols-2" key={index}>
                    <Input
                      aria-label="Evidence name"
                      placeholder="Evidence title"
                      value={item.name}
                      onChange={(e) =>
                        setEvidence((old) =>
                          old.map((x, i) => (i === index ? { ...x, name: e.target.value } : x)),
                        )
                      }
                    />
                    <Input
                      aria-label="Evidence URL"
                      type="url"
                      placeholder="https://…"
                      value={item.url}
                      onChange={(e) =>
                        setEvidence((old) =>
                          old.map((x, i) => (i === index ? { ...x, url: e.target.value } : x)),
                        )
                      }
                    />
                    <Textarea
                      className="sm:col-span-2"
                      aria-label="Evidence notes"
                      placeholder="Notes"
                      value={item.notes}
                      onChange={(e) =>
                        setEvidence((old) =>
                          old.map((x, i) => (i === index ? { ...x, notes: e.target.value } : x)),
                        )
                      }
                    />
                  </div>
                ))}
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setEvidence((old) => [...old, { type: 'link', url: '', name: '', notes: '' }])
                    }
                  >
                    Add link or note
                  </Button>
                  <label className="inline-flex cursor-pointer items-center rounded-xl border px-3 py-2 text-sm hover:bg-surface-muted">
                    {evidenceState.isLoading ? 'Uploading…' : 'Upload evidence file'}
                    <input
                      className="sr-only"
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.zip,.md,.txt"
                      disabled={evidenceState.isLoading}
                      onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        try {
                          const updated = await uploadEvidence({ id, file }).unwrap()
                          const item = updated.evidence.at(-1)
                          if (item)
                            setEvidence((old) => [
                              ...old,
                              {
                                type: item.type,
                                url: item.url,
                                name: item.name,
                                notes: item.notes || '',
                              },
                            ])
                          toast.success('Evidence file uploaded.')
                        } catch {
                          toast.error('Could not upload evidence file.')
                        }
                        e.target.value = ''
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-t pt-4">
                <Button variant="outline" onClick={saveDraft}>
                  Save draft
                </Button>
                <Button
                  disabled={submitState.isLoading || revisionState.isLoading}
                  onClick={() => void finalize()}
                >
                  {decision === 'revision_requested' ? 'Request revision' : 'Submit review'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  )
}

export function VerifierProfilePage() {
  const { data: profile, isLoading, isError, refetch } = useGetVerifierProfileQuery()
  const { data: skills = [] } = useGetSkillsQuery()
  const [update, state] = useUpdateVerifierProfileMutation()
  const [bio, setBio] = useState('')
  const [expertise, setExpertise] = useState<string[]>([])
  const [maxActiveReviews, setMax] = useState(5)
  const [isAvailable, setAvailable] = useState(true)
  useEffect(() => {
    if (profile) {
      setBio(profile.bio || '')
      setMax(profile.maxActiveReviews)
      setAvailable(profile.isAvailable)
      setExpertise(
        profile.expertise.map((skill) => (typeof skill === 'string' ? skill : skill._id)),
      )
    }
  }, [profile])
  if (isLoading) return <div className="h-64 animate-pulse rounded-2xl bg-surface-muted" />
  if (isError || !profile)
    return <ErrorState title="Verifier profile unavailable" onRetry={refetch} />
  const profileId = typeof profile.user === 'string' ? profile.user : profile.user._id
  return (
    <div className="space-y-6">
      <PageHeader
        title="Verifier profile"
        description="Manage your review capacity and public expertise profile."
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Profile & availability</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault()
                try {
                  await update({ bio, expertise, maxActiveReviews, isAvailable }).unwrap()
                  toast.success('Profile updated.')
                } catch {
                  toast.error('Could not update profile.')
                }
              }}
            >
              <div className="space-y-2">
                <Label>Bio</Label>
                <Textarea rows={6} value={bio} onChange={(e) => setBio(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Maximum active reviews</Label>
                <Input
                  type="number"
                  min="1"
                  max="50"
                  value={maxActiveReviews}
                  onChange={(e) => setMax(Number(e.target.value))}
                />
              </div>
              <div className="space-y-2">
                <Label>Expertise</Label>
                <div className="grid max-h-48 gap-2 overflow-auto rounded-xl border p-3 sm:grid-cols-2">
                  {skills.map((skill) => (
                    <label key={skill._id} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={expertise.includes(skill._id)}
                        onCheckedChange={(checked) =>
                          setExpertise((old) =>
                            checked ? [...old, skill._id] : old.filter((id) => id !== skill._id),
                          )
                        }
                      />
                      {skill.name}
                    </label>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={isAvailable} onCheckedChange={(v) => setAvailable(Boolean(v))} />
                Available for new reviews
              </label>
              <Button disabled={state.isLoading}>Save profile</Button>
            </form>
          </CardContent>
        </Card>
        <RatingsCard id={profileId} />
        <Card>
          <CardHeader>
            <CardTitle>Workload</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex justify-between text-sm">
              <span>Active reviews</span>
              <b>
                {profile.activeReviews} / {profile.maxActiveReviews}
              </b>
            </div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-primary"
                style={{
                  width: `${Math.min(100, (profile.activeReviews / profile.maxActiveReviews) * 100)}%`,
                }}
              />
            </div>
            <p className="mt-3 text-sm text-muted">
              {profile.isAvailable ? 'Available for assignment' : 'Currently unavailable'}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function RatingsCard({ id }: { id: string }) {
  const { data } = useGetVerifierRatingsQuery(id)
  return (
    <Card>
      <CardHeader>
        <CardTitle>Public ratings</CardTitle>
        <CardDescription>
          {data
            ? `${data.rating.toFixed(1)} / 5 · ${data.ratingCount} ratings`
            : 'Ratings from completed reviews'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {data?.reviews?.length ? (
          data.reviews.map((review, i) => (
            <div key={i} className="border-t pt-3">
              <p className="font-medium">
                {'★'.repeat(review.rating)}
                {'☆'.repeat(5 - review.rating)}
              </p>
              <p className="mt-1 text-sm text-muted">{review.comment}</p>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted">No ratings yet.</p>
        )}
      </CardContent>
    </Card>
  )
}

export function VerifierDashboardPage() {
  const { data: profile } = useGetVerifierProfileQuery()
  const { data: reviews = [] } = useGetReviewQueueQuery()
  const { data: payments = [] } = useGetVerifierPaymentsQuery()
  const active =
    profile?.activeReviews ||
    reviews.filter((r) => ['accepted', 'in_progress'].includes(r.status)).length
  const pending = reviews.filter((r) => r.status === 'assigned')
  const earnings = payments
    .filter((payment) => ['released', 'held'].includes(payment.status))
    .reduce((sum, payment) => sum + payment.verifierSharePaise, 0)
  return (
    <div className="space-y-6">
      <PageHeader
        title="Verifier dashboard"
        description="Your review workload, deadlines, and performance at a glance."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Active workload', `${active} / ${profile?.maxActiveReviews ?? '—'}`],
          ['Pending acceptance', String(pending.length)],
          ['Rating', profile?.rating ? `${profile.rating.toFixed(1)} / 5` : 'No ratings'],
          ['Completed reviews', String(profile?.reviewsCompleted ?? 0)],
          ['Earnings', formatINR(earnings)],
        ].map(([label, value]) => (
          <Card key={label}>
            <CardContent className="p-5">
              <p className="text-sm text-muted">{label}</p>
              <p className="mt-2 text-2xl font-bold">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Pending acceptances</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {pending.length ? (
              pending.slice(0, 5).map((r) => (
                <Link
                  className="flex items-center justify-between rounded-xl border p-3 hover:border-primary"
                  key={r._id}
                  to={`/reviews/${r._id}`}
                >
                  <span>
                    <b className="block text-sm">{r.challenge?.title}</b>
                    <span className={`text-xs ${urgency(r.acceptDeadline)}`}>
                      {countdown(r.acceptDeadline)}
                    </span>
                  </span>
                  <ArrowRight className="size-4" />
                </Link>
              ))
            ) : (
              <p className="text-sm text-muted">Nothing is waiting for acceptance.</p>
            )}
            <Button asChild variant="outline">
              <Link to="/reviews/queue">Open review queue</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Upcoming deadlines</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {reviews
              .filter((r) => ['accepted', 'in_progress'].includes(r.status))
              .sort(
                (a, b) =>
                  new Date(a.deadline || '9999').getTime() -
                  new Date(b.deadline || '9999').getTime(),
              )
              .slice(0, 5)
              .map((r) => (
                <div className="flex justify-between gap-3 border-b pb-3 text-sm" key={r._id}>
                  <span>{r.challenge?.title}</span>
                  <span className={urgency(r.deadline)}>{countdown(r.deadline)}</span>
                </div>
              ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
