import { useEffect, useState, useMemo, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Student, Attendance, AttendanceStatus } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Select, Textarea, Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { DonutChart } from '@/components/charts/DonutChart';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { YEARS, SECTIONS, ATTENDANCE_STATUSES, ATTENDANCE_STATUS_LABELS } from '@/lib/constants';
import { fullName, yearLabel, formatDate, todayISO, cn } from '@/lib/utils';
import { printDocument } from '@/lib/pdf';
import {
  CalendarCheck, Search, Save, FileWarning, Plus, Trash2,
  CheckCircle, XCircle, Clock as ClockIcon, HeartPulse,
} from 'lucide-react';

const STATUS_COLORS: Record<AttendanceStatus, string> = {
  present: '#22c55e',
  absent: '#ef4444',
  late: '#f59e0b',
  repose: '#0891b2',
};

const STATUS_BADGE: Record<AttendanceStatus, 'success' | 'error' | 'warning' | 'accent'> = {
  present: 'success',
  absent: 'error',
  late: 'warning',
  repose: 'accent',
};

const STATUS_ICONS: Record<AttendanceStatus, React.ReactNode> = {
  present: <CheckCircle className="w-3.5 h-3.5" />,
  absent: <XCircle className="w-3.5 h-3.5" />,
  late: <ClockIcon className="w-3.5 h-3.5" />,
  repose: <HeartPulse className="w-3.5 h-3.5" />,
};

interface AttendancePageProps {
  initialTab?: 'attendance' | 'indiscipline';
}

