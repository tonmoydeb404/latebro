import { Checkbox } from "@workspace/ui/components/checkbox"
import { Label } from "@workspace/ui/components/label"
import { cn } from "@workspace/ui/lib/utils"
import { useId, type ReactNode } from "react"

type Props = {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  label: string
  /** Plain-words explanation shown under the label. */
  hint?: ReactNode
  disabled?: boolean
  className?: string
}

/**
 * A yes/no choice as a real checkbox with a clickable label. Use this instead
 * of a pressed-looking toggle button: people recognise a checkbox at once.
 */
export const CheckOption = ({
  checked,
  onCheckedChange,
  label,
  hint,
  disabled,
  className,
}: Props) => {
  const id = useId()
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <Checkbox
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(v) => onCheckedChange(v === true)}
        className="mt-0.5 size-5"
      />
      <Label
        htmlFor={id}
        className="flex flex-col items-start gap-0.5 text-sm leading-snug font-medium"
      >
        {label}
        {hint && (
          <span className="text-xs font-normal text-muted-foreground">
            {hint}
          </span>
        )}
      </Label>
    </div>
  )
}
