/*
# School Management System — Initial Schema

## Overview
Creates the complete database schema for a secondary-school coordination
and academic control system. This is a single-tenant internal tool (no
sign-in screen), so all policies allow the anon + authenticated roles.

## New Tables
1. `students` — Student personal records, health info, representatives, authorized pickup person. Supports logical deactivation (active flag).
2. `subjects` — The 11 mandatory formation areas (seeded).
3. `grades` — Grades per student / subject / lapso (1–3), numeric 0–20.
4. `permits` — Daily permits (medical, bathroom, leave) with date + time.
5. `attendance` — Attendance + medical repose records per date.
6. `indiscipline_acts` — Indiscipline incident records (for printable acta).
7. `appointments` — Parent/representative appointment records with attendees, description, agreements.

## Security
- RLS enabled on every table.
- All policies scoped to `anon, authenticated` (no-auth single-tenant app).
- Full CRUD (4 separate policies per table).

## Notes
- `students.active` defaults true; set false for logical deactivation (desincorporación).
- `grades` has a unique constraint on (student_id, subject_id, lapso).
- Subjects seeded with the 11 mandatory areas and a display order.
*/

-- ============ STUDENTS ============
CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  photo_url text,
  first_name text NOT NULL,
  last_name text NOT NULL,
  cedula text UNIQUE NOT NULL,
  school_year int NOT NULL CHECK (school_year BETWEEN 1 AND 5),
  section text NOT NULL DEFAULT 'A',
  active boolean NOT NULL DEFAULT true,

  -- Health
  health_allergies text,
  health_physical_problems text,
  health_limitations text,
  health_visual_problems text,
  health_conditions text,

  -- Primary representative
  rep1_name text,
  rep1_cedula text,
  rep1_address text,
  rep1_phone text,
  rep1_email text,

  -- Secondary representative
  rep2_name text,
  rep2_cedula text,
  rep2_address text,
  rep2_phone text,
  rep2_email text,

  -- Authorized pickup person
  authorized_name text,
  authorized_cedula text,
  authorized_phone text,
  authorized_relation text,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_students_name ON students (last_name, first_name);
CREATE INDEX IF NOT EXISTS idx_students_cedula ON students (cedula);
CREATE INDEX IF NOT EXISTS idx_students_year_section ON students (school_year, section);
CREATE INDEX IF NOT EXISTS idx_students_active ON students (active);

ALTER TABLE students ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_students" ON students;
CREATE POLICY "anon_select_students" ON students FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_students" ON students;
CREATE POLICY "anon_insert_students" ON students FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_students" ON students;
CREATE POLICY "anon_update_students" ON students FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_students" ON students;
CREATE POLICY "anon_delete_students" ON students FOR DELETE TO anon, authenticated USING (true);

-- ============ SUBJECTS ============
CREATE TABLE IF NOT EXISTS subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE NOT NULL,
  display_order int NOT NULL DEFAULT 0
);

ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_subjects" ON subjects;
CREATE POLICY "anon_select_subjects" ON subjects FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_subjects" ON subjects;
CREATE POLICY "anon_insert_subjects" ON subjects FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_subjects" ON subjects;
CREATE POLICY "anon_update_subjects" ON subjects FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_subjects" ON subjects;
CREATE POLICY "anon_delete_subjects" ON subjects FOR DELETE TO anon, authenticated USING (true);

-- Seed the 11 mandatory areas
INSERT INTO subjects (name, code, display_order) VALUES
  ('Matemáticas', 'MAT', 1),
  ('Física', 'FIS', 2),
  ('Biología', 'BIO', 3),
  ('Química', 'QUI', 4),
  ('GHC (Geografía, Historia y Ciudadanía)', 'GHC', 5),
  ('Orientación y Convivencia', 'OYC', 6),
  ('GCRP', 'GCRP', 7),
  ('FSN', 'FSN', 8),
  ('Educación Física', 'EDF', 9),
  ('Castellano', 'CAS', 10),
  ('Inglés', 'ING', 11)
ON CONFLICT (code) DO NOTHING;

-- ============ GRADES ============
CREATE TABLE IF NOT EXISTS grades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  lapso int NOT NULL CHECK (lapso BETWEEN 1 AND 3),
  grade numeric(4,2) NOT NULL CHECK (grade BETWEEN 0 AND 20),
  teacher_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, subject_id, lapso)
);

