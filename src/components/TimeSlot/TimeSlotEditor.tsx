"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { TimeSlot } from "../../types"

interface TimeSlotEditorProps {
  timeSlot: TimeSlot
  onUpdate: (timeSlotId: string, start_time: string, end_time: string, is_lunch?: boolean) => Promise<void>
  onClose: () => void
}

function convert12To24(time12: string) {
  const [timeStr, period] = time12.split(" ")
  const [hours, minutes] = timeStr.split(":")
  let hour = Number.parseInt(hours)

  if (period === "PM" && hour !== 12) {
    hour += 12
  } else if (period === "AM" && hour === 12) {
    hour = 0
  }

  return `${hour.toString().padStart(2, "0")}:${minutes}`
}

export const TimeSlotEditor: React.FC<TimeSlotEditorProps> = ({ timeSlot, onUpdate, onClose }) => {
  const [startTime, setStartTime] = useState(() => convert12To24(timeSlot.start_time))
  const [endTime, setEndTime] = useState(() => convert12To24(timeSlot.end_time))

  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleUpdate = async () => {
    setSaving(true)
    setError(null)
    // Convert from "HH:mm" to "hh:mm AM/PM" for database
    const convert24To12 = (time24: string) => {
      const [hours, minutes] = time24.split(":")
      const hour = Number.parseInt(hours)
      const ampm = hour >= 12 ? "PM" : "AM"
      const hour12 = hour % 12 || 12
      return `${hour12}:${minutes} ${ampm}`
    }

    try {
      await onUpdate(timeSlot.id, convert24To12(startTime), convert24To12(endTime))
      onClose()
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not update this time slot")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit time slot</DialogTitle>
          <DialogDescription>Set the start and end time for this period.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="startTime">Start Time</Label>
              <Input id="startTime" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="endTime">End Time</Label>
              <Input id="endTime" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button disabled={saving || !startTime || !endTime} onClick={handleUpdate}>Save time slot</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

