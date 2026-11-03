import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { getSupabaseConfig } from "./config"

const publicRoutes = new Set(["/login", "/signup", "/forgot-password", "/reset-password", "/privacy"])

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  // The callback must exchange the code before an authenticated session exists.
  if (pathname === "/auth/callback") return NextResponse.next({ request })

  let response = NextResponse.next({ request })
  const { url, key } = getSupabaseConfig()
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options)
        }
        for (const [name, value] of Object.entries(headers ?? {})) response.headers.set(name, value)
      },
    },
  })

  const { data } = await supabase.auth.getClaims()
  const signedIn = Boolean(data?.claims.sub)
  const destination = !signedIn && !publicRoutes.has(pathname)
    ? "/login"
    : signedIn && (pathname === "/login" || pathname === "/signup") ? "/" : null

  if (destination) {
    const redirect = NextResponse.redirect(new URL(destination, request.url))
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie)
    response = redirect
  }

  response.headers.set("Cache-Control", "private, no-store")
  return response
}
