-- Keep authenticated CRUD and verify that related records belong to the same account.
set local lock_timeout = '5s';

revoke all on table public.classes, public.sections, public.subjects, public.teachers, public.timeslots, public.timetables, public.timetableentries, public.timetable_settings from public, anon, authenticated;
grant select, insert, update, delete on table public.classes, public.sections, public.subjects, public.teachers, public.timeslots, public.timetables, public.timetableentries, public.timetable_settings to authenticated;

alter policy "Users can access their own classes" on public.classes
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter policy "Users can access their own sections" on public.sections
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id
    and exists (select 1 from public.classes parent where parent.id = sections.class_id and parent.user_id = sections.user_id));

alter policy "Users can access their own subjects" on public.subjects
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter policy "Users can access their own teachers" on public.teachers
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id
    and exists (select 1 from public.subjects parent where parent.id = teachers.subject_id and parent.user_id = teachers.user_id));

alter policy "Users can access their own timeslots" on public.timeslots
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter policy "Users can access their own timetables" on public.timetables
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter policy "Users can access their own timetable entries" on public.timetableentries
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id
    and exists (select 1 from public.timetables parent where parent.id = timetableentries.timetable_id and parent.user_id = timetableentries.user_id)
    and exists (select 1 from public.sections parent where parent.id = timetableentries.section_id and parent.user_id = timetableentries.user_id and parent.class_id = timetableentries.class_id)
    and exists (select 1 from public.timeslots parent where parent.id = timetableentries.time_slot_id and parent.user_id = timetableentries.user_id)
    and (teacher_id is null or exists (select 1 from public.teachers parent where parent.id = timetableentries.teacher_id and parent.user_id = timetableentries.user_id))
    and (subject_id is null or exists (select 1 from public.subjects parent where parent.id = timetableentries.subject_id and parent.user_id = timetableentries.user_id)));

alter policy "Users can access their own timetable settings" on public.timetable_settings
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id
    and exists (select 1 from public.timetables parent where parent.id = timetable_settings.timetable_id and parent.user_id = timetable_settings.user_id));

alter function public.update_updated_at_column() set search_path = pg_catalog;
revoke execute on function public.update_updated_at_column() from public, anon, authenticated;

-- This older RPC remains available to signed-in clients.
do $$
begin
  if to_regprocedure('public.check_teacher_conflict(uuid,uuid,uuid,uuid,integer)') is not null then
    alter function public.check_teacher_conflict(uuid, uuid, uuid, uuid, integer)
      set search_path = pg_catalog, public;
    revoke execute on function public.check_teacher_conflict(uuid, uuid, uuid, uuid, integer) from public, anon;
    grant execute on function public.check_teacher_conflict(uuid, uuid, uuid, uuid, integer) to authenticated;
  end if;

  if to_regclass('public.health_check') is not null then
    drop policy if exists "Enable all access for anon" on public.health_check;
    drop policy if exists "Allow anonymous read access" on public.health_check;
    revoke all on table public.health_check from public, anon, authenticated;
  end if;
end
$$;

create index if not exists timetableentries_class_id_idx on public.timetableentries (class_id);
create index if not exists timetableentries_section_id_idx on public.timetableentries (section_id);
create index if not exists timetableentries_subject_id_idx on public.timetableentries (subject_id);
create index if not exists timetableentries_teacher_id_idx on public.timetableentries (teacher_id);
create index if not exists timetableentries_time_slot_id_idx on public.timetableentries (time_slot_id);
