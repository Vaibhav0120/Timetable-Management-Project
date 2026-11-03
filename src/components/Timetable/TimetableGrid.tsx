"use client"

import { useMemo, useState } from "react"
import type { TimeTableEntry, Day, TimeSlot, Teacher, Subject } from "@/types"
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
  const selectedDay = days.find((day) => day.id === preferredDay) ?? days[0]
  const entries = useMemo(() => new Map(
    timeTable.map((entry) => [`${entry.day_id}-${entry.time_slot_id}`, entry]),
  ), [timeTable])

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
    <div className="schedule-panel">
      {showWeek && (
        <table className="schedule-week hidden w-full table-fixed border-collapse text-sm" aria-label="Weekly class timetable">
          <thead className="bg-muted text-muted-foreground">
            <tr>
              <th scope="col" className="w-28 px-3 py-3 text-left font-medium">Day</th>
              {timeSlots.map((slot) => (
                <th key={slot.id} scope="col" className="px-2 py-3 text-left text-xs font-medium">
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
                  <td key={slot.id} className="border-l p-0">{cell(day, slot)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <section className={showWeek ? "schedule-day" : undefined} aria-label="Daily class timetable">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/60 p-3 sm:p-4">
          <label htmlFor="schedule-day" className="text-sm font-medium">Schedule day</label>
          <select id="schedule-day" value={selectedDay.id} onChange={(event) => setPreferredDay(Number(event.target.value))}
            className="min-h-11 max-w-full rounded-md border border-input bg-card px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm">
            {days.map((day) => <option value={day.id} key={day.id}>{day.name}</option>)}
          </select>
        </div>
        <ul className="divide-y">
          {timeSlots.map((slot) => (
            <li key={slot.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] items-center gap-2 px-3 py-1 sm:px-4">
              <span className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {slot.start_time}<br />– {slot.end_time}
              </span>
              <div className="min-w-0">{cell(selectedDay, slot)}</div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
