import { redirect } from "next/navigation"
import { TimetableManagement } from "@/components/TimetableManagement"
import { createClient } from "@/lib/supabase/server"

export default async function TimetablePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: timetable } = await supabase
    .from("timetables")
    .select("id, name, user_id")
    .eq("id", id)
    .maybeSingle()

  // Supabase RLS restricts this lookup to the signed-in owner.
  if (!timetable) redirect("/")

  return <TimetableManagement key={timetable.id} timetableId={timetable.id} name={timetable.name} userId={timetable.user_id} />
}
