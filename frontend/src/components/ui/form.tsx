import { createContext, useContext, type ComponentProps, type ReactNode } from 'react'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

const FieldContext = createContext<{ id: string; error?: string }>({ id: '' })
export function FormField({
  id,
  error,
  children,
}: {
  id: string
  error?: string
  children: ReactNode
}) {
  return (
    <FieldContext.Provider value={{ id, error }}>
      <div className="space-y-2">{children}</div>
    </FieldContext.Provider>
  )
}
export function FormLabel({ className, ...props }: ComponentProps<typeof Label>) {
  const { id, error } = useContext(FieldContext)
  return <Label htmlFor={id} className={cn(error && 'text-danger', className)} {...props} />
}
export function FormControl({ className, ...props }: ComponentProps<'input'>) {
  const { id, error } = useContext(FieldContext)
  return (
    <input
      id={id}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${id}-error` : undefined}
      className={cn(
        'h-10 w-full rounded-xl border bg-surface px-3 text-sm outline-none focus:ring-2 focus:ring-primary',
        error && 'border-danger',
        className,
      )}
      {...props}
    />
  )
}
export function FormMessage({ className, ...props }: ComponentProps<'p'>) {
  const { id, error } = useContext(FieldContext)
  if (!error) return null
  return (
    <p id={`${id}-error`} role="alert" className={cn('text-xs text-danger', className)} {...props}>
      {error}
    </p>
  )
}
