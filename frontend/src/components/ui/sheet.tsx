import * as DialogPrimitive from '@radix-ui/react-dialog'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'
import { DialogOverlay, DialogPortal } from './dialog'
export const Sheet = DialogPrimitive.Root
export const SheetTrigger = DialogPrimitive.Trigger
export const SheetClose = DialogPrimitive.Close
export const SheetTitle = DialogPrimitive.Title
export const SheetDescription = DialogPrimitive.Description
export function SheetContent({
  side = 'right',
  className,
  children,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & {
  side?: 'left' | 'right' | 'top' | 'bottom'
}) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        className={cn(
          'fixed z-50 bg-surface p-6 shadow-xl',
          side === 'right'
            ? 'inset-y-0 right-0 h-full w-[min(88vw,24rem)] border-l'
            : side === 'left'
              ? 'inset-y-0 left-0 h-full w-[min(88vw,24rem)] border-r'
              : side === 'top'
                ? 'inset-x-0 top-0 border-b'
                : 'inset-x-0 bottom-0 border-t',
          className,
        )}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}
