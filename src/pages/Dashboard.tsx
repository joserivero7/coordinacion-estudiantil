import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import type { Student, Permit, IndisciplineAct, Appointment, Attendance } from '@/lib/types';
import { Card, CardHeader, StatCard } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { BarChart } from '@/components/charts/BarChart';
import { DonutChart } from '@/components/charts/DonutChart';
import { YEARS, SECTIONS, PERMIT_TYPE_LABELS } from '@/lib/constants';
import { fullName, yearLabel, formatDate, monthName } from '@/lib/utils';
import type { PageKey } from '@/components/layout/Sidebar';
import {
  Users, GraduationCap, Clock, FileWarning, PhoneCall,
  CalendarCheck, ArrowRight, TrendingUp,
} from 'lucide-react';

interface DashboardProps {
  onNavigate: (page: PageKey) => void;
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [permits, setPermits] = useState<Permit[]>([]);
  const [indiscipline, setIndiscipline] = useState<IndisciplineAct[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      supabase.from('students').select('*'),
      supabase.from('permits').select('*'),
      supabase.from('indiscipline_acts').select('*'),
      supabase.from('appointments').select('*'),
      supabase.from('attendance').select('*').order('record_date', { ascending: false }).limit(100),
    ]).then(([stu, perm, ind, apt, att]) => {
      setStudents(stu.data ?? []);
      setPermits(perm.data ?? []);
      setIndiscipline((ind.data ?? []) as IndisciplineAct[]);
      setAppointments(apt.data ?? []);
      setAttendance(att.data ?? []);
      setLoading(false);
    });
  }, []);

  const activeStudents = students.filter((s) => s.active);
  const currentMonth = new Date().getMonth();

  const permitsThisMonth = permits.filter((p) => new Date(p.permit_date).getMonth() === currentMonth);
  const indisciplineThisMonth = (indiscipline as IndisciplineAct[]).filter((a) => new Date(a.act_date).getMonth() === currentMonth);
  const appointmentsThisMonth = appointments.filter((a) => new Date(a.appointment_date).getMonth() === currentMonth);

  // Students by year
  const studentsByYear = useMemo(() => {
    return YEARS.map((y) => ({
      label: `${y}°`,
      value: students.filter((s) => s.school_year === y && s.active).length,
    }));
  }, [students]);

  // Permits by month
  const permitsByMonth = useMemo(() => {
    const byMonth: Record<number, number> = {};
    permits.forEach((p) => {
      const m = new Date(p.permit_date).getMonth();
      byMonth[m] = (byMonth[m] || 0) + 1;
    });
    return Array.from({ length: 12 }, (_, i) => ({
      label: monthName(i).slice(0, 3),
      value: byMonth[i] || 0,
    }));
  }, [permits]);

  // Permit types distribution
  const permitDonut = useMemo(() => {
    const counts: Record<string, number> = { medical: 0, bathroom: 0, leave: 0 };
    permitsThisMonth.forEach((p) => counts[p.type]++);
    return [
      { label: 'Servicio Médico', value: counts.medical, color: '#ef4444' },
      { label: 'Baño', value: counts.bathroom, color: '#3b82f6' },
      { label: 'Retiro', value: counts.leave, color: '#f59e0b' },
    ];
  }, [permitsThisMonth]);

  // Recent activity
  const recentIndiscipline = [...indiscipline]
    .sort((a, b) => b.act_date.localeCompare(a.act_date))
    .slice(0, 4);
  const recentAppointments = [...appointments]
    .sort((a, b) => b.appointment_date.localeCompare(a.appointment_date))
    .slice(0, 4);

  const studentMap = useMemo(() => {
    const map = new Map<string, Student>();
    students.forEach((s) => map.set(s.id, s));
    return map;
  }, [students]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-3 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Estudiantes Activos"
          value={activeStudents.length}
          icon={<Users className="w-6 h-6" />}
          color="primary"
          trend={`${students.length - activeStudents.length} inactivos`}
        />
        <StatCard
          label="Permisos del Mes"
          value={permitsThisMonth.length}
          icon={<Clock className="w-6 h-6" />}
          color="warning"
          trend={monthName(currentMonth)}
        />
        <StatCard
          label="Indisciplinas del Mes"
          value={indisciplineThisMonth.length}
          icon={<FileWarning className="w-6 h-6" />}
          color="error"
          trend={monthName(currentMonth)}
        />
        <StatCard
          label="Citas del Mes"
          value={appointmentsThisMonth.length}
          icon={<PhoneCall className="w-6 h-6" />}
          color="accent"
          trend={monthName(currentMonth)}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader title="Permisos Mensuales" description="Distribución de permisos durante el año" />
          <div className="p-5">
            <BarChart data={permitsByMonth} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Permisos del Mes" description="Por tipo" />
          <div className="p-5 flex items-center justify-center min-h-[220px]">
            {permitsThisMonth.length === 0 ? (
              <p className="text-sm text-slate-400">Sin permisos este mes</p>
            ) : (
              <DonutChart data={permitDonut} centerValue={permitsThisMonth.length} centerLabel="Total" />
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Students by year */}
        <Card>
          <CardHeader title="Estudiantes por Año" description="Distribución de matrícula" />
          <div className="p-5">
            <BarChart data={studentsByYear} />
          </div>
        </Card>

        {/* Recent indiscipline */}
        <Card>
          <CardHeader
            title="Indisciplinas Recientes"
            action={
              <button
                onClick={() => onNavigate('indiscipline')}
                className="text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1"
              >
                Ver todas <ArrowRight className="w-3 h-3" />
              </button>
            }
          />
          <div className="p-3">
            {recentIndiscipline.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">Sin registros</p>
            ) : (
              <div className="space-y-2">
                {recentIndiscipline.map((act) => {
                  const stu = studentMap.get(act.student_id);
                  return (
                    <div key={act.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50">
                      <div className="p-2 bg-error-50 rounded-lg flex-shrink-0">
                        <FileWarning className="w-4 h-4 text-error-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-700 truncate">{stu ? fullName(stu) : '—'}</p>
                        <p className="text-xs text-slate-400 truncate">{act.description}</p>
                      </div>
                      <span className="text-xs text-slate-400 flex-shrink-0">{formatDate(act.act_date)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>

        {/* Recent appointments */}
        <Card>
          <CardHeader
            title="Citas Recientes"
            action={
              <button
                onClick={() => onNavigate('appointments')}
                className="text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1"
              >
                Ver todas <ArrowRight className="w-3 h-3" />
              </button>
            }
          />
          <div className="p-3">
            {recentAppointments.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">Sin registros</p>
            ) : (
              <div className="space-y-2">
                {recentAppointments.map((apt) => {
                  const stu = studentMap.get(apt.student_id);
                  return (
                    <div key={apt.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50">
                      <div className="p-2 bg-accent-50 rounded-lg flex-shrink-0">
                        <PhoneCall className="w-4 h-4 text-accent-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-700 truncate">{stu ? fullName(stu) : '—'}</p>
                        <p className="text-xs text-slate-400 truncate">Rep: {apt.representative_name}</p>
                      </div>
                      <span className="text-xs text-slate-400 flex-shrink-0">{formatDate(apt.appointment_date)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Quick access */}
      <Card>
        <CardHeader title="Acceso Rápido" description="Módulos del sistema" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 p-5">
          {[
            { key: 'students' as PageKey, label: 'Estudiantes', icon: <Users className="w-5 h-5" />, color: 'primary' },
            { key: 'grades' as PageKey, label: 'Calificaciones', icon: <GraduationCap className="w-5 h-5" />, color: 'success' },
            { key: 'permits' as PageKey, label: 'Permisos', icon: <Clock className="w-5 h-5" />, color: 'warning' },
            { key: 'attendance' as PageKey, label: 'Asistencia', icon: <CalendarCheck className="w-5 h-5" />, color: 'accent' },
            { key: 'indiscipline' as PageKey, label: 'Indisciplina', icon: <FileWarning className="w-5 h-5" />, color: 'error' },
            { key: 'appointments' as PageKey, label: 'Citas', icon: <PhoneCall className="w-5 h-5" />, color: 'primary' },
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => onNavigate(item.key)}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-slate-200 hover:border-primary-300 hover:bg-primary-50/50 transition-all group"
            >
              <span className={`p-2.5 rounded-xl transition-colors ${
                item.color === 'primary' ? 'bg-primary-50 text-primary-600 group-hover:bg-primary-100' :
                item.color === 'success' ? 'bg-success-50 text-success-600 group-hover:bg-success-100' :
                item.color === 'warning' ? 'bg-warning-50 text-warning-600 group-hover:bg-warning-100' :
                item.color === 'error' ? 'bg-error-50 text-error-600 group-hover:bg-error-100' :
                'bg-accent-50 text-accent-600 group-hover:bg-accent-100'
              }`}>
                {item.icon}
              </span>
              <span className="text-xs font-medium text-slate-600">{item.label}</span>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
