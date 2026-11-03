"use client"

import { useState, useEffect, type FormEvent } from "react"
import Link from "next/link"
import { AuthShell } from "@/components/auth/AuthShell"
import { AuthError, AuthSubmit, NewPasswordFields } from "@/components/auth/AuthFields"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"

export default function ResetPassword() {
  const [session, setSession] = useState<"checking" | "ready" | "expired">("checking")
  const [pending, setPending] = useState(false)
  const [updated, setUpdated] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    createClient().auth.getUser().then(({ data }) => {
      if (active) setSession(data.user ? "ready" : "expired")
    }).catch(() => {
      if (active) setSession("expired")
    })
    return () => { active = false }
  }, [])

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (session !== "ready") return

    const fields = new FormData(event.currentTarget)
    const password = String(fields.get("password"))
    if (password !== fields.get("confirmPassword")) {
      setError("Passwords don’t match.")
      return
    }

    setError(null)
    setPending(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      await supabase.auth.signOut({ scope: "local" })
      setUpdated(true)
    } catch (error) {
      setError(error instanceof Error ? error.message : "Couldn’t update your password. Try again.")
    } finally {
      setPending(false)
    }
  }

  if (updated) {
    return (
      <AuthShell title="Password updated" description="You can sign in with your new password.">
        <Button asChild className="min-h-11 w-full"><Link href="/login">Sign in</Link></Button>
      </AuthShell>
    )
  }

  if (session === "expired") {
    return (
      <AuthShell title="Request a new reset link" description="This link is missing, expired, or already used.">
        <Button asChild className="min-h-11 w-full"><Link href="/forgot-password">Request reset link</Link></Button>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Reset password" description="Choose a new password for your account.">
      {session === "checking" ? <p role="status" className="text-sm text-muted-foreground">Checking your reset link…</p> : (
        <form onSubmit={savePassword} className="grid gap-4">
          <NewPasswordFields disabled={pending} />
          <AuthError message={error} />
          <AuthSubmit pending={pending}>{pending ? "Saving password…" : "Save password"}</AuthSubmit>
        </form>
      )}
    </AuthShell>
  )
}
