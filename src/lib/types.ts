export interface Student {
  id: string;
  photo_url: string | null;
  first_name: string;
  last_name: string;
  cedula: string;
  school_year: number;
  section: string;
  active: boolean;
  health_allergies: string | null;
  health_physical_problems: string | null;
  health_limitations: string | null;
  health_visual_problems: string | null;
  health_conditions: string | null;
  rep1_name: string | null;
  rep1_cedula: string | null;
  rep1_address: string | null;
  rep1_phone: string | null;
  rep1_email: string | null;
  rep2_name: string | null;
  rep2_cedula: string | null;
  rep2_address: string | null;
  rep2_phone: string | null;
  rep2_email: string | null;
  authorized_name: string | null;
  authorized_cedula: string | null;
  authorized_phone: string | null;
  authorized_relation: string | null;
  created_at: string;
  updated_at: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  display_order: number;
}

export interface Grade {
  id: string;
  student_id: string;
  subject_id: string;
  lapso: number;
  grade: number;
  teacher_name: string | null;
  created_at: string;
  updated_at: string;
}

export type PermitType = 'medical' | 'bathroom' | 'leave';

export interface Permit {
  id: string;
  student_id: string;
  type: PermitType;
  permit_date: string;
  permit_time: string;
  notes: string | null;
  created_at: string;
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'repose';

export interface Attendance {
  id: string;
  student_id: string;
  record_date: string;
  status: AttendanceStatus;
  repose_medical: boolean;
  notes: string | null;
  created_at: string;
}

export interface IndisciplineAct {
  id: string;
  student_id: string;
  act_date: string;
  description: string;
  teacher_name: string;
  section: string | null;
  school_year: number | null;
  created_at: string;
}

export interface Appointment {
  id: string;
  student_id: string;
  representative_name: string;
  teacher_name: string;
  appointment_date: string;
  appointment_time: string | null;
  attendees: string | null;
  description: string | null;
  agreements: string | null;
  created_at: string;
}

export interface StudentWithRelations extends Student {
  grades?: Grade[];
  permits?: Permit[];
  attendance?: Attendance[];
  indiscipline_acts?: IndisciplineAct[];
  appointments?: Appointment[];
}
