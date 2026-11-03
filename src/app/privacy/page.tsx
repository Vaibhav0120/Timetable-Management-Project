import type { Metadata } from "next"
import Link from "next/link"
import { AuthShell } from "@/components/auth/AuthShell"

export const metadata: Metadata = {
  title: "Privacy | Timetable Manager",
  description: "How Timetable Manager uses sign-in and scheduling data.",
}

export default function PrivacyPage() {
  return (
    <AuthShell title="Privacy" description="How Timetable Manager uses your account and scheduling data.">
      <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground">
        <section>
          <h2 className="mb-1 text-base">Your account</h2>
          <p>Supabase Auth handles email sign-in and session cookies. If you use Google sign-in, Google shares your email address and basic profile with Supabase Auth so the app can identify your account and sign you in.</p>
        </section>
        <section>
          <h2 className="mb-1 text-base">Your workspace</h2>
          <p>Timetables, classes, sections, teachers, subjects, and periods are stored in Supabase. The app uses database access policies to limit workspace records to the account that owns them. Your theme choice is stored in your browser.</p>
        </section>
        <section>
          <h2 className="mb-1 text-base">Your choices</h2>
          <p>You can sign in with email and manage your schedules from the app. You can revoke Google access from your Google Account. For account deletion or questions about your data, contact <a className="auth-link break-words" href="mailto:vaibhavsh0120@gmail.com">vaibhavsh0120@gmail.com</a>.</p>
        </section>
      </div>
      <Link href="/login" className="auth-link block border-t pt-4 text-sm">Back to sign in</Link>
    </AuthShell>
  )
}
