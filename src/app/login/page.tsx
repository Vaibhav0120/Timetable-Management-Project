"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AuthShell } from "@/components/auth/AuthShell"
import { AuthError, AuthSubmit, EmailField, PasswordField } from "@/components/auth/AuthFields"
import { AuthLinkNotice } from "@/components/auth/AuthLinkNotice"
import { GoogleSignIn } from "@/components/auth/GoogleSignIn"
import { createClient } from "@/lib/supabase/client"

export default function Login() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setError(null)
    setPending(true)

    try {
      const { error } = await createClient().auth.signInWithPassword({
        email: String(fields.get("email")).trim(),
        password: String(fields.get("password")),
      })
      if (error) throw error
      router.replace("/")
      router.refresh()
    } catch (error) {
      setError(error instanceof Error ? error.message : "Couldn’t sign in. Try again.")
      setPending(false)
    }
  }

  return (
    <AuthShell title="Sign in" description="Open your timetable workspace.">
      <AuthLinkNotice message="This sign-in link couldn’t be used. Try signing in again." />
      <GoogleSignIn />
      <form onSubmit={signIn} className="grid gap-4">
        <EmailField disabled={pending} />
        <PasswordField autoComplete="current-password" disabled={pending} />
        <Link href="/forgot-password" className="auth-link -mt-2 justify-self-end">Forgot password?</Link>
        <AuthError message={error} />
        <AuthSubmit pending={pending}>{pending ? "Signing in…" : "Sign in"}</AuthSubmit>
      </form>
      <p className="border-t pt-4 text-center text-sm text-muted-foreground">
        New here?{" "}<Link href="/signup" className="auth-link">Create an account</Link>
      </p>
    </AuthShell>
  )
}
