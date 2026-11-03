"use client"

import { memo, useMemo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { 
  Calendar, 
  MoreVertical, 
  Edit2, 
  Trash2,
  Clock,
  ArrowRight
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Timetable } from "@/types"
import { format } from "date-fns"

interface TimetableCardProps {
  timetable: Timetable
  onRename: () => void
  onDelete: () => void
}

export const TimetableCard = memo(({ timetable, onRename, onDelete }: TimetableCardProps) => {
  const router = useRouter()
  const href = `/timetable/${timetable.id}`
  const prefetch = () => router.prefetch(href)

  const formattedUpdatedAt = useMemo(() => {
    try {
      return format(new Date(timetable.updated_at), "MMM d, yyyy")
    } catch {
      return "Recently"
    }
  }, [timetable.updated_at])

  const formattedCreatedAt = useMemo(() => {
    try {
      return format(new Date(timetable.created_at), "MMM d, yyyy")
    } catch {
      return "Recently"
    }
  }, [timetable.created_at])

  return (
    <div className="glass-panel group overflow-hidden transition-colors hover:border-primary/40">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="brand-mark size-11">
              <Calendar className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-bold text-foreground truncate group-hover:text-primary transition-colors">
                {timetable.name}
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                Updated {formattedUpdatedAt}
              </p>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Actions for ${timetable.name}`}
                className="size-9 shrink-0"
              >
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onRename}>
                <Edit2 className="w-4 h-4 mr-2" />
                Rename
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onDelete} className="text-destructive">
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-border">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="w-4 h-4" />
            <span>Created {formattedCreatedAt}</span>
          </div>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="gap-2 text-primary hover:text-primary hover:bg-primary/10 transition-colors font-medium"
          >
            <Link href={href} prefetch={false} onMouseEnter={prefetch} onFocus={prefetch}>Open timetable <ArrowRight className="w-4 h-4" /></Link>
          </Button>
        </div>
      </div>
    </div>
  )
})

TimetableCard.displayName = "TimetableCard"
