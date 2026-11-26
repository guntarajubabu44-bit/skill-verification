import { useState } from 'react'
import { Moon, Sun, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { useGetDemoStatusQuery } from '@/features/demo/demoApi'
import { useTheme } from '@/providers/ThemeProvider'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { FormControl, FormField, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  ConfirmDialog,
  CopyButton,
  CredentialBadge,
  DataTable,
  EmptyState,
  ErrorState,
  FileDropzone,
  MarkdownView,
  PageHeader,
  PriceTag,
  RatingStars,
  SearchInput,
  SkillBadge,
  StatusBadge,
  Stepper,
  UserAvatar,
} from '@/components/common'

const demoRows = [
  { id: '1', skill: 'TypeScript', level: 'Advanced', credentials: 4 },
  { id: '2', skill: 'React', level: 'Proficient', credentials: 3 },
]

export function UiShowcasePage() {
  const { resolvedTheme, toggleTheme } = useTheme()
  const demo = useGetDemoStatusQuery()
  const [search, setSearch] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [page, setPage] = useState(1)
  return (
    <TooltipProvider>
      <div className="mx-auto max-w-7xl px-5 py-10 lg:px-10">
        <PageHeader
          title="Design system"
          description="A practical component library and token preview for the Skill Verification platform."
          actions={
            <Button variant="outline" onClick={toggleTheme}>
              {resolvedTheme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
              {resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'}
            </Button>
          }
        />
        <div className="mb-8 flex items-center gap-3 rounded-2xl border bg-surface p-4 text-sm">
          <span className="grid size-9 place-items-center rounded-xl bg-accent text-primary">
            <Sparkles className="size-4" />
          </span>
          <div>
            <strong>RTK Query mock:</strong>{' '}
            {demo.isLoading
              ? 'Loading…'
              : demo.data?.message || demo.error
                ? demo.data?.message || 'Mock endpoint unavailable'
                : 'No response yet'}
          </div>
        </div>

        <section className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Surface', 'var(--surface)'],
            ['Primary', 'var(--primary)'],
            ['Accent', 'var(--accent)'],
            ['Success', 'var(--success)'],
          ].map(([name, color]) => (
            <Card key={name}>
              <CardContent className="flex items-center gap-3 p-4">
                <span className="size-9 rounded-xl border" style={{ background: color }} />
                <div>
                  <p className="text-sm font-semibold">{name}</p>
                  <p className="text-xs text-muted">Theme token</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>

        <div className="grid gap-6 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Actions and status</CardTitle>
              <CardDescription>Buttons, badges, ratings and utility actions.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3">
              <Button>Primary action</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="destructive">Remove</Button>
              <Badge>New</Badge>
              <StatusBadge status="approved" />
              <SkillBadge name="React" level="Advanced" />
              <CredentialBadge title="UI Engineering" />
              <RatingStars value={4} />
              <PriceTag paise={125000} />
              <CopyButton value="credential-7F20A" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Inputs and form fields</CardTitle>
              <CardDescription>
                Search, text, choice, selection and upload patterns.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="sample-input">Email address</Label>
                <Input id="sample-input" type="email" placeholder="you@example.com" />
              </div>
              <div className="space-y-2">
                <Label>Skill category</Label>
                <Select defaultValue="engineering">
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="engineering">Engineering</SelectItem>
                    <SelectItem value="design">Design</SelectItem>
                    <SelectItem value="data">Data</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>About your work</Label>
                <Textarea placeholder="A short introduction…" />
              </div>
              <FormField id="handle" error="Choose a public handle">
                <FormLabel>Public handle</FormLabel>
                <FormControl defaultValue="alex learner" />
                <FormMessage />
              </FormField>
              <div className="sm:col-span-2">
                <SearchInput value={search} onChange={setSearch} placeholder="Search skills…" />
              </div>
              <FileDropzone onFiles={setFiles} accept="PDF, PNG, JPG" />
              <p className="text-sm text-muted">
                {files.length ? files.map((file) => file.name).join(', ') : 'No files selected'}
              </p>
              <div className="flex items-center gap-2">
                <Checkbox id="terms" />
                <Label htmlFor="terms">I agree to the terms</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch id="available" defaultChecked />
                <Label htmlFor="available">Open to work</Label>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Overlays and navigation</CardTitle>
              <CardDescription>Dialogs, sheets, dropdown menus, tooltips and tabs.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex flex-wrap gap-3">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline">Open dialog</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Confirm your changes</DialogTitle>
                      <DialogDescription>
                        This is a reusable accessible dialog surface.
                      </DialogDescription>
                    </DialogHeader>
                    <Button>Continue</Button>
                  </DialogContent>
                </Dialog>
                <ConfirmDialog
                  title="Remove project?"
                  description="This action cannot be undone."
                  onConfirm={() => toast.success('Project removed')}
                >
                  <Button variant="outline">Confirm action</Button>
                </ConfirmDialog>
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline">Open sheet</Button>
                  </SheetTrigger>
                  <SheetContent>
                    <SheetTitle className="text-lg font-semibold">Side panel</SheetTitle>
                    <SheetDescription className="mt-2 text-sm text-muted">
                      A responsive panel for secondary workflows.
                    </SheetDescription>
                  </SheetContent>
                </Sheet>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline">More options</Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onSelect={() => toast.message('Edit selected')}>
                      Edit profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => toast.message('Share selected')}>
                      Share portfolio
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost">Hover for a hint</Button>
                  </TooltipTrigger>
                  <TooltipContent>Helpful context can live here.</TooltipContent>
                </Tooltip>
                <Button
                  variant="secondary"
                  onClick={() => toast.success('Your changes are saved.')}
                >
                  Show toast
                </Button>
              </div>
              <Tabs defaultValue="overview">
                <TabsList>
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="activity">Activity</TabsTrigger>
                </TabsList>
                <TabsContent value="overview" className="text-sm text-muted">
                  Overview tab content.
                </TabsContent>
                <TabsContent value="activity" className="text-sm text-muted">
                  Activity tab content.
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Progress and disclosure</CardTitle>
              <CardDescription>
                Progress bars, accordions, steps, avatars and loading placeholders.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <Progress value={68} />
              <Stepper steps={['Profile', 'Evidence', 'Review']} currentStep={1} />
              <div className="flex items-center gap-3">
                <UserAvatar name="Avery Morgan" />
                <Avatar>
                  <AvatarImage src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&h=80&fit=crop" />
                  <AvatarFallback>AM</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">Avery Morgan</p>
                  <p className="text-xs text-muted">Frontend engineer</p>
                </div>
              </div>
              <Accordion type="single" collapsible>
                <AccordionItem value="item-1">
                  <AccordionTrigger>How do credentials get verified?</AccordionTrigger>
                  <AccordionContent>
                    Each credential includes a public verification link and signed evidence record.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
              <div className="flex gap-3">
                <Skeleton className="size-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="xl:col-span-2">
            <CardHeader>
              <CardTitle>Data and feedback states</CardTitle>
              <CardDescription>
                Tables, server-side pagination, markdown, empty and error states.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <DataTable
                rows={demoRows.filter((row) =>
                  row.skill.toLowerCase().includes(search.toLowerCase()),
                )}
                columns={[
                  { key: 'skill', title: 'Skill', sortable: true },
                  { key: 'level', title: 'Level' },
                  { key: 'credentials', title: 'Credentials' },
                ]}
                rowKey={(row) => row.id}
                page={page}
                pages={3}
                onPageChange={setPage}
                sortKey="skill"
                sortDirection="asc"
                onSort={() => undefined}
              />
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Credential</TableHead>
                    <TableHead>Issued</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell>Product UI Foundations</TableCell>
                    <TableCell>Today</TableCell>
                    <TableCell>
                      <StatusBadge status="active" />
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
              <MarkdownView
                content={
                  '## Evidence summary\n\nThe applicant built a responsive interface and included **accessible controls**.'
                }
              />
              <div className="grid gap-3 md:grid-cols-2">
                <EmptyState
                  title="No notifications"
                  description="New review updates will appear here."
                />
                <ErrorState
                  title="Unable to load activity"
                  description="Your saved data is safe."
                  onRetry={() => toast.info('Retry requested')}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </TooltipProvider>
  )
}
