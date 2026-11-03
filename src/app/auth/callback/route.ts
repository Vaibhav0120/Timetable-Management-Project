import { addDefaultDataIfNeeded } from "@/lib/supabase/starter-data"
import { createClient } from "@/lib/supabase/server"
import { NextResponse, type NextRequest } from "next/server"

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code")
  const recovery = request.nextUrl.searchParams.get("type") === "recovery"

  function redirect(path: string) {
    return NextResponse.redirect(new URL(path, request.url), {
      headers: { "Cache-Control": "private, no-store" },
    })
  }

  const errorPath = recovery ? "/forgot-password?error=auth_failed" : "/login?error=auth_failed"
  if (!code) return redirect(errorPath)

  const supabase = await createClient()
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)
  if (error || !data.user) return redirect(errorPath)

  if (recovery) return redirect("/reset-password")

  await addDefaultDataIfNeeded(supabase, data.user.id)
  return redirect("/")
}