export function AttendancePage({ initialTab = 'attendance' }: AttendancePageProps) {
  const [tab, setTab] = useState<'attendance' | 'indiscipline'>(initialTab);

  return (
    <div className="space-y-5">
      <div className="flex gap-1 border-b border-slate-200">
        {[
          { key: 'attendance', label: 'Asistencia y Reposos', icon: <CalendarCheck className="w-4 h-4" /> },
          { key: 'indiscipline', label: 'Actas de Indisciplina', icon: <FileWarning className="w-4 h-4" /> },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={cn(
              'flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
              tab === t.key ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'
            )}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'attendance' ? <AttendanceTab /> : <IndisciplineTab />}
    </div>
  );
}

// =================== ATTENDANCE TAB ===================

function AttendanceTab() {
  const [students, setStudents] = useState<Student[]>([]);
  const [records, setRecords] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [yearSel, setYearSel] = useState('1');
  const [sectionSel, setSectionSel] = useState('A');
  const [dateSel, setDateSel] = useState(todayISO());
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<string, { status: AttendanceStatus; notes: string }>>({});

  const loadStudents = useCallback(async () => {
    const { data } = await supabase
      .from('students')
      .select('*')
      .eq('active', true)
      .order('last_name')
      .order('first_name');
    setStudents(data ?? []);
    setLoading(false);
  }, []);

  const loadRecords = useCallback(async () => {
    const stuIds = students
      .filter((s) => s.school_year === Number(yearSel) && s.section === sectionSel)
      .map((s) => s.id);
    if (stuIds.length === 0) {
      setRecords([]);
      return;
    }
    const { data } = await supabase
      .from('attendance')
      .select('*')
      .in('student_id', stuIds)
      .eq('record_date', dateSel);
    setRecords(data ?? []);
  }, [students, yearSel, sectionSel, dateSel]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const sectionStudents = useMemo(() => {
    return students.filter((s) =>
      s.school_year === Number(yearSel) &&
      s.section === sectionSel &&
      (!search || fullName(s).toLowerCase().includes(search.toLowerCase()))
    );
  }, [students, yearSel, sectionSel, search]);

  const recordFor = (studentId: string) =>
    records.find((r) => r.student_id === studentId);

  const getStatus = (studentId: string): AttendanceStatus => {
    const draft = drafts[studentId];
    if (draft) return draft.status;
    const r = recordFor(studentId);
    return r ? r.status : 'present';
  };

  const getNotes = (studentId: string): string => {
    const draft = drafts[studentId];
    if (draft) return draft.notes;
    const r = recordFor(studentId);
    return r?.notes ?? '';
  };

  const setStatus = (studentId: string, status: AttendanceStatus) => {
    setDrafts((prev) => ({
      ...prev,
      [studentId]: { status, notes: prev[studentId]?.notes ?? getNotes(studentId) },
    }));
  };

  const setNotes = (studentId: string, notes: string) => {
    setDrafts((prev) => ({
      ...prev,
      [studentId]: { status: prev[studentId]?.status ?? getStatus(studentId), notes },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    const promises = Object.entries(drafts).map(([studentId, { status, notes }]) => {
      const existing = recordFor(studentId);
      if (existing) {
        return supabase.from('attendance').update({
          status,
          repose_medical: status === 'repose',
          notes: notes || null,
        }).eq('id', existing.id);
      }
      return supabase.from('attendance').insert({
        student_id: studentId,
        record_date: dateSel,
        status,
        repose_medical: status === 'repose',
        notes: notes || null,
      });
    });
    await Promise.all(promises);
    setDrafts({});
    setSaving(false);
    await loadRecords();
  };

  const hasDrafts = Object.keys(drafts).length > 0;

  // Stats for current view
  const stats = useMemo(() => {
    const counts: Record<AttendanceStatus, number> = { present: 0, absent: 0, late: 0, repose: 0 };
    sectionStudents.forEach((s) => {
      counts[getStatus(s.id)]++;
    });
    return counts;
  }, [sectionStudents, drafts, records]);

  const donutData = [
    { label: 'Presente', value: stats.present, color: STATUS_COLORS.present },
    { label: 'Ausente', value: stats.absent, color: STATUS_COLORS.absent },
    { label: 'Tarde', value: stats.late, color: STATUS_COLORS.late },
    { label: 'Reposo', value: stats.repose, color: STATUS_COLORS.repose },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-3 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <Card className="p-5 lg:col-span-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select label="Año" value={yearSel} onChange={(e) => { setYearSel(e.target.value); setDrafts({}); }}>
              {YEARS.map((y) => <option key={y} value={y}>{yearLabel(y)}</option>)}
            </Select>
            <Select label="Sección" value={sectionSel} onChange={(e) => { setSectionSel(e.target.value); setDrafts({}); }}>
              {SECTIONS.map((s) => <option key={s} value={s}>Sección {s}</option>)}
            </Select>
            <Input label="Fecha" type="date" value={dateSel} onChange={(e) => { setDateSel(e.target.value); setDrafts({}); }} />
          </div>
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar estudiante..."
                className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
              />
            </div>
            <Button onClick={handleSave} disabled={!hasDrafts || saving}>
              <Save className="w-4 h-4" />
              {saving ? 'Guardando...' : 'Guardar Asistencia'}
            </Button>
          </div>
        </Card>
        <Card className="p-5">
          <h4 className="text-sm font-semibold text-slate-700 mb-3">Resumen del Día</h4>
          <div className="flex items-center justify-center min-h-[140px]">
            <DonutChart
              data={donutData}
              centerValue={sectionStudents.length}
              centerLabel="Estudiantes"
            />
          </div>
        </Card>
      </div>

      {sectionStudents.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarCheck className="w-12 h-12" />}
            title="No hay estudiantes en esta sección"
            description="Seleccione otro año o sección."
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-slate-100">
            {sectionStudents.map((stu) => {
              const status = getStatus(stu.id);
              const notes = getNotes(stu.id);
              const isRepose = status === 'repose';
              return (
                <div key={stu.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 hover:bg-slate-50/50">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <Avatar src={stu.photo_url} first={stu.first_name} last={stu.last_name} size="sm" />
                    <div className="min-w-0">
                      <p className="font-medium text-slate-700 truncate">{fullName(stu)}</p>
                      <p className="text-xs text-slate-400">{stu.cedula}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {ATTENDANCE_STATUSES.map((st) => (
                      <button
                        key={st.value}
                        onClick={() => setStatus(stu.id, st.value as AttendanceStatus)}
                        className={cn(
                          'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-all',
                          status === st.value
                            ? st.value === 'present' ? 'bg-success-50 text-success-700 border-success-300'
                            : st.value === 'absent' ? 'bg-error-50 text-error-700 border-error-300'
                            : st.value === 'late' ? 'bg-warning-50 text-warning-700 border-warning-300'
                            : 'bg-accent-50 text-accent-700 border-accent-300'
                            : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                        )}
                      >
                        {STATUS_ICONS[st.value as AttendanceStatus]}
                        {st.label}
                      </button>
                    ))}
                  </div>
                  {isRepose && (
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(stu.id, e.target.value)}
                      placeholder="Motivo del reposo..."
                      className="flex-1 min-w-[150px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-500/20 focus:border-accent-500"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}

// =================== INDISCIPLINE TAB ===================

interface IndisciplineAct {
  id: string;
  student_id: string;
  act_date: string;
  description: string;
  teacher_name: string;
  section: string | null;
  school_year: number | null;
  created_at: string;
}

function IndisciplineTab() {
  const [students, setStudents] = useState<Student[]>([]);
  const [acts, setActs] = useState<IndisciplineAct[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<IndisciplineAct | null>(null);

  const [newAct, setNewAct] = useState({
    student_id: '',
    act_date: todayISO(),
    description: '',
    teacher_name: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    const [stuRes, actRes] = await Promise.all([
      supabase.from('students').select('*').order('last_name').order('first_name'),
      supabase.from('indiscipline_acts').select('*').order('act_date', { ascending: false }),
    ]);
    setStudents(stuRes.data ?? []);
    setActs((actRes.data ?? []) as IndisciplineAct[]);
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
    return acts.filter((a) => {
      const stu = studentMap.get(a.student_id);
      if (!stu) return false;
      const q = search.toLowerCase().trim();
      return !q || fullName(stu).toLowerCase().includes(q) || a.teacher_name.toLowerCase().includes(q);
    });
  }, [acts, studentMap, search]);

  const handleCreate = async () => {
    if (!newAct.student_id || !newAct.description.trim() || !newAct.teacher_name.trim()) {
      alert('Estudiante, descripción y docente son obligatorios.');
      return;
    }
    const stu = studentMap.get(newAct.student_id);
    const { error } = await supabase.from('indiscipline_acts').insert({
      student_id: newAct.student_id,
      act_date: newAct.act_date,
      description: newAct.description,
      teacher_name: newAct.teacher_name,
      section: stu?.section ?? null,
      school_year: stu?.school_year ?? null,
    });
    if (error) {
      alert('Error: ' + error.message);
      return;
    }
    setFormOpen(false);
    setNewAct({ student_id: '', act_date: todayISO(), description: '', teacher_name: '' });
    await loadData();
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    await supabase.from('indiscipline_acts').delete().eq('id', confirmDelete.id);
    setConfirmDelete(null);
    await loadData();
  };

  const printActa = (act: IndisciplineAct) => {
    const stu = studentMap.get(act.student_id);
    printDocument(`
      <div class="header">
        <h1>Acta de Indisciplina</h1>
        <p>Institución Educativa — Coordinación Escolar</p>
      </div>
      <div class="info-grid">
        <div class="info-item">
          <label>Fecha del Evento</label>
          <span>${formatDate(act.act_date)}</span>
        </div>
        <div class="info-item">
          <label>Estudiante</label>
          <span>${stu ? fullName(stu) : '—'}</span>
        </div>
        <div class="info-item">
          <label>Año de Estudio</label>
          <span>${act.school_year ? yearLabel(act.school_year) : '—'}</span>
        </div>
        <div class="info-item">
          <label>Sección</label>
          <span>${act.section ?? '—'}</span>
        </div>
        <div class="info-item">
          <label>Docente que levanta el acta</label>
          <span>${act.teacher_name}</span>
        </div>
      </div>
      <div class="section-title">Descripción de la Situación</div>
      <div class="description-box">${act.description}</div>
      <div class="signature-area">
        <div class="signature-line">
          Firma del Docente<br/>
          ${act.teacher_name}
        </div>
        <div class="signature-line">
          Firma del Coordinador<br/>
          Coordinación Escolar
        </div>
      </div>
    `, `Acta de Indisciplina — ${stu ? fullName(stu) : ''}`);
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
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por estudiante o docente..."
            className="w-full pl-11 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
          />
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="w-4 h-4" />
          Levantar Acta
        </Button>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FileWarning className="w-12 h-12" />}
            title="No hay actas de indisciplina"
            description="Registre eventos de indisciplina y genere actas listas para imprimir."
            action={<Button onClick={() => setFormOpen(true)}><Plus className="w-4 h-4" />Levantar Acta</Button>}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((act) => {
            const stu = studentMap.get(act.student_id);
            return (
              <Card key={act.id} className="p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2.5 bg-error-50 rounded-xl flex-shrink-0">
                      <FileWarning className="w-5 h-5 text-error-600" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900 truncate">{stu ? fullName(stu) : 'Estudiante'}</h3>
                      <p className="text-xs text-slate-400">
                        {act.school_year ? yearLabel(act.school_year) : ''} {act.section ? `· Sec ${act.section}` : ''} · {formatDate(act.act_date)}
                      </p>
                    </div>
                  </div>
                  <Badge color="error">Acta</Badge>
                </div>
                <div className="mt-3 p-3 bg-slate-50 rounded-xl">
                  <p className="text-sm text-slate-600 line-clamp-3">{act.description}</p>
                </div>
                <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100">
                  <p className="text-xs text-slate-400">Docente: <span className="font-medium text-slate-600">{act.teacher_name}</span></p>
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" onClick={() => printActa(act)}>
                      Imprimir Acta
                    </Button>
                    <button
                      onClick={() => setConfirmDelete(act)}
                      className="p-2 text-slate-400 hover:text-error-600 hover:bg-error-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* New acta modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Levantar Acta de Indisciplina"
        description="El acta generada estará lista para imprimir en PDF."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreate}>Registrar Acta</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label="Estudiante *"
            value={newAct.student_id}
            onChange={(e) => setNewAct((p) => ({ ...p, student_id: e.target.value }))}
          >
            <option value="">Seleccione un estudiante</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{fullName(s)} — {yearLabel(s.school_year)} Sec {s.section}</option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Fecha del evento"
              type="date"
              value={newAct.act_date}
              onChange={(e) => setNewAct((p) => ({ ...p, act_date: e.target.value }))}
            />
            <Input
              label="Docente que levanta el acta *"
              value={newAct.teacher_name}
              onChange={(e) => setNewAct((p) => ({ ...p, teacher_name: e.target.value }))}
              placeholder="Nombre del docente"
            />
          </div>
          <Textarea
            label="Descripción de la situación *"
            value={newAct.description}
            onChange={(e) => setNewAct((p) => ({ ...p, description: e.target.value }))}
            placeholder="Describa detalladamente el evento de indisciplina..."
            rows={5}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        title="Eliminar Acta"
        message="¿Está seguro de eliminar esta acta de indisciplina? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
