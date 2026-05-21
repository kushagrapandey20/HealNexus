/*
  # HealNexus Initial Schema

  ## Overview
  Full-stack health record management system with role-based access control.

  ## Tables Created
  1. profiles - User profiles with patient/doctor roles
  2. medical_records - Patient health records with file attachments
  3. follow_requests - Patient-to-doctor follow requests
  4. messages - Messaging between connected users only

  ## Security
  - RLS enabled on all tables
  - Patients: full CRUD on own records only
  - Doctors: read-only on connected patients' records
  - Messages: restricted to connected users
  - Storage bucket for medical record files
*/

-- ============================================================
-- STEP 1: CREATE ALL TABLES FIRST
-- ============================================================

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'patient' CHECK (role IN ('patient', 'doctor')),
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text DEFAULT '',
  bio text DEFAULT '',
  specialization text DEFAULT '',
  avatar_url text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS medical_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  description text DEFAULT '',
  file_url text DEFAULT '',
  file_name text DEFAULT '',
  file_size bigint DEFAULT 0,
  record_type text NOT NULL DEFAULT 'general' CHECK (record_type IN ('general', 'lab_result', 'prescription', 'imaging', 'vaccination', 'surgery', 'consultation')),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS follow_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(patient_id, doctor_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content text NOT NULL DEFAULT '',
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- ============================================================
-- STEP 2: ENABLE RLS
-- ============================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE follow_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- STEP 3: PROFILES POLICIES
-- ============================================================

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Authenticated users can view doctor profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (role = 'doctor');

CREATE POLICY "Connected users can view patient profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM follow_requests fr
      WHERE fr.status = 'accepted'
      AND fr.doctor_id = auth.uid()
      AND fr.patient_id = id
    )
  );

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- ============================================================
-- STEP 4: MEDICAL RECORDS POLICIES
-- ============================================================

CREATE POLICY "Patients can view own records"
  ON medical_records FOR SELECT
  TO authenticated
  USING (patient_id = auth.uid());

CREATE POLICY "Doctors can view connected patients records"
  ON medical_records FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM follow_requests fr
      WHERE fr.doctor_id = auth.uid()
      AND fr.patient_id = medical_records.patient_id
      AND fr.status = 'accepted'
    )
  );

CREATE POLICY "Patients can insert own records"
  ON medical_records FOR INSERT
  TO authenticated
  WITH CHECK (patient_id = auth.uid());

CREATE POLICY "Patients can delete own records"
  ON medical_records FOR DELETE
  TO authenticated
  USING (patient_id = auth.uid());

-- ============================================================
-- STEP 5: FOLLOW REQUESTS POLICIES
-- ============================================================

CREATE POLICY "Users can view own follow requests"
  ON follow_requests FOR SELECT
  TO authenticated
  USING (patient_id = auth.uid() OR doctor_id = auth.uid());

CREATE POLICY "Patients can create follow requests"
  ON follow_requests FOR INSERT
  TO authenticated
  WITH CHECK (patient_id = auth.uid());

CREATE POLICY "Doctors can update follow request status"
  ON follow_requests FOR UPDATE
  TO authenticated
  USING (doctor_id = auth.uid())
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Patients can delete own follow requests"
  ON follow_requests FOR DELETE
  TO authenticated
  USING (patient_id = auth.uid());

-- ============================================================
-- STEP 6: MESSAGES POLICIES
-- ============================================================

CREATE POLICY "Users can view own messages"
  ON messages FOR SELECT
  TO authenticated
  USING (sender_id = auth.uid() OR receiver_id = auth.uid());

CREATE POLICY "Connected users can send messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM follow_requests fr
      WHERE fr.status = 'accepted'
      AND (
        (fr.patient_id = auth.uid() AND fr.doctor_id = messages.receiver_id)
        OR (fr.doctor_id = auth.uid() AND fr.patient_id = messages.receiver_id)
      )
    )
  );

CREATE POLICY "Receivers can mark messages as read"
  ON messages FOR UPDATE
  TO authenticated
  USING (receiver_id = auth.uid())
  WITH CHECK (receiver_id = auth.uid());

-- ============================================================
-- STEP 7: STORAGE BUCKET
-- ============================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('medical-records', 'medical-records', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Patients can upload own record files"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'medical-records'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Patients can view own record files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'medical-records'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Doctors can view connected patients record files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'medical-records'
    AND EXISTS (
      SELECT 1 FROM follow_requests fr
      WHERE fr.doctor_id = auth.uid()
      AND fr.patient_id::text = (storage.foldername(name))[1]
      AND fr.status = 'accepted'
    )
  );

CREATE POLICY "Patients can delete own record files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'medical-records'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
