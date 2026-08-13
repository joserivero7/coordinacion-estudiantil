export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('es-VE', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatDateShort(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('es-VE', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
  });
}

export function formatTime(time: string): string {
  if (!time) return '';
  const [h, m] = time.split(':');
  return `${h}:${m}`;
}

export function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

export function currentMonth(): number {
  return new Date().getMonth();
}

export function currentYear(): number {
  return new Date().getFullYear();
}

export function monthName(monthIndex: number): string {
  const months = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
  ];
  return months[monthIndex] ?? '';
}

export function getMonthFromDate(dateStr: string): number {
  return new Date(dateStr).getMonth();
}

export function gradeColor(grade: number): string {
  if (grade >= 18) return 'text-success-600 bg-success-50 border-success-200';
  if (grade >= 14) return 'text-primary-600 bg-primary-50 border-primary-200';
  if (grade >= 10) return 'text-warning-600 bg-warning-50 border-warning-200';
  return 'text-error-600 bg-error-50 border-error-200';
}

export function gradeLabel(grade: number): string {
  if (grade >= 18) return 'Excelente';
  if (grade >= 14) return 'Aprobado';
  if (grade >= 10) return 'Condicional';
  return 'Reprobado';
}

export function fullName(s: { first_name: string; last_name: string }): string {
  return `${s.first_name} ${s.last_name}`;
}

export function yearLabel(year: number): string {
  const labels: Record<number, string> = {
    1: '1.er Año',
    2: '2.do Año',
    3: '3.er Año',
    4: '4.to Año',
    5: '5.to Año',
  };
  return labels[year] ?? `${year}.o Año`;
}

export function initials(first: string, last: string): string {
  return `${first?.[0] ?? ''}${last?.[0] ?? ''}`.toUpperCase();
}

export async function blobToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
