import type { ReactNode } from "react"
import Link from "next/link"
import { CalendarDays, Layers, UsersRound } from "lucide-react"
import { ThemeToggle } from "@/components/theme/ThemeToggle"

export function AuthShell({ title, description, children }: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 sm:px-8 lg:px-12">
      <header className="flex min-h-16 items-center justify-between gap-3 py-3 sm:min-h-20">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="brand-mark size-9"><CalendarDays className="size-5" aria-hidden="true" /></span>
          <span className="text-sm font-semibold tracking-tight sm:text-base">Timetable Manager</span>
        </div>
        <ThemeToggle />
      </header>
      <main className="grid flex-1 items-center gap-8 pb-8 pt-4 sm:pb-12 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,29rem)] lg:gap-10 lg:pb-10 xl:gap-14">
        <aside className="hidden self-center lg:block">
          <div className="glass-panel relative overflow-hidden p-8 xl:p-10">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-primary/10 to-transparent" aria-hidden="true" />
            <span className="brand-mark relative mb-6 size-12"><CalendarDays className="size-5" aria-hidden="true" /></span>
            <h2 className="relative max-w-sm text-3xl leading-tight xl:text-4xl">A clearer school week</h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Build weekly timetables and keep classes, teachers, and periods together.
            </p>
            <ul className="mt-7 divide-y border-t text-sm">
              <li className="flex items-center gap-3 py-3"><Layers className="size-4 text-primary" aria-hidden="true" /> Organize schedules by class and section</li>
              <li className="flex items-center gap-3 pt-3"><UsersRound className="size-4 text-primary" aria-hidden="true" /> Spot teacher conflicts as you assign periods</li>
            </ul>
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
