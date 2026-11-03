"use client"

import { useState } from "react"
import { Eye, EyeOff, LoaderCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function EmailField({ disabled }: { disabled: boolean }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor="email">Email address</Label>
      <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com"
        required disabled={disabled} className="min-h-11" />
    </div>
  )
}

export function PasswordField({ id = "password", label = "Password", autoComplete, disabled, describedBy }: {
  id?: string
  label?: string
  autoComplete: "current-password" | "new-password"
  disabled: boolean
  describedBy?: string
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input id={id} name={id} type={visible ? "text" : "password"} autoComplete={autoComplete}
          minLength={autoComplete === "new-password" ? 8 : undefined}
          required disabled={disabled} aria-describedby={describedBy} className="min-h-11 pr-12" />
        <Button type="button" variant="ghost" size="icon" disabled={disabled}
          className="absolute inset-y-0 right-0 size-11 text-muted-foreground"
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible} onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </Button>
      </div>
    </div>
  )
}

export function NewPasswordFields({ disabled }: { disabled: boolean }) {
  return (
    <>
      <PasswordField label="New password" autoComplete="new-password" disabled={disabled} describedBy="password-hint" />
      <p id="password-hint" className="-mt-2 text-xs text-muted-foreground">Use at least 8 characters.</p>
      <PasswordField id="confirmPassword" label="Confirm password" autoComplete="new-password" disabled={disabled} />
    </>
  )
}

export function AuthSubmit({ pending, children }: { pending: boolean; children: string }) {
  return (
    <Button type="submit" disabled={pending} className="min-h-11 w-full gap-2">
      {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </Button>
  )
}

export function AuthError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm leading-relaxed text-destructive">
      {message}
    </p>
  )
}
