import { useEffect, useState, useMemo, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Student, Appointment } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { BarChart } from '@/components/charts/BarChart';
import { MONTHS } from '@/lib/constants';
import { fullName, yearLabel, formatDate, formatTime, todayISO, monthName } from '@/lib/utils';
import { printDocument } from '@/lib/pdf';
import { PhoneCall, Plus, Search, FileText, Trash2, Eye } from 'lucide-react';

export function AppointmentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [studentFilter, setStudentFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [detailApt, setDetailApt] = useState<Appointment | null>(null);

  const [newApt, setNewApt] = useState({
    student_id: '',
    representative_name: '',
    teacher_name: '',
    appointment_date: todayISO(),
    appointment_time: new Date().toTimeString().slice(0, 5),
    attendees: '',
    description: '',
    agreements: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    const [stuRes, aptRes] = await Promise.all([
      supabase.from('students').select('*').order('last_name').order('first_name'),
      supabase.from('appointments').select('*').order('appointment_date', { ascending: false }),
    ]);
    setStudents(stuRes.data ?? []);
    setAppointments(aptRes.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const studentMap = useMemo(() => {
    const map = new Map<string, Student>();
    students.forEach((s) => map.set(s.id, s));
    return map;
  }, [students]);

  const filtered = useMemo(() => {
    return appointments.filter((a) => {
      const stu = studentMap.get(a.student_id);
      if (!stu) return false;
      const q = search.toLowerCase().trim();
      const matchesSearch = !q ||
        fullName(stu).toLowerCase().includes(q) ||
        a.representative_name.toLowerCase().includes(q) ||
        a.teacher_name.toLowerCase().includes(q);
      const matchesStudent = !studentFilter || a.student_id === studentFilter;
      const aptMonth = new Date(a.appointment_date).getMonth();
      const matchesMonth = monthFilter === '' || aptMonth === Number(monthFilter);
      return matchesSearch && matchesStudent && matchesMonth;
    });
  }, [appointments, studentMap, search, studentFilter, monthFilter]);

  const monthlyStats = useMemo(() => {
    const byMonth: Record<number, number> = {};
    appointments.forEach((a) => {
      const m = new Date(a.appointment_date).getMonth();
      byMonth[m] = (byMonth[m] || 0) + 1;
    });
    return MONTHS.map((_, i) => ({
      label: monthName(i).slice(0, 3),
      value: byMonth[i] || 0,
    }));
  }, [appointments]);

  const studentStats = useMemo(() => {
    const counts: Record<string, number> = {};
    appointments.forEach((a) => {
      counts[a.student_id] = (counts[a.student_id] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([id, count]) => ({ student: studentMap.get(id), count }))
      .filter((s) => s.student)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [appointments, studentMap]);

  const handleCreate = async () => {
    if (!newApt.student_id || !newApt.representative_name.trim() || !newApt.teacher_name.trim()) {
      alert('Estudiante, representante y docente son obligatorios.');
      return;
    }
    const { error } = await supabase.from('appointments').insert({
      student_id: newApt.student_id,
      representative_name: newApt.representative_name,
      teacher_name: newApt.teacher_name,
      appointment_date: newApt.appointment_date,
      appointment_time: newApt.appointment_time || null,
      attendees: newApt.attendees || null,
      description: newApt.description || null,
      agreements: newApt.agreements || null,
    });
    if (error) {
      alert('Error: ' + error.message);
      return;
    }
    setFormOpen(false);
    setNewApt({
      student_id: '', representative_name: '', teacher_name: '',
      appointment_date: todayISO(), appointment_time: new Date().toTimeString().slice(0, 5),
      attendees: '', description: '', agreements: '',
    });
    await loadData();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar esta cita?')) return;
    await supabase.from('appointments').delete().eq('id', id);
    await loadData();
  };

  const exportReport = () => {
    const rows = filtered.map((a, i) => {
      const stu = studentMap.get(a.student_id);
      return `<tr>
        <td>${i + 1}</td>
        <td>${stu ? fullName(stu) : '—'}</td>
        <td>${a.representative_name}</td>
        <td>${a.teacher_name}</td>
        <td style="text-align:center">${formatDate(a.appointment_date)}</td>
        <td style="text-align:center">${a.appointment_time ? formatTime(a.appointment_time) : '—'}</td>
      </tr>`;
    }).join('');

    printDocument(`
      <div class="header">
        <h1>Reporte de Citas con Representantes</h1>
        <p>${monthFilter !== '' ? monthName(Number(monthFilter)) : 'Todos los meses'} ${new Date().getFullYear()}</p>
      </div>
      <div class="section-title">Resumen</div>
      <div style="text-align:center;margin-bottom:20px">
        <div class="stat-box"><div class="number">${filtered.length}</div><div class="label">Total Citas</div></div>
      </div>
      <div class="section-title">Detalle de Citas</div>
      <table>
        <thead><tr><th>#</th><th>Estudiante</th><th>Representante</th><th>Docente</th><th style="text-align:center">Fecha</th><th style="text-align:center">Hora</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    `, 'Reporte de Citas');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-3 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader title="Frecuencia Mensual de Citas" description="Citaciones por mes durante el año" />
          <div className="p-5">
            <BarChart data={monthlyStats} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Estudiantes con Más Citas" description="Historial de citaciones frecuentes" />
          <div className="p-5">
            {studentStats.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">Sin datos para mostrar</p>
            ) : (
              <div className="space-y-3">
                {studentStats.map(({ student, count }, i) => (
                  <div key={student!.id} className="flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-400 w-5">{i + 1}</span>
                    <Avatar src={student!.photo_url} first={student!.first_name} last={student!.last_name} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-700 truncate">{fullName(student!)}</p>
                      <p className="text-xs text-slate-400">{yearLabel(student!.school_year)} · Sec {student!.section}</p>
                    </div>
                    <Badge color="accent">{count} {count === 1 ? 'cita' : 'citas'}</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por estudiante, representante o docente..."
            className="w-full pl-11 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
          />
        </div>
        <Select value={studentFilter} onChange={(e) => setStudentFilter(e.target.value)} className="min-w-[200px]">
          <option value="">Todos los estudiantes</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>{fullName(s)}</option>
          ))}
        </Select>
        <Select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} className="min-w-[140px]">
          <option value="">Todos los meses</option>
          {MONTHS.map((m, i) => <option key={i} value={i}>{m}</option>)}
        </Select>
        <Button variant="outline" onClick={exportReport} disabled={filtered.length === 0}>
          <FileText className="w-4 h-4" />
          Exportar PDF
        </Button>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="w-4 h-4" />
          Nueva Cita
        </Button>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<PhoneCall className="w-12 h-12" />}
            title="No hay citas registradas"
            description="Registre citaciones con representantes para llevar el historial."
            action={<Button onClick={() => setFormOpen(true)}><Plus className="w-4 h-4" />Registrar Cita</Button>}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((apt) => {
            const stu = studentMap.get(apt.student_id);
            return (
              <Card key={apt.id} className="p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-accent-50 rounded-xl flex-shrink-0">
                    <PhoneCall className="w-5 h-5 text-accent-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-900 truncate">
                      {stu ? fullName(stu) : 'Estudiante'}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {formatDate(apt.appointment_date)} {apt.appointment_time && `· ${formatTime(apt.appointment_time)}`}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setDetailApt(apt)}
                      className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(apt.id)}
                      className="p-1.5 text-slate-400 hover:text-error-600 hover:bg-error-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-slate-400">Representante:</span>
                    <span className="font-medium text-slate-700">{apt.representative_name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-slate-400">Docente:</span>
                    <span className="font-medium text-slate-700">{apt.teacher_name}</span>
                  </div>
                  {apt.description && (
                    <p className="text-sm text-slate-500 line-clamp-2 pt-1">{apt.description}</p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* New appointment modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Registrar Cita con Representante"
        description="Registro detallado de citaciones y acuerdos."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreate}>Registrar Cita</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label="Estudiante *"
            value={newApt.student_id}
            onChange={(e) => {
              const stu = students.find((s) => s.id === e.target.value);
              setNewApt((p) => ({
                ...p,
                student_id: e.target.value,
                representative_name: p.representative_name || (stu?.rep1_name ?? ''),
              }));
            }}
          >
            <option value="">Seleccione un estudiante</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{fullName(s)} — {yearLabel(s.school_year)} Sec {s.section}</option>
            ))}
          </Select>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Representante citado *"
              value={newApt.representative_name}
              onChange={(e) => setNewApt((p) => ({ ...p, representative_name: e.target.value }))}
              placeholder="Nombre del representante"
            />
            <Input
              label="Docente que cita *"
              value={newApt.teacher_name}
              onChange={(e) => setNewApt((p) => ({ ...p, teacher_name: e.target.value }))}
              placeholder="Nombre del docente"
            />
            <Input
              label="Fecha"
              type="date"
              value={newApt.appointment_date}
              onChange={(e) => setNewApt((p) => ({ ...p, appointment_date: e.target.value }))}
            />
            <Input
              label="Hora"
              type="time"
              value={newApt.appointment_time}
              onChange={(e) => setNewApt((p) => ({ ...p, appointment_time: e.target.value }))}
            />
          </div>
          <Input
            label="Personas presentes"
            value={newApt.attendees}
            onChange={(e) => setNewApt((p) => ({ ...p, attendees: e.target.value }))}
            placeholder="Nombres de las personas presentes en la cita"
          />
          <Textarea
            label="Descripción de lo discutido"
            value={newApt.description}
            onChange={(e) => setNewApt((p) => ({ ...p, description: e.target.value }))}
            placeholder="Temas tratados durante la cita..."
            rows={3}
          />
          <Textarea
            label="Acuerdos establecidos"
            value={newApt.agreements}
            onChange={(e) => setNewApt((p) => ({ ...p, agreements: e.target.value }))}
            placeholder="Acuerdos y compromisos adquiridos..."
            rows={3}
          />
        </div>
      </Modal>

      {/* Detail modal */}
      <Modal
        open={!!detailApt}
        onClose={() => setDetailApt(null)}
        title="Detalle de Cita"
        size="md"
        footer={<Button variant="outline" onClick={() => setDetailApt(null)}>Cerrar</Button>}
      >
        {detailApt && (
          <div className="space-y-4">
            {(() => {
              const stu = studentMap.get(detailApt.student_id);
              return (
                <div className="flex items-center gap-3 p-4 bg-accent-50 rounded-xl">
                  <Avatar src={stu?.photo_url} first={stu?.first_name ?? ''} last={stu?.last_name ?? ''} size="md" />
                  <div>
                    <p className="font-semibold text-slate-900">{stu ? fullName(stu) : '—'}</p>
                    <p className="text-xs text-slate-500">{stu ? yearLabel(stu.school_year) + ' · Sec ' + stu.section : ''}</p>
                  </div>
                </div>
              );
            })()}
            <div className="grid grid-cols-2 gap-4">
              <DetailItem label="Representante" value={detailApt.representative_name} />
              <DetailItem label="Docente" value={detailApt.teacher_name} />
              <DetailItem label="Fecha" value={formatDate(detailApt.appointment_date)} />
              <DetailItem label="Hora" value={detailApt.appointment_time ? formatTime(detailApt.appointment_time) : '—'} />
            </div>
            <DetailItem label="Personas presentes" value={detailApt.attendees} fullWidth />
            <DetailItem label="Descripción" value={detailApt.description} fullWidth multiline />
            <DetailItem label="Acuerdos establecidos" value={detailApt.agreements} fullWidth multiline />
          </div>
        )}
      </Modal>
    </div>
  );
}

function DetailItem({ label, value, fullWidth, multiline }: { label: string; value: string | null | undefined; fullWidth?: boolean; multiline?: boolean }) {
  return (
    <div className={fullWidth ? 'col-span-2' : ''}>
      <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">{label}</p>
      <p className={`text-sm text-slate-700 mt-0.5 ${multiline ? 'whitespace-pre-wrap' : ''}`}>
        {value?.trim() || <span className="text-slate-300">No registrado</span>}
      </p>
    </div>
  );
}
