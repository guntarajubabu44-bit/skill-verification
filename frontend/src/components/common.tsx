import { useEffect, useState, type DragEvent, type ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Check, Clipboard, FileUp, Search, Star } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Pagination } from '@/components/ui/pagination'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn, formatINR } from '@/lib/utils'

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions}
    </header>
  )
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  page,
  pages,
  onPageChange,
  sortKey,
  sortDirection,
  onSort,
}: {
  rows: T[]
  columns: { key: string; title: string; render?: (row: T) => ReactNode; sortable?: boolean }[]
  rowKey: (row: T) => string
  page: number
  pages: number
  onPageChange: (page: number) => void
  sortKey?: string
  sortDirection?: 'asc' | 'desc'
  onSort?: (key: string, direction: 'asc' | 'desc') => void
}) {
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border bg-surface">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead key={column.key}>
                  <button
                    disabled={!column.sortable || !onSort}
                    className={cn(column.sortable && 'cursor-pointer hover:text-foreground')}
                    onClick={() =>
                      onSort?.(
                        column.key,
                        sortKey === column.key && sortDirection === 'asc' ? 'desc' : 'asc',
                      )
                    }
                  >
                    {column.title}
                    {sortKey === column.key ? (sortDirection === 'asc' ? ' ↑' : ' ↓') : ''}
                  </button>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={rowKey(row)}>
                {columns.map((column) => (
                  <TableCell key={column.key}>
                    {column.render
                      ? column.render(row)
                      : String((row as Record<string, unknown>)[column.key] ?? '—')}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Pagination page={page} pages={pages} onPageChange={onPageChange} />
    </div>
  )
}

export function EmptyState({
  title = 'Nothing here yet',
  description,
  action,
}: {
  title?: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed bg-surface px-6 py-10 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-accent text-primary">
        <Search className="size-5" />
      </div>
      <h3 className="font-semibold">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
export function ErrorState({
  title = 'Something went wrong',
  description = 'Please try again in a moment.',
  onRetry,
}: {
  title?: string
  description?: string
  onRetry?: () => void
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-900 dark:bg-rose-950/30"
    >
      <h3 className="font-semibold text-danger">{title}</h3>
      <p className="mt-1 text-sm text-muted">{description}</p>
      {onRetry && (
        <Button className="mt-4" variant="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}
export { FormField } from '@/components/ui/form'

export function ConfirmDialog({
  title,
  description,
  confirmLabel = 'Confirm',
  children,
  onConfirm,
}: {
  title: string
  description: string
  confirmLabel?: string
  children: ReactNode
  onConfirm: () => void
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="destructive" onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase()
  const variant = ['active', 'approved', 'completed', 'hired', 'verified', 'open'].includes(
    normalized,
  )
    ? 'success'
    : ['pending', 'suggested', 'in_progress', 'under_review'].includes(normalized)
      ? 'warning'
      : ['rejected', 'revoked', 'closed', 'failed'].includes(normalized)
        ? 'danger'
        : 'secondary'
  return <Badge variant={variant}>{status.replaceAll('_', ' ')}</Badge>
}
export function SkillBadge({ name, level }: { name: string; level?: string }) {
  return (
    <Badge variant="secondary" className="gap-1.5">
      <span className="size-1.5 rounded-full bg-primary" />
      {name}
      {level && <span className="text-muted">· {level}</span>}
    </Badge>
  )
}
export function CredentialBadge({ title, level = 'verified' }: { title: string; level?: string }) {
  return (
    <Badge variant="success" className="gap-1.5">
      <Check className="size-3" />
      {title}
      <span className="capitalize opacity-70">{level}</span>
    </Badge>
  )
}
export function UserAvatar({
  name,
  src,
  size = 'md',
}: {
  name: string
  src?: string | null
  size?: 'sm' | 'md' | 'lg'
}) {
  const initials = name
    .split(/\s+/)
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  return (
    <Avatar className={cn(size === 'sm' && 'size-8', size === 'lg' && 'size-14')}>
      <AvatarImage src={src || undefined} alt={name} />
      <AvatarFallback>{initials}</AvatarFallback>
    </Avatar>
  )
}

export function FileDropzone({
  onFiles,
  accept = '*/*',
  multiple = true,
}: {
  onFiles: (files: File[]) => void
  accept?: string
  multiple?: boolean
}) {
  const [dragging, setDragging] = useState(false)
  const takeFiles = (files: FileList | null) => {
    if (files) onFiles(Array.from(files))
  }
  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    setDragging(false)
    takeFiles(event.dataTransfer.files)
  }
  return (
    <label
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        'flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed bg-surface p-6 text-center transition-colors',
        dragging && 'border-primary bg-accent',
      )}
    >
      <FileUp className="mb-2 size-6 text-primary" />
      <span className="text-sm font-medium">Drop files here or browse</span>
      <span className="mt-1 text-xs text-muted">{accept}</span>
      <input
        className="sr-only"
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(event) => takeFiles(event.target.files)}
      />
    </label>
  )
}
export function MarkdownView({ content }: { content: string }) {
  return (
    <article className="space-y-3 text-sm leading-7">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => <h1 className="text-2xl font-bold tracking-tight">{children}</h1>,
          h2: ({ children }) => (
            <h2 className="text-xl font-semibold tracking-tight">{children}</h2>
          ),
          h3: ({ children }) => <h3 className="text-lg font-semibold">{children}</h3>,
          p: ({ children }) => <p className="text-muted">{children}</p>,
          ul: ({ children }) => <ul className="list-disc space-y-1 pl-5">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal space-y-1 pl-5">{children}</ol>,
          a: ({ children, href }) => (
            <a
              className="text-primary underline underline-offset-4"
              href={href}
              rel="noreferrer"
              target="_blank"
            >
              {children}
            </a>
          ),
          code: ({ children }) => (
            <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-xs">
              {children}
            </code>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </article>
  )
}
export function SearchInput({
  value,
  onChange,
  delay = 300,
  placeholder = 'Search…',
}: {
  value?: string
  onChange: (value: string) => void
  delay?: number
  placeholder?: string
}) {
  const [draft, setDraft] = useState(value || '')
  useEffect(() => setDraft(value || ''), [value])
  useEffect(() => {
    const timeout = window.setTimeout(() => onChange(draft), delay)
    return () => window.clearTimeout(timeout)
  }, [draft, delay, onChange])
  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <Input
        className="pl-9"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={placeholder}
      />
    </div>
  )
}
export function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={async () => {
        await navigator.clipboard.writeText(value)
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1500)
      }}
      aria-label={copied ? 'Copied' : 'Copy to clipboard'}
    >
      {copied ? <Check className="size-4" /> : <Clipboard className="size-4" />}
      {copied ? 'Copied' : 'Copy'}
    </Button>
  )
}
export function Stepper({ steps, currentStep }: { steps: string[]; currentStep: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-3">
      {steps.map((step, index) => (
        <li className="flex items-center gap-3" key={step}>
          <span
            className={cn(
              'grid size-8 place-items-center rounded-full text-xs font-semibold',
              index <= currentStep
                ? 'bg-primary text-primary-foreground'
                : 'bg-surface-muted text-muted',
            )}
          >
            {index < currentStep ? <Check className="size-4" /> : index + 1}
          </span>
          <span className={cn('text-sm', index === currentStep ? 'font-semibold' : 'text-muted')}>
            {step}
          </span>
          {index < steps.length - 1 && <span className="h-px w-8 bg-border" />}
        </li>
      ))}
    </ol>
  )
}
export function RatingStars({ value, max = 5 }: { value: number; max?: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${value} out of ${max} stars`}>
      {Array.from({ length: max }, (_, index) => (
        <Star
          key={index}
          className={cn('size-4', index < value ? 'fill-amber-400 text-amber-400' : 'text-border')}
        />
      ))}
    </div>
  )
}
export function PriceTag({ paise, className }: { paise: number; className?: string }) {
  return <span className={cn('font-semibold tabular-nums', className)}>{formatINR(paise)}</span>
}
