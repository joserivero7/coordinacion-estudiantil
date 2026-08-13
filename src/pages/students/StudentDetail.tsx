import { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { supabase } from '@/lib/supabase';
import { fullName, yearLabel, formatDate, gradeColor, gradeLabel } from '@/lib/utils';
import type { Student, Subject, Grade, Permit, IndisciplineAct, Appointment, Attendance } from '@/lib/types';
import {
  Heart,
  User,
  Users,
  ShieldCheck,
  GraduationCap,
  Clock,
  FileWarning,
  PhoneCall,
  CalendarCheck,
} from 'lucide-react';

interface StudentDetailProps {
  open: boolean;
  onClose: () => void;
  onEdit: () => void;
  student: Student | null;
}

export function StudentDetail({ open, onClose, onEdit, student }: StudentDetailProps) {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [permits, setPermits] = useState<Permit[]>([]);
  const [indiscipline, setIndiscipline] = useState<IndisciplineAct[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [tab, setTab] = useState<'overview' | 'grades' | 'records'>('overview');

  useEffect(() => {
    if (!student) return;
    setTab('overview');
    Promise.all([
      supabase.from('subjects').select('*').order('display_order'),
      supabase.from('grades').select('*').eq('student_id', student.id),
      supabase.from('permits').select('*').eq('student_id', student.id).order('permit_date', { ascending: false }).limit(10),
      supabase.from('indiscipline_acts').select('*').eq('student_id', student.id).order('act_date', { ascending: false }).limit(10),
      supabase.from('appointments').select('*').eq('student_id', student.id).order('appointment_date', { ascending: false }).limit(10),
      supabase.from('attendance').select('*').eq('student_id', student.id).order('record_date', { ascending: false }).limit(10),
    ]).then(([subRes, grRes, permRes, indRes, aptRes, attRes]) => {
      setSubjects(subRes.data ?? []);
      setGrades(grRes.data ?? []);
      setPermits(permRes.data ?? []);
      setIndiscipline(indRes.data ?? []);
      setAppointments(aptRes.data ?? []);
      setAttendance(attRes.data ?? []);
    });
  }, [student]);

  if (!student) return null;

  const gradeFor = (subjectId: string, lapso: number) =>
    grades.find((g) => g.subject_id === subjectId && g.lapso === lapso);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ficha del Estudiante"
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cerrar</Button>
          <Button onClick={onEdit}>Editar Ficha</Button>
        </>
      }
    >
      {/* Profile header */}
      <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-primary-50 to-accent-50 rounded-2xl mb-6">
        <Avatar src={student.photo_url} first={student.first_name} last={student.last_name} size="xl" />
        <div className="flex-1 min-w-0">
          <h3 className="text-xl font-bold text-slate-900">{fullName(student)}</h3>
          <p className="text-sm text-slate-500">Cédula: {student.cedula}</p>
          <div className="flex items-center gap-2 mt-2">
            <Badge color="primary">{yearLabel(student.school_year)}</Badge>
            <Badge color="accent">Sección {student.section}</Badge>
            {student.active ? (
              <Badge color="success">Activo</Badge>
            ) : (
              <Badge color="error">Desincorporado</Badge>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-200 mb-4">
        {[
          { key: 'overview', label: 'Resumen' },
          { key: 'grades', label: 'Calificaciones' },
          { key: 'records', label: 'Registros' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === t.key
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <DetailSection icon={<Heart className="w-4 h-4" />} title="Información de Salud" color="text-error-500">
            <DetailField label="Alergias" value={student.health_allergies} />
            <DetailField label="Problemas físicos" value={student.health_physical_problems} />
            <DetailField label="Limitaciones" value={student.health_limitations} />
            <DetailField label="Problemas visuales" value={student.health_visual_problems} />
            <DetailField label="Condiciones específicas" value={student.health_conditions} fullWidth />
          </DetailSection>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DetailSection icon={<User className="w-4 h-4" />} title="Representante Principal">
              <DetailField label="Nombre" value={student.rep1_name} />
              <DetailField label="Cédula" value={student.rep1_cedula} />
              <DetailField label="Dirección" value={student.rep1_address} fullWidth />
              <DetailField label="Teléfono" value={student.rep1_phone} />
              <DetailField label="Correo" value={student.rep1_email} />
            </DetailSection>

            <DetailSection icon={<Users className="w-4 h-4" />} title="Representante Secundario">
              <DetailField label="Nombre" value={student.rep2_name} />
              <DetailField label="Cédula" value={student.rep2_cedula} />
              <DetailField label="Dirección" value={student.rep2_address} fullWidth />
              <DetailField label="Teléfono" value={student.rep2_phone} />
              <DetailField label="Correo" value={student.rep2_email} />
            </DetailSection>
          </div>

          <DetailSection icon={<ShieldCheck className="w-4 h-4" />} title="Persona Autorizada para Retirar">
            <DetailField label="Nombre" value={student.authorized_name} />
            <DetailField label="Cédula" value={student.authorized_cedula} />
            <DetailField label="Teléfono" value={student.authorized_phone} />
            <DetailField label="Relación" value={student.authorized_relation} />
          </DetailSection>
        </div>
      )}

      {tab === 'grades' && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-3 px-2 font-semibold text-slate-600">Área</th>
                <th className="text-center py-3 px-2 font-semibold text-slate-600">Lapso 1</th>
                <th className="text-center py-3 px-2 font-semibold text-slate-600">Lapso 2</th>
                <th className="text-center py-3 px-2 font-semibold text-slate-600">Lapso 3</th>
                <th className="text-center py-3 px-2 font-semibold text-slate-600">Promedio</th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((sub) => {
                const g1 = gradeFor(sub.id, 1);
                const g2 = gradeFor(sub.id, 2);
                const g3 = gradeFor(sub.id, 3);
                const vals = [g1?.grade, g2?.grade, g3?.grade].filter((v): v is number => v != null);
                const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
                return (
                  <tr key={sub.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-2.5 px-2 text-slate-700">{sub.name}</td>
                    {[g1, g2, g3].map((g, i) => (
                      <td key={i} className="text-center py-2.5 px-2">
                        {g ? (
                          <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-semibold border ${gradeColor(Number(g.grade))}`}>
                            {Number(g.grade).toFixed(1)}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    ))}
                    <td className="text-center py-2.5 px-2">
                      {avg != null ? (
                        <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-semibold border ${gradeColor(avg)}`}>
                          {avg.toFixed(1)} · {gradeLabel(avg)}
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'records' && (
        <div className="space-y-4">
          <RecordGroup icon={<Clock className="w-4 h-4" />} title="Permisos Recientes" items={permits.length}>
            {permits.map((p) => (
              <RecordRow key={p.id} date={p.permit_date} title={p.type === 'medical' ? 'Servicio Médico' : p.type === 'bathroom' ? 'Baño' : 'Retiro con Representante'} subtitle={p.notes} />
            ))}
          </RecordGroup>
          <RecordGroup icon={<CalendarCheck className="w-4 h-4" />} title="Asistencia Reciente" items={attendance.length}>
            {attendance.map((a) => (
              <RecordRow key={a.id} date={a.record_date} title={a.status === 'present' ? 'Presente' : a.status === 'absent' ? 'Ausente' : a.status === 'late' ? 'Tarde' : 'Reposo Médico'} subtitle={a.notes} />
            ))}
          </RecordGroup>
          <RecordGroup icon={<FileWarning className="w-4 h-4" />} title="Actas de Indisciplina" items={indiscipline.length}>
            {indiscipline.map((i) => (
              <RecordRow key={i.id} date={i.act_date} title={i.description} subtitle={`Docente: ${i.teacher_name}`} />
            ))}
          </RecordGroup>
          <RecordGroup icon={<PhoneCall className="w-4 h-4" />} title="Citas con Representantes" items={appointments.length}>
            {appointments.map((a) => (
              <RecordRow key={a.id} date={a.appointment_date} title={`Representante: ${a.representative_name}`} subtitle={`Docente: ${a.teacher_name}`} />
            ))}
          </RecordGroup>
        </div>
      )}
    </Modal>
  );
}

function DetailSection({ icon, title, children, color }: { icon: React.ReactNode; title: string; children: React.ReactNode; color?: string }) {
  return (
    <div>
      <h4 className={`flex items-center gap-2 text-sm font-semibold text-slate-700 mb-3 ${color ?? ''}`}>
        {icon}
        {title}
      </h4>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3">{children}</div>
    </div>
  );
}

function DetailField({ label, value, fullWidth }: { label: string; value: string | null | undefined; fullWidth?: boolean }) {
  return (
    <div className={fullWidth ? 'col-span-2' : ''}>
      <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">{label}</p>
      <p className="text-sm text-slate-700 mt-0.5">{value?.trim() || <span className="text-slate-300">No registrado</span>}</p>
    </div>
  );
}

function RecordGroup({ icon, title, items, children }: { icon: React.ReactNode; title: string; items: number; children: React.ReactNode }) {
  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-700">{icon}{title}</h4>
        <Badge color={items > 0 ? 'primary' : 'neutral'}>{items}</Badge>
      </div>
      {items > 0 ? <div className="divide-y divide-slate-100">{children}</div> : <p className="px-4 py-3 text-sm text-slate-400">Sin registros</p>}
    </div>
  );
}

function RecordRow({ date, title, subtitle }: { date: string; title: string; subtitle?: string | null }) {
  return (
    <div className="flex items-start gap-3 px-4 py-2.5">
      <div className="text-xs text-slate-400 w-24 flex-shrink-0">{formatDate(date)}</div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-700">{title}</p>
        {subtitle && <p className="text-xs text-slate-400 truncate">{subtitle}</p>}
      </div>
    </div>
  );
}
