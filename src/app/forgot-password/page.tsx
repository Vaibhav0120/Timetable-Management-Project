"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { AuthShell } from "@/components/auth/AuthShell"
import { AuthError, AuthSubmit, EmailField } from "@/components/auth/AuthFields"
import { AuthLinkNotice } from "@/components/auth/AuthLinkNotice"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"

export default function ForgotPassword() {
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function sendLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setError(null)
    setPending(true)

    try {
      const { error } = await createClient().auth.resetPasswordForEmail(String(fields.get("email")).trim(), {
        redirectTo: `${window.location.origin}/auth/callback?type=recovery`,
      })
      if (error) throw error
      setSent(true)
    } catch (error) {
      setError(error instanceof Error ? error.message : "Couldn’t request a reset link. Try again.")
    } finally {
      setPending(false)
    }
  }

  if (sent) {
    return (
      <AuthShell title="Check your email" description="If an account matches that email, you’ll receive a link to reset your password.">
        <Button asChild className="min-h-11 w-full"><Link href="/login">Back to sign in</Link></Button>
        <Button variant="ghost" className="min-h-11 w-full" onClick={() => setSent(false)}>Use a different email</Button>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Forgot password?" description="Enter your account email to request a password reset link.">
      <AuthLinkNotice message="This reset link expired or was already used. Request a new one below." />
      <form onSubmit={sendLink} className="grid gap-4">
        <EmailField disabled={pending} />
        <AuthError message={error} />
        <AuthSubmit pending={pending}>{pending ? "Sending link…" : "Send reset link"}</AuthSubmit>
      </form>
      <Link href="/login" className="auth-link block text-center">Back to sign in</Link>
    </AuthShell>
  )
}