CREATE INDEX IF NOT EXISTS idx_grades_student ON grades (student_id);
CREATE INDEX IF NOT EXISTS idx_grades_section_lookup ON grades (subject_id, lapso);

ALTER TABLE grades ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_grades" ON grades;
CREATE POLICY "anon_select_grades" ON grades FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_grades" ON grades;
CREATE POLICY "anon_insert_grades" ON grades FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_grades" ON grades;
CREATE POLICY "anon_update_grades" ON grades FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_grades" ON grades;
CREATE POLICY "anon_delete_grades" ON grades FOR DELETE TO anon, authenticated USING (true);

-- ============ PERMITS ============
CREATE TABLE IF NOT EXISTS permits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('medical','bathroom','leave')),
  permit_date date NOT NULL DEFAULT CURRENT_DATE,
  permit_time time NOT NULL DEFAULT CURRENT_TIME,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_permits_student ON permits (student_id);
CREATE INDEX IF NOT EXISTS idx_permits_date ON permits (permit_date);

ALTER TABLE permits ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_permits" ON permits;
CREATE POLICY "anon_select_permits" ON permits FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_permits" ON permits;
CREATE POLICY "anon_insert_permits" ON permits FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_permits" ON permits;
CREATE POLICY "anon_update_permits" ON permits FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_permits" ON permits;
CREATE POLICY "anon_delete_permits" ON permits FOR DELETE TO anon, authenticated USING (true);

-- ============ ATTENDANCE ============
CREATE TABLE IF NOT EXISTS attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  record_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL CHECK (status IN ('present','absent','late','repose')),
  repose_medical boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, record_date)
);

CREATE INDEX IF NOT EXISTS idx_attendance_student ON attendance (student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance (record_date);

ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_attendance" ON attendance;
CREATE POLICY "anon_select_attendance" ON attendance FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_attendance" ON attendance;
CREATE POLICY "anon_insert_attendance" ON attendance FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_attendance" ON attendance;
CREATE POLICY "anon_update_attendance" ON attendance FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_attendance" ON attendance;
CREATE POLICY "anon_delete_attendance" ON attendance FOR DELETE TO anon, authenticated USING (true);

-- ============ INDISCIPLINE ACTS ============
CREATE TABLE IF NOT EXISTS indiscipline_acts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  act_date date NOT NULL DEFAULT CURRENT_DATE,
  description text NOT NULL,
  teacher_name text NOT NULL,
  section text,
  school_year int,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_indiscipline_student ON indiscipline_acts (student_id);
CREATE INDEX IF NOT EXISTS idx_indiscipline_date ON indiscipline_acts (act_date);

ALTER TABLE indiscipline_acts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_indiscipline" ON indiscipline_acts;
CREATE POLICY "anon_select_indiscipline" ON indiscipline_acts FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_indiscipline" ON indiscipline_acts;
CREATE POLICY "anon_insert_indiscipline" ON indiscipline_acts FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_indiscipline" ON indiscipline_acts;
CREATE POLICY "anon_update_indiscipline" ON indiscipline_acts FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_indiscipline" ON indiscipline_acts;
CREATE POLICY "anon_delete_indiscipline" ON indiscipline_acts FOR DELETE TO anon, authenticated USING (true);

-- ============ APPOINTMENTS ============
CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  representative_name text NOT NULL,
  teacher_name text NOT NULL,
  appointment_date date NOT NULL DEFAULT CURRENT_DATE,
  appointment_time time,
  attendees text,
  description text,
  agreements text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_appointments_student ON appointments (student_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments (appointment_date);

ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_appointments" ON appointments;
CREATE POLICY "anon_select_appointments" ON appointments FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_appointments" ON appointments;
CREATE POLICY "anon_insert_appointments" ON appointments FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_appointments" ON appointments;
CREATE POLICY "anon_update_appointments" ON appointments FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_appointments" ON appointments;
CREATE POLICY "anon_delete_appointments" ON appointments FOR DELETE TO anon, authenticated USING (true);

-- ============ updated_at trigger ============
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_students_updated_at ON students;
CREATE TRIGGER trg_students_updated_at BEFORE UPDATE ON students
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_grades_updated_at ON grades;
CREATE TRIGGER trg_grades_updated_at BEFORE UPDATE ON grades
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
