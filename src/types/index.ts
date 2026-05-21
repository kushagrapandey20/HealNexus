export type UserRole = 'patient' | 'doctor';

export interface Profile {
  id: string;
  role: UserRole;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  bio: string;
  specialization: string;
  avatar_url: string;
  created_at: string;
  updated_at: string;
}

export type RecordType =
  | 'general'
  | 'lab_result'
  | 'prescription'
  | 'imaging'
  | 'vaccination'
  | 'surgery'
  | 'consultation';

export interface MedicalRecord {
  id: string;
  patient_id: string;
  title: string;
  description: string;
  file_url: string;
  file_name: string;
  file_size: number;
  record_type: RecordType;
  created_at: string;
}

export type FollowStatus = 'pending' | 'accepted' | 'rejected';

export interface FollowRequest {
  id: string;
  patient_id: string;
  doctor_id: string;
  status: FollowStatus;
  created_at: string;
  updated_at: string;
  patient?: Profile;
  doctor?: Profile;
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  read: boolean;
  created_at: string;
  sender?: Profile;
  receiver?: Profile;
}

export type Page =
  | 'dashboard'
  | 'profile'
  | 'records'
  | 'follow'
  | 'requests'
  | 'messages';
