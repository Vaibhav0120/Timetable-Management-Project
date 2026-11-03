import { Coffee, Plus } from "lucide-react"
import type { TimeTableEntry, Teacher, Subject } from "@/types"

interface TimetableCellProps {
  entry: TimeTableEntry
  teachers: Teacher[]
  subjects: Subject[]
  label: string
  isLunch: boolean
  onClick: () => void
}

export function TimetableCell({ entry, teachers, subjects, label, isLunch, onClick }: TimetableCellProps) {
  const teacher = teachers.find(({ id }) => id === entry.teacher_id)
  const subject = subjects.find(({ id }) => id === entry.subject_id)

  if (isLunch) {
    return (
      <div className="flex min-h-14 items-center gap-2 rounded-md bg-[hsl(var(--warning)/0.08)] px-2.5 text-xs text-[hsl(var(--warning))]">
        <Coffee className="size-4 shrink-0" aria-hidden="true" /> Lunch
      </div>
    )
  }

  return (
    <button
      type="button"
      aria-label={teacher ? `Edit ${label}, ${teacher.name}` : `Assign teacher, ${label}`}
      className="flex min-h-14 w-full min-w-0 flex-col items-start justify-center gap-0.5 break-words rounded-md px-2.5 py-2 text-left hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      onClick={onClick}
    >
      {teacher ? (
        <>
          <span className="max-w-full text-sm font-medium">{subject?.name ?? "Class"}</span>
          <span className="max-w-full text-xs text-muted-foreground">{teacher.name}</span>
        </>
      ) : (
        <span className="inline-flex max-w-full items-center gap-1.5 text-xs text-muted-foreground">
          <Plus className="size-3.5 shrink-0" aria-hidden="true" /> Assign
        </span>
      )}
    </button>
  )
}
