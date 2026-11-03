-- Run once on a fresh Supabase project, then apply the migrations.
begin;

-- CLASSES TABLE
CREATE TABLE public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL
);

-- SUBJECTS TABLE
CREATE TABLE public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL
);

-- TEACHERS TABLE
CREATE TABLE public.teachers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE
);

-- SECTIONS TABLE
CREATE TABLE public.sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  name text NOT NULL
);

-- TIMESLOTS TABLE
CREATE TABLE public.timeslots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  start_time text NOT NULL,
  end_time text NOT NULL,
  is_lunch boolean DEFAULT false
);

-- TIMETABLES TABLE
CREATE TABLE public.timetables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'Untitled Timetable',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- TIMETABLE ENTRIES TABLE
CREATE TABLE public.timetableentries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  timetable_id uuid NOT NULL REFERENCES public.timetables(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  section_id uuid NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
  teacher_id uuid REFERENCES public.teachers(id) ON DELETE SET NULL,
  subject_id uuid REFERENCES public.subjects(id) ON DELETE SET NULL,
  time_slot_id uuid NOT NULL REFERENCES public.timeslots(id) ON DELETE CASCADE,
  day_id integer NOT NULL,
  CONSTRAINT timetableentries_unique UNIQUE (user_id, timetable_id, class_id, section_id, day_id, time_slot_id)
);

-- TIMETABLE SETTINGS TABLE
CREATE TABLE public.timetable_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timetable_id uuid UNIQUE NOT NULL REFERENCES public.timetables(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  enabled_days integer[] NOT NULL DEFAULT ARRAY[1,2,3,4,5],
  max_lunch_slots integer NOT NULL DEFAULT 1,
  lunch_slot_ids text[] NOT NULL DEFAULT ARRAY[]::text[],
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT timetable_settings_timetable_user_unique UNIQUE (timetable_id, user_id)
);

-- =====================================================
-- STEP 7: CREATE INDEXES
-- =====================================================
CREATE INDEX idx_classes_user_id ON public.classes(user_id);
CREATE INDEX idx_subjects_user_id ON public.subjects(user_id);
CREATE INDEX idx_teachers_user_id ON public.teachers(user_id);
CREATE INDEX idx_teachers_subject_id ON public.teachers(subject_id);
CREATE INDEX idx_sections_user_id ON public.sections(user_id);
CREATE INDEX idx_sections_class_id ON public.sections(class_id);
CREATE INDEX idx_timeslots_user_id ON public.timeslots(user_id);
CREATE INDEX idx_timetables_user_id ON public.timetables(user_id);
CREATE INDEX idx_timetables_updated_at ON public.timetables(updated_at DESC);
CREATE INDEX idx_timetableentries_user_id ON public.timetableentries(user_id);
CREATE INDEX idx_timetableentries_timetable_id ON public.timetableentries(timetable_id);
CREATE INDEX idx_timetableentries_user_timetable ON public.timetableentries(user_id, timetable_id);
CREATE INDEX idx_timetable_settings_timetable_id ON public.timetable_settings(timetable_id);
CREATE INDEX idx_timetable_settings_user_id ON public.timetable_settings(user_id);

-- =====================================================
-- STEP 8: CREATE TRIGGER FUNCTION
-- =====================================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- STEP 9: CREATE TRIGGERS
-- =====================================================
CREATE TRIGGER update_timetables_updated_at
  BEFORE UPDATE ON public.timetables
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_timetable_settings_updated_at
  BEFORE UPDATE ON public.timetable_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();


-- =====================================================
-- STEP 10: ENABLE ROW LEVEL SECURITY
-- =====================================================
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timeslots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetableentries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable_settings ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- STEP 11: CREATE RLS POLICIES
-- =====================================================

-- CLASSES POLICIES
CREATE POLICY "Users can access their own classes"
  ON public.classes
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- SECTIONS POLICIES
CREATE POLICY "Users can access their own sections"
  ON public.sections
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- SUBJECTS POLICIES
CREATE POLICY "Users can access their own subjects"
  ON public.subjects
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- TEACHERS POLICIES
CREATE POLICY "Users can access their own teachers"
  ON public.teachers
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- TIMESLOTS POLICIES
CREATE POLICY "Users can access their own timeslots"
  ON public.timeslots
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- TIMETABLES POLICIES
CREATE POLICY "Users can access their own timetables"
  ON public.timetables
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- TIMETABLE ENTRIES POLICIES
CREATE POLICY "Users can access their own timetable entries"
  ON public.timetableentries
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- TIMETABLE SETTINGS POLICIES
CREATE POLICY "Users can access their own timetable settings"
  ON public.timetable_settings
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

commit;
