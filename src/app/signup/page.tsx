"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AuthShell } from "@/components/auth/AuthShell"
import { AuthError, AuthSubmit, EmailField, NewPasswordFields } from "@/components/auth/AuthFields"
import { GoogleSignIn } from "@/components/auth/GoogleSignIn"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"
import { addDefaultDataIfNeeded } from "@/lib/supabase/starter-data"

export default function Signup() {
  const [pending, setPending] = useState(false)
  const [confirmation, setConfirmation] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function signUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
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
      const { data, error } = await supabase.auth.signUp({
        email: String(fields.get("email")).trim(),
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      })
      if (error) throw error

      if (data.session && data.user) {
        await addDefaultDataIfNeeded(supabase, data.user.id)
        router.replace("/")
        router.refresh()
        return
      }

      setConfirmation(true)
    } catch (error) {
      setError(error instanceof Error ? error.message : "Couldn’t create your account. Try again.")
    } finally {
      setPending(false)
    }
  }

  if (confirmation) {
    return (
      <AuthShell title="Check your email" description="Open the verification link we sent to finish creating your account.">
        <Button asChild className="min-h-11 w-full"><Link href="/login">Back to sign in</Link></Button>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Create an account" description="Set up your timetable workspace.">
      <GoogleSignIn />
      <form onSubmit={signUp} className="grid gap-4">
        <EmailField disabled={pending} />
        <NewPasswordFields disabled={pending} />
        <AuthError message={error} />
        <AuthSubmit pending={pending}>{pending ? "Creating account…" : "Create account"}</AuthSubmit>
      </form>
      <p className="border-t pt-4 text-center text-sm text-muted-foreground">
        Already have an account?{" "}<Link href="/login" className="auth-link">Sign in</Link>
      </p>
    </AuthShell>
  )
}
