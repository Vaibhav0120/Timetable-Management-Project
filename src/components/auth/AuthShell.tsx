import type { ReactNode } from "react"
import Link from "next/link"
import { CalendarDays } from "lucide-react"
import { ThemeToggle } from "@/components/theme/ThemeToggle"

const samplePeriods = [
  ["Mon", "Mathematics", "English"],
  ["Tue", "Physics", "Biology"],
  ["Wed", "English", "Mathematics"],
]

export function AuthShell({ title, description, children }: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-screen-2xl flex-col px-4 sm:px-8 lg:px-12">
      <header className="flex min-h-16 items-center justify-between gap-3 py-3 sm:min-h-20">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="brand-mark size-9"><CalendarDays className="size-5" aria-hidden="true" /></span>
          <span className="text-sm font-semibold tracking-tight sm:text-base">Timetable Manager</span>
        </div>
        <ThemeToggle />
      </header>
      <main className="grid flex-1 items-center gap-8 pb-8 pt-4 sm:pb-12 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,29rem)] lg:gap-12 lg:pb-16 xl:gap-20">
        <aside className="hidden min-w-0 self-center lg:block">
          <h2 className="max-w-xl text-4xl leading-tight xl:text-5xl">Plan the school week</h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
            Organize classes, assign teachers, and see each section’s schedule in one place.
          </p>
          <div className="glass-panel mt-8 max-w-xl p-5" aria-hidden="true">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
              <CalendarDays className="size-4 text-primary" /> Example schedule
            </div>
            <div className="grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 text-xs">
              <span />
              <span className="px-2 text-muted-foreground">9:00 AM</span>
              <span className="px-2 text-muted-foreground">10:00 AM</span>
              {samplePeriods.map(([day, first, second]) => (
                <div key={day} className="contents">
                  <span className="font-medium text-muted-foreground">{day}</span>
                  <span className="rounded-lg bg-accent px-2.5 py-2.5 font-medium text-accent-foreground">{first}</span>
                  <span className="rounded-lg bg-secondary px-2.5 py-2.5 font-medium text-secondary-foreground">{second}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
        <section className="auth-panel mx-auto w-full min-w-0 max-w-md lg:max-w-none" aria-labelledby="auth-title">
          <div>
            <h1 id="auth-title" className="text-2xl sm:text-3xl">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
          </div>
          {children}
        </section>
      </main>
      <footer className="pb-5 text-center text-xs text-muted-foreground">
        <Link href="/privacy" className="auth-link">Privacy</Link>
      </footer>
    </div>
  )
}
