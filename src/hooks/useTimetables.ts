"use client"

import { useState, useCallback, useEffect, useMemo } from "react"
import { timeToMinutes } from "@/lib/utils"
import { createClient } from "@/lib/supabase/client"
import { useAuth } from "./useAuth"
import type { Timetable } from "../types"

// Helper function to set up default data for a new timetable
async function setupDefaultTimetableData(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  timetableId: string,
) {
  try {
    // 1. Ensure Class 1 exists, create if not
    let { data: classData } = await supabase
      .from("classes")
      .select("*")
      .eq("user_id", userId)
      .eq("name", "Class 1")
      .maybeSingle()

    if (!classData) {
      const { data: newClass, error: classError } = await supabase
        .from("classes")
        .insert({ name: "Class 1", user_id: userId })
        .select()
        .single()

      if (classError) throw classError
      classData = newClass
    }

    // 2. Ensure Section A exists for Class 1, create if not
    let { data: sectionData } = await supabase
      .from("sections")
      .select("*")
      .eq("user_id", userId)
      .eq("class_id", classData.id)
      .eq("name", "Section A")
      .maybeSingle()

    if (!sectionData) {
      const { data: newSection, error: sectionError } = await supabase
        .from("sections")
        .insert({ name: "Section A", class_id: classData.id, user_id: userId })
        .select()
        .single()

      if (sectionError) throw sectionError
      sectionData = newSection
    }

    // 3. Ensure we have at least 2 subjects, create if needed
    let { data: subjectsData } = await supabase
      .from("subjects")
      .select("*")
      .eq("user_id", userId)
      .limit(2)

    if (!subjectsData || subjectsData.length < 2) {
      const existingSubjectNames = subjectsData?.map((s) => s.name) || []
      const defaultSubjects = [
        { name: "Mathematics", user_id: userId },
        { name: "English", user_id: userId },
      ].filter((s) => !existingSubjectNames.includes(s.name))

      if (defaultSubjects.length > 0) {
        const { data: newSubjects, error: subjectsError } = await supabase
          .from("subjects")
          .insert(defaultSubjects)
          .select()

        if (subjectsError) throw subjectsError
        subjectsData = [...(subjectsData || []), ...(newSubjects || [])]
      }
    }

    // 4. Ensure we have at least 3 teachers, create if needed
    let { data: teachersData } = await supabase
      .from("teachers")
      .select("*")
      .eq("user_id", userId)
      .limit(3)

    if (!teachersData || teachersData.length < 3) {
      const existingTeacherCount = teachersData?.length || 0
      const neededTeachers = 3 - existingTeacherCount
      const subjectIds = subjectsData?.slice(0, 2).map((s) => s.id) || []

      if (subjectIds.length > 0) {
        const newTeachers = Array.from({ length: neededTeachers }, (_, i) => ({
          name: `Teacher ${existingTeacherCount + i + 1}`,
          subject_id: subjectIds[i % subjectIds.length],
          user_id: userId,
        }))

        if (newTeachers.length > 0) {
          const { data: createdTeachers, error: teachersError } = await supabase
            .from("teachers")
            .insert(newTeachers)
            .select()

          if (teachersError) throw teachersError
          teachersData = [...(teachersData || []), ...(createdTeachers || [])]
        }
      }
    }

    // 5. Ensure we have 7 time slots, create if needed
    let { data: timeSlotsData } = await supabase
      .from("timeslots")
      .select("*")
      .eq("user_id", userId)
      .order("start_time")

    const defaultTimeSlots = [
      { start_time: "8:00 AM", end_time: "9:00 AM" },
      { start_time: "9:00 AM", end_time: "10:00 AM" },
      { start_time: "10:00 AM", end_time: "11:00 AM" },
      { start_time: "11:00 AM", end_time: "12:00 PM" },
      { start_time: "12:00 PM", end_time: "1:00 PM" },
      { start_time: "1:00 PM", end_time: "2:00 PM" },
      { start_time: "2:00 PM", end_time: "3:00 PM" },
    ]

    if (!timeSlotsData || timeSlotsData.length < 7) {
      const existingTimeSlots = timeSlotsData || []
      const newTimeSlots = defaultTimeSlots
        .filter(
          (ts) =>
            !existingTimeSlots.some(
              (ets) => ets.start_time === ts.start_time && ets.end_time === ts.end_time,
            ),
        )
        .slice(0, 7 - existingTimeSlots.length)
        .map((ts) => ({ ...ts, user_id: userId }))

      if (newTimeSlots.length > 0) {
        const { data: createdTimeSlots, error: timeSlotsError } = await supabase
          .from("timeslots")
          .insert(newTimeSlots)
          .select()

        if (timeSlotsError) throw timeSlotsError
        timeSlotsData = [...existingTimeSlots, ...(createdTimeSlots || [])]
      }
    }

    // Create default timetable settings in database (Mon-Fri ON, Sat OFF)
    // Use upsert to handle case where settings might already exist
    const { error: settingsError } = await supabase
      .from("timetable_settings")
      .upsert({
        timetable_id: timetableId,
        user_id: userId,
        enabled_days: [1, 2, 3, 4, 5], // Mon-Fri by default
        max_lunch_slots: 1,
        lunch_slot_ids: [],
      }, {
        onConflict: "timetable_id,user_id",
      })

    if (settingsError) {
      console.error("Error creating default timetable settings:", settingsError)
      // Continue anyway - settings can be created later via the hook
    }

    const firstTeacher = teachersData?.[0]
    const firstSlot = timeSlotsData?.slice().sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time))[0]
    if (firstTeacher && firstSlot) {
      const { error } = await supabase.from("timetableentries").upsert({
        user_id: userId,
        timetable_id: timetableId,
        class_id: classData.id,
        section_id: sectionData.id,
        day_id: 1,
        time_slot_id: firstSlot.id,
        teacher_id: firstTeacher.id,
        subject_id: firstTeacher.subject_id,
      }, {
        onConflict: "user_id,timetable_id,class_id,section_id,day_id,time_slot_id",
        ignoreDuplicates: true,
      })
      if (error) throw error
    }
  } catch (error) {
    console.error("Error in setupDefaultTimetableData:", error)
    // Don't throw - allow timetable creation to succeed even if default data setup fails
  }
}

