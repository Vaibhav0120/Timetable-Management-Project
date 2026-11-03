"use client"

import { useEffect, useState } from "react"
import type { User } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/client"

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    const { data: { subscription } } = createClient().auth.onAuthStateChange((_event, session) => {
      setUser((previous) => {
        const current = session?.user ?? null
        // Keep data hooks stable across token refreshes for the same account.
        return previous?.id === current?.id ? previous : current
      })
    })

    return () => subscription.unsubscribe()
  }, [])

  return { user }
}
