export const SUBJECTS = [
  'Matemáticas',
  'Física',
  'Biología',
  'Química',
  'GHC (Geografía, Historia y Ciudadanía)',
  'Orientación y Convivencia',
  'GCRP',
  'FSN',
  'Educación Física',
  'Castellano',
  'Inglés',
] as const;

export const LAPSES = [1, 2, 3] as const;

export const YEARS = [1, 2, 3, 4, 5] as const;

export const SECTIONS = ['A', 'B', 'C', 'D', 'E'] as const;

export const PERMIT_TYPE_LABELS: Record<string, string> = {
  medical: 'Servicio Médico',
  bathroom: 'Baño',
  leave: 'Retiro con Representante',
};

export const PERMIT_TYPES = [
  { value: 'medical', label: 'Servicio Médico' },
  { value: 'bathroom', label: 'Baño' },
  { value: 'leave', label: 'Retiro con Representante' },
] as const;

export const ATTENDANCE_STATUS_LABELS: Record<string, string> = {
  present: 'Presente',
  absent: 'Ausente',
  late: 'Tarde',
  repose: 'Reposo Médico',
};

export const ATTENDANCE_STATUSES = [
  { value: 'present', label: 'Presente' },
  { value: 'absent', label: 'Ausente' },
  { value: 'late', label: 'Tarde' },
  { value: 'repose', label: 'Reposo Médico' },
] as const;

export const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
