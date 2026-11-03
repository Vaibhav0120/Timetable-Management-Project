import type { SupabaseClient } from "@supabase/supabase-js"

export async function addDefaultDataIfNeeded(supabase: SupabaseClient, userId: string) {
  try {
    // Check if user already has subjects (indicates default data was already added)
    const { data: existingSubjects, error: lookupError } = await supabase
      .from("subjects")
      .select("id")
      .eq("user_id", userId)
      .limit(1)

    if (lookupError) throw lookupError

    if (existingSubjects && existingSubjects.length > 0) {
      // Default data already exists
      return
    }

    // Add default subjects
    const { data: subjectsData, error: subjectsError } = await supabase
      .from("subjects")
      .insert([
        { name: "Mathematics", user_id: userId },
        { name: "Physics", user_id: userId },
        { name: "Chemistry", user_id: userId },
        { name: "Biology", user_id: userId },
        { name: "English", user_id: userId },
      ])
      .select()

    if (subjectsError || !subjectsData || subjectsData.length === 0) {
      throw new Error(`Failed to add subjects: ${subjectsError?.message || "Unknown error"}`)
    }

    // Add default teachers
    const { error: teachersError } = await supabase.from("teachers").insert([
      { name: "Teacher 1", subject_id: subjectsData[0].id, user_id: userId },
      { name: "Teacher 2", subject_id: subjectsData[1].id, user_id: userId },
      { name: "Teacher 3", subject_id: subjectsData[2].id, user_id: userId },
      { name: "Teacher 4", subject_id: subjectsData[3].id, user_id: userId },
      { name: "Teacher 5", subject_id: subjectsData[4].id, user_id: userId },
    ])

    if (teachersError) {
      throw new Error(`Failed to add teachers: ${teachersError.message}`)
    }

    // Add default classes
    const { data: classesData, error: classesError } = await supabase
      .from("classes")
      .insert([
        { name: "Class 1", user_id: userId },
        { name: "Class 2", user_id: userId },
      ])
      .select()

    if (classesError || !classesData || classesData.length === 0) {
      throw new Error(`Failed to add classes: ${classesError?.message || "Unknown error"}`)
    }

    // Add default sections
    const { error: sectionsError } = await supabase.from("sections").insert([
      { name: "Section A", class_id: classesData[0].id, user_id: userId },
      { name: "Section B", class_id: classesData[0].id, user_id: userId },
      { name: "Section A", class_id: classesData[1].id, user_id: userId },
      { name: "Section B", class_id: classesData[1].id, user_id: userId },
    ])

    if (sectionsError) {
      throw new Error(`Failed to add sections: ${sectionsError.message}`)
    }

    // Add default time slots
    const { error: timeSlotsError } = await supabase.from("timeslots").insert([
      { start_time: "8:00 AM", end_time: "9:00 AM", user_id: userId },
      { start_time: "9:00 AM", end_time: "10:00 AM", user_id: userId },
      { start_time: "10:00 AM", end_time: "11:00 AM", user_id: userId },
      { start_time: "11:00 AM", end_time: "12:00 PM", user_id: userId },
      { start_time: "12:00 PM", end_time: "1:00 PM", user_id: userId },
      { start_time: "1:00 PM", end_time: "2:00 PM", user_id: userId },
    ])

    if (timeSlotsError) {
      throw new Error(`Failed to add time slots: ${timeSlotsError.message}`)
    }

  } catch (error) {
    console.error("Could not add starter data:", error)
  }
}
