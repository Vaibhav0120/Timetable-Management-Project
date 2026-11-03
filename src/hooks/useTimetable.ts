"use client"

import { useState, useCallback, useRef } from "react"
import { createClient } from "@/lib/supabase/client"
import { useAuth } from "./useAuth"
import type { TimeTableEntry } from "../types"

export const useTimetable = (timetableId: string) => {
  const [timeTable, setTimeTable] = useState<TimeTableEntry[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { user } = useAuth()
  const readId = useRef(0)
  const cache = useRef(new Map<string, TimeTableEntry[]>())
  
  const [supabase] = useState(createClient)

  const fetchTimetable = useCallback(
    async (classId: string, sectionId: string) => {
      if (!user) {
        setError("User not authenticated")
        setIsLoading(false)
        return
      }
      
      const currentRead = ++readId.current
      const key = `${user.id}/${classId}/${sectionId}`
      const cached = cache.current.get(key)
      setTimeTable(cached ?? [])
      setIsLoading(!cached)
      setError(null)

      try {
        const { data, error } = await supabase
          .from("timetableentries")
          .select("*")
          .eq("user_id", user.id)
          .eq("timetable_id", timetableId)
          .eq("class_id", classId)
          .eq("section_id", sectionId)

        if (error) {
          throw error
        }

        if (readId.current === currentRead) {
          cache.current.set(key, data ?? [])
          setTimeTable(data ?? [])
        }
      } catch (err: any) {
        console.error("Error fetching timetable:", err)
        if (readId.current === currentRead) setError(err.message || "Failed to fetch timetable")
      } finally {
        if (readId.current === currentRead) setIsLoading(false)
      }
    },
    [supabase, timetableId, user],
  )

  const updateTeacherInTimeTable = useCallback(
    async (
      teacherId: string | null,
      subjectId: string | null,
      classId: string,
      sectionId: string,
      timeSlotId: string,
      dayId: number,
      moveFrom?: { classId: string; sectionId: string },
    ) => {
      if (!user) throw new Error("Sign in to edit the timetable")

      // Discard any older refresh before saving to avoid displaying stale assignments.
      const currentRead = ++readId.current
      setError(null)

      try {
        const assignment = {
          user_id: user.id,
          timetable_id: timetableId,
          class_id: classId,
          section_id: sectionId,
          day_id: dayId,
          time_slot_id: timeSlotId,
          teacher_id: teacherId,
          subject_id: subjectId,
        }
        const changes = moveFrom
          ? [assignment, {
              ...assignment,
              class_id: moveFrom.classId,
              section_id: moveFrom.sectionId,
              teacher_id: null,
              subject_id: null,
            }]
          : [assignment]

        // A move clears and assigns in one database statement.
        const { data, error } = await supabase.from("timetableentries").upsert(changes, {
          onConflict: "user_id,timetable_id,class_id,section_id,day_id,time_slot_id",
        }).select()
        if (error) throw error

        cache.current.clear()
        if (readId.current === currentRead) {
          const updated = data.find((entry) => entry.class_id === classId && entry.section_id === sectionId)
          if (updated) {
            setTimeTable((previous) => [...previous.filter((entry) => entry.id !== updated.id), updated])
          }
        }
      } catch (err: any) {
        console.error("Error updating teacher in timetable:", err)
        setError(err.message || "Failed to update teacher in timetable")
        throw err
      }
    },
    [supabase, timetableId, user],
  )

  const clearTimeTable = useCallback(() => {
    readId.current++
    setIsLoading(false)
    setTimeTable([])
  }, [])

   // Check if teacher is already assigned at the same time slot in any other class/section
   const checkTeacherConflict = useCallback(
     async (teacherId: string, classId: string, sectionId: string, timeSlotId: string, dayId: number) => {
       if (!user) {
         setError("User not authenticated")
         return null
       }
 
       try {
         // Query all timetable entries for this teacher on the same day and time slot
         const { data, error } = await supabase
           .from("timetableentries")
           .select("class_id, section_id")
           .eq("timetable_id", timetableId)
           .eq("user_id", user.id)
           .eq("teacher_id", teacherId)
           .eq("time_slot_id", timeSlotId)
           .eq("day_id", dayId)
 
         if (error) {
           throw error
         }
 
         // Filter out the entry that matches exactly the class/section we're trying to assign to
         const conflictingEntries = data.filter(
           entry => !(entry.class_id === classId && entry.section_id === sectionId)
         )
 
         // If there's any remaining entry, return conflict info with the conflicting class and section
         if (conflictingEntries && conflictingEntries.length > 0) {
           return {
             has_conflict: true,
             conflict_class_id: conflictingEntries[0].class_id,
             conflict_section_id: conflictingEntries[0].section_id,
           }
         }
 
         return { has_conflict: false, conflict_class_id: "", conflict_section_id: "" }
       } catch (err: any) {
         console.error("Error checking teacher conflict:", err)
         setError(err.message || "Failed to check teacher conflict")
         throw err
       }
     },
     [supabase, timetableId, user],
   )

  return {
    timeTable,
    isLoading,
    error,
    fetchTimetable,
    updateTeacherInTimeTable,
    clearTimeTable,
    checkTeacherConflict,
  }
}

