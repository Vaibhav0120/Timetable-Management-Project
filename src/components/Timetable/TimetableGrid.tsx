"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import type { TimeTableEntry, Day, TimeSlot, Teacher, Subject } from "@/types"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { TimetableCell } from "./TimetableCell"

interface TimetableGridProps {
  timeTable: TimeTableEntry[]
  days: Day[]
  timeSlots: TimeSlot[]
  teachers: Teacher[]
  subjects: Subject[]
  classId: string
  sectionId: string
  timetableId: string
  lunchSlotIds: string[]
  onCellClick: (entry: TimeTableEntry) => void
}

export function TimetableGrid({
  timeTable, days, timeSlots, teachers, subjects,
  classId, sectionId, timetableId, lunchSlotIds, onCellClick,
}: TimetableGridProps) {
  const [preferredDay, setPreferredDay] = useState<number | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [slotsPerPage, setSlotsPerPage] = useState(4)
  const [periodPage, setPeriodPage] = useState(0)
  const selectedDay = days.find((day) => day.id === preferredDay) ?? days[0]
  const entries = useMemo(() => new Map(
    timeTable.map((entry) => [`${entry.day_id}-${entry.time_slot_id}`, entry]),
  ), [timeTable])

  const hasSchedule = Boolean(selectedDay && timeSlots.length)
  useEffect(() => {
    const element = panel.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      const rows = Math.max(1, Math.floor((entry.contentRect.height - 100) / 48))
      setSlotsPerPage(rows)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [hasSchedule])

  const pageCount = Math.ceil(timeSlots.length / slotsPerPage)
  const currentPage = Math.min(periodPage, Math.max(0, pageCount - 1))
  const visibleSlots = timeSlots.slice(currentPage * slotsPerPage, (currentPage + 1) * slotsPerPage)

  function cell(day: Day, slot: TimeSlot) {
    const entry = entries.get(`${day.id}-${slot.id}`) ?? {
      id: `${day.id}-${slot.id}`,
      user_id: "",
      timetable_id: timetableId,
      class_id: classId,
      section_id: sectionId,
      day_id: day.id,
      time_slot_id: slot.id,
      teacher_id: null,
      subject_id: null,
    }

    return (
      <TimetableCell
        entry={entry}
        teachers={teachers}
        subjects={subjects}
        label={`${day.name}, ${slot.start_time}–${slot.end_time}`}
        isLunch={lunchSlotIds.includes(slot.id)}
        onClick={() => onCellClick(entry)}
      />
    )
  }

  if (!selectedDay || timeSlots.length === 0) {
    return (
      <p className="glass-panel p-5 text-sm text-muted-foreground">
        {!selectedDay ? "Enable a teaching day in timetable settings." : "Add a time slot to start scheduling classes."}
      </p>
    )
  }

  const showWeek = timeSlots.length <= 7

  return (
    <div ref={panel} className="schedule-panel min-h-0 flex-1">
      {showWeek && (
        <table className="schedule-week hidden h-full w-full table-fixed border-collapse text-sm" aria-label="Weekly class timetable">
          <thead className="bg-muted text-muted-foreground">
            <tr>
              <th scope="col" className="w-24 px-3 py-2 xl:w-28 text-left font-medium">Day</th>
              {timeSlots.map((slot) => (
                <th key={slot.id} scope="col" className="px-3 py-2.5 text-left text-xs font-medium">
                  <span className="block">{slot.start_time}</span>
                  <span className="block">– {slot.end_time}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day.id} className="border-t">
                <th scope="row" className="bg-card px-3 text-left text-sm font-medium">{day.name}</th>
                {timeSlots.map((slot) => (
                  <td key={slot.id} className="border-l p-0 align-middle">{cell(day, slot)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <section className={showWeek ? "schedule-day flex h-full flex-col" : "flex h-full flex-col"} aria-label="Daily class timetable">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/60 px-3 py-1.5 sm:px-4">
          <label htmlFor="schedule-day" className="text-sm font-medium">Schedule day</label>
          <select id="schedule-day" value={selectedDay.id} onChange={(event) => { setPreferredDay(Number(event.target.value)); setPeriodPage(0) }}
            className="min-h-9 max-w-full rounded-md border border-input bg-card px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm">
            {days.map((day) => <option value={day.id} key={day.id}>{day.name}</option>)}
          </select>
        </div>
        <ul className="flex min-h-0 flex-1 flex-col divide-y">
          {visibleSlots.map((slot) => (
            <li key={slot.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] min-h-0 flex-1 items-center gap-2 px-3 sm:px-4">
              <span className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {slot.start_time}<br />– {slot.end_time}
              </span>
              <div className="h-full min-h-0 min-w-0">{cell(selectedDay, slot)}</div>
            </li>
          ))}
        </ul>
        {pageCount > 1 && (
          <nav aria-label="Schedule periods" className="flex shrink-0 items-center justify-between gap-2 border-t px-3 py-1">
            <Button type="button" variant="ghost" size="icon" aria-label="Previous periods" disabled={currentPage === 0} onClick={() => setPeriodPage(currentPage - 1)}><ChevronLeft /></Button>
            <span className="text-xs text-muted-foreground">Periods {currentPage * slotsPerPage + 1}–{currentPage * slotsPerPage + visibleSlots.length} of {timeSlots.length}</span>
            <Button type="button" variant="ghost" size="icon" aria-label="Next periods" disabled={currentPage + 1 >= pageCount} onClick={() => setPeriodPage(currentPage + 1)}><ChevronRight /></Button>
          </nav>
        )}
      </section>
    </div>
  )
}
