"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"
import { getSupabaseConfig } from "@/lib/supabase/config"
import { AuthError } from "./AuthFields"

export function GoogleSignIn() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function signIn() {
    setPending(true)
    setError(null)

    try {
      const { url, key } = getSupabaseConfig()
      const settings = await fetch(new URL("/auth/v1/settings", url), {
        headers: { apikey: key },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      })
      if (!settings.ok) throw new Error("Could not check sign-in methods")
      const { external } = await settings.json()
      if (!external?.google) {
        setError("Google sign-in is unavailable. You can sign in with email.")
        setPending(false)
        return
      }

      const { error } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      })
      if (error) throw error
    } catch {
      setError("Couldn’t open Google sign-in. Try again or use your email.")
      setPending(false)
    }
  }

  return (
    <div className="grid gap-3">
      <Button type="button" variant="outline" disabled={pending} onClick={signIn} className="min-h-11 w-full gap-3">
        <svg viewBox="0 0 48 48" className="size-4 shrink-0" aria-hidden="true">
          <path fill="#4285f4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9z"/>
          <path fill="#34a853" d="M24 44c5.5 0 10.1-1.8 13.5-5l-6.6-5c-1.8 1.2-4.2 2-6.9 2-5.3 0-9.8-3.6-11.5-8.5H5.7v5.2A20 20 0 0 0 24 44z"/>
          <path fill="#fbbc05" d="M12.5 27.5a12 12 0 0 1 0-7V15H5.7a20 20 0 0 0 0 17.7z"/>
          <path fill="#ea4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.9-5.9A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.7 15l6.8 5.5C14.2 15.6 18.7 12 24 12z"/>
        </svg>
        {pending ? "Opening Google…" : "Continue with Google"}
      </Button>
      <AuthError message={error} />
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" /> or use email <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  )
}
