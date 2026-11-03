"use client"

import { useState, type FormEvent } from "react"
import { Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { TimeSlot } from "@/types"

interface TimeSlotManagerProps {
  timeSlots: TimeSlot[]
  addTimeSlot: (start: string, end: string) => Promise<void>
  deleteTimeSlot: (id: string) => Promise<void>
  onEditTimeSlot: (timeSlot: TimeSlot) => void
}

export function TimeSlotManager({ timeSlots, addTimeSlot, deleteTimeSlot, onEditTimeSlot }: TimeSlotManagerProps) {
  const [start, setStart] = useState("")
  const [end, setEnd] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      await addTimeSlot(start, end)
      setStart("")
      setEnd("")
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not add the time slot.")
    } finally {
      setPending(false)
    }
  }

  async function remove(id: string) {
    setError(null)
    try {
      await deleteTimeSlot(id)
    } catch {
      setError("Could not delete the time slot. Try again.")
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={add} className="grid grid-cols-2 items-end gap-2 sm:flex sm:flex-wrap">
        <div className="grid min-w-0 gap-2">
          <Label htmlFor="newStartTime">Start time</Label>
          <Input id="newStartTime" type="time" required disabled={pending}
            className="min-w-0" value={start} onChange={(event) => setStart(event.target.value)} />
        </div>
        <div className="grid min-w-0 gap-2">
          <Label htmlFor="newEndTime">End time</Label>
          <Input id="newEndTime" type="time" required disabled={pending}
            className="min-w-0" value={end} onChange={(event) => setEnd(event.target.value)} />
        </div>
        <Button type="submit" disabled={pending} className="col-span-2">{pending ? "Adding…" : "Add time slot"}</Button>
      </form>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <ul className="divide-y rounded-xl border bg-card px-3">
        {timeSlots.map((slot) => (
          <li key={slot.id} className="flex min-w-0 items-center justify-between gap-2 py-2">
            <span className="min-w-0 break-words text-sm">{slot.start_time} – {slot.end_time}</span>
            <div className="flex shrink-0 gap-1">
              <Button type="button" variant="ghost" size="icon" aria-label={`Edit ${slot.start_time} time slot`} onClick={() => onEditTimeSlot(slot)}>
                <Pencil aria-hidden="true" />
              </Button>
              <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${slot.start_time} time slot`} onClick={() => void remove(slot.id)}>
                <Trash2 className="text-destructive" aria-hidden="true" />
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
