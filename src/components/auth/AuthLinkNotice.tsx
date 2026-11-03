"use client"

import { Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { AuthError } from "./AuthFields"

function LinkNotice({ message }: { message: string }) {
  return <AuthError message={useSearchParams().has("error") ? message : null} />
}

export function AuthLinkNotice({ message }: { message: string }) {
  return <Suspense fallback={null}><LinkNotice message={message} /></Suspense>
}