export const useTimetables = () => {
  const [timetables, setTimetables] = useState<Timetable[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const { user } = useAuth()
  
  const [supabase] = useState(createClient)

  const fetchTimetables = useCallback(async () => {
    if (!user) {
      setIsLoading(false)
      return
    }
    
    setIsLoading(true)
    setLoadError(null)

    try {
      const { data, error } = await supabase
        .from("timetables")
        .select("*")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })

      if (error) throw error

      setTimetables(data || [])
    } catch (error) {
      console.error("Error fetching timetables:", error)
      setLoadError("Could not load your timetables. Try again.")
    } finally {
      setIsLoading(false)
    }
  }, [supabase, user])

  const createTimetable = useCallback(
    async (name: string) => {
      if (!user) {
        throw new Error("User not authenticated")
      }

      const { data, error } = await supabase
        .from("timetables")
        .insert([
          {
            user_id: user.id,
            name: name.trim() || "Untitled Timetable",
          },
        ])
        .select()
        .single()

      if (error) {
        console.error("Error creating timetable:", error)
        throw error
      }

      await setupDefaultTimetableData(supabase, user.id, data.id)

      setTimetables((prev) => [data, ...prev])
      return data
    },
    [supabase, user],
  )

  const updateTimetable = useCallback(
    async (id: string, name: string) => {
      if (!user) {
        throw new Error("User not authenticated")
      }

      const { data, error } = await supabase
        .from("timetables")
        .update({
          name: name.trim() || "Untitled Timetable",
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("user_id", user.id)
        .select()
        .single()

      if (error) {
        console.error("Error updating timetable:", error)
        throw error
      }

      setTimetables((prev) => prev.map((t) => (t.id === id ? data : t)))
      return data
    },
    [supabase, user],
  )

  const deleteTimetable = useCallback(
    async (id: string) => {
      if (!user) {
        throw new Error("User not authenticated")
      }

      // The database cascades the delete to this timetable's entries and settings.
      const { error } = await supabase.from("timetables").delete().eq("id", id).eq("user_id", user.id)
      if (error) throw error

      setTimetables((prev) => prev.filter((timetable) => timetable.id !== id))
    },
    [supabase, user],
  )

  useEffect(() => {
    if (user) {
      // Start the remote load when the account or selection changes.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void fetchTimetables()
    }
  }, [user, fetchTimetables])

  return {
    timetables,
    isLoading,
    loadError,
    fetchTimetables,
    createTimetable,
    updateTimetable,
    deleteTimetable,
  }
}
