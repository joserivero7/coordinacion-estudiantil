import { useEffect, useState, useMemo, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Student, Permit, PermitType } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { BarChart } from '@/components/charts/BarChart';
import { DonutChart } from '@/components/charts/DonutChart';
import { PERMIT_TYPES, PERMIT_TYPE_LABELS, MONTHS } from '@/lib/constants';
import { fullName, yearLabel, formatDate, formatTime, todayISO, monthName } from '@/lib/utils';
import { printDocument } from '@/lib/pdf';
import { Clock, Plus, Search, FileText, Trash2, Stethoscope, Bath, DoorOpen } from 'lucide-react';

const PERMIT_ICONS: Record<PermitType, React.ReactNode> = {
  medical: <Stethoscope className="w-4 h-4" />,
  bathroom: <Bath className="w-4 h-4" />,
  leave: <DoorOpen className="w-4 h-4" />,
};

const PERMIT_COLORS: Record<PermitType, string> = {
  medical: '#ef4444',
  bathroom: '#3b82f6',
  leave: '#f59e0b',
};

export function PermitsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [permits, setPermits] = useState<Permit[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState(String(new Date().getMonth()));
  const [formOpen, setFormOpen] = useState(false);

  const [newPermit, setNewPermit] = useState({
    student_id: '',
    type: 'medical' as PermitType,
    permit_date: todayISO(),
    permit_time: new Date().toTimeString().slice(0, 5),
    notes: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    const [stuRes, permRes] = await Promise.all([
      supabase.from('students').select('*').eq('active', true).order('last_name').order('first_name'),
      supabase.from('permits').select('*').order('permit_date', { ascending: false }).order('permit_time', { ascending: false }),
    ]);
    setStudents(stuRes.data ?? []);
    setPermits(permRes.data ?? []);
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
    return permits.filter((p) => {
      const stu = studentMap.get(p.student_id);
      if (!stu) return false;
      const q = search.toLowerCase().trim();
      const matchesSearch = !q || fullName(stu).toLowerCase().includes(q);
      const matchesType = !typeFilter || p.type === typeFilter;
      const permitMonth = new Date(p.permit_date).getMonth();
      const matchesMonth = monthFilter === '' || permitMonth === Number(monthFilter);
      return matchesSearch && matchesType && matchesMonth;
    });
  }, [permits, studentMap, search, typeFilter, monthFilter]);

  const stats = useMemo(() => {
    const byType: Record<PermitType, number> = { medical: 0, bathroom: 0, leave: 0 };
    const byMonth: Record<number, number> = {};
    permits.forEach((p) => {
      byType[p.type]++;
      const m = new Date(p.permit_date).getMonth();
      byMonth[m] = (byMonth[m] || 0) + 1;
    });
    return { byType, byMonth };
  }, [permits]);

  const monthlyData = useMemo(() => {
    return MONTHS.map((_, i) => ({
      label: monthName(i).slice(0, 3),
      value: stats.byMonth[i] || 0,
    }));
  }, [stats]);

  const donutData = [
    { label: 'Servicio Médico', value: stats.byType.medical, color: PERMIT_COLORS.medical },
    { label: 'Baño', value: stats.byType.bathroom, color: PERMIT_COLORS.bathroom },
    { label: 'Retiro', value: stats.byType.leave, color: PERMIT_COLORS.leave },
  ];

  const handleCreate = async () => {
    if (!newPermit.student_id) {
      alert('Seleccione un estudiante.');
      return;
    }
    const { error } = await supabase.from('permits').insert({
      student_id: newPermit.student_id,
      type: newPermit.type,
      permit_date: newPermit.permit_date,
      permit_time: newPermit.permit_time,
      notes: newPermit.notes || null,
    });
    if (error) {
      alert('Error: ' + error.message);
      return;
    }
    setFormOpen(false);
    setNewPermit({
      student_id: '',
      type: 'medical',
      permit_date: todayISO(),
      permit_time: new Date().toTimeString().slice(0, 5),
      notes: '',
    });
    await loadData();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este registro de permiso?')) return;
    await supabase.from('permits').delete().eq('id', id);
    await loadData();
  };

  const exportReport = () => {
    const rows = filtered.map((p, i) => {
      const stu = studentMap.get(p.student_id);
      return `<tr>
        <td>${i + 1}</td>
        <td>${stu ? fullName(stu) : '—'}</td>
        <td>${stu ? yearLabel(stu.school_year) + ' Sec ' + stu.section : '—'}</td>
        <td style="text-align:center">${PERMIT_TYPE_LABELS[p.type]}</td>
        <td style="text-align:center">${formatDate(p.permit_date)}</td>
        <td style="text-align:center">${formatTime(p.permit_time)}</td>
        <td>${p.notes || '—'}</td>
      </tr>`;
    }).join('');

    const monthLabel = monthFilter !== '' ? monthName(Number(monthFilter)) : 'Todos';

    printDocument(`
      <div class="header">
        <h1>Reporte de Permisos Diarios</h1>
        <p>${monthLabel} ${new Date().getFullYear()}</p>
      </div>
      <div class="section-title">Resumen Estadístico</div>
      <div style="text-align:center;margin-bottom:20px">
        <div class="stat-box"><div class="number">${filtered.length}</div><div class="label">Total Permisos</div></div>
        <div class="stat-box"><div class="number">${stats.byType.medical}</div><div class="label">Servicio Médico</div></div>
        <div class="stat-box"><div class="number">${stats.byType.bathroom}</div><div class="label">Baño</div></div>
        <div class="stat-box"><div class="number">${stats.byType.leave}</div><div class="label">Retiros</div></div>
      </div>
      <div class="section-title">Detalle de Permisos</div>
      <table>
        <thead>
          <tr><th>#</th><th>Estudiante</th><th>Año/Sección</th><th style="text-align:center">Tipo</th><th style="text-align:center">Fecha</th><th style="text-align:center">Hora</th><th>Notas</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `, 'Reporte de Permisos');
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
          <CardHeader title="Permisos por Mes" description="Distribución mensual del año" />
          <div className="p-5">
            <BarChart data={monthlyData} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Distribución por Tipo" description="Total de permisos registrados" />
          <div className="p-5 flex items-center justify-center min-h-[240px]">
            {permits.length === 0 ? (
              <p className="text-sm text-slate-400">Sin datos para mostrar</p>
            ) : (
              <DonutChart data={donutData} centerValue={permits.length} centerLabel="Total" />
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
            placeholder="Buscar estudiante..."
            className="w-full pl-11 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
          />
        </div>
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="min-w-[160px]">
          <option value="">Todos los tipos</option>
          {PERMIT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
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
          Nuevo Permiso
        </Button>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Clock className="w-12 h-12" />}
            title="No hay permisos registrados"
            description="Registe permisos diarios para servicio médico, baño o retiro."
            action={<Button onClick={() => setFormOpen(true)}><Plus className="w-4 h-4" />Registrar Permiso</Button>}
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50">
                  <th className="text-left py-3 px-4 font-semibold text-slate-600">Estudiante</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-600">Año/Sección</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-600">Tipo</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-600">Fecha</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-600">Hora</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-600">Notas</th>
                  <th className="text-right py-3 px-4 font-semibold text-slate-600"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => {
                  const stu = studentMap.get(p.student_id);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        {stu ? (
                          <div className="flex items-center gap-2">
                            <Avatar src={stu.photo_url} first={stu.first_name} last={stu.last_name} size="sm" />
                            <span className="font-medium text-slate-700">{fullName(stu)}</span>
                          </div>
                        ) : '—'}
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {stu ? `${yearLabel(stu.school_year)} · Sec ${stu.section}` : '—'}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          color={p.type === 'medical' ? 'error' : p.type === 'bathroom' ? 'primary' : 'warning'}
                        >
                          {PERMIT_ICONS[p.type]}
                          {PERMIT_TYPE_LABELS[p.type]}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-slate-500">{formatDate(p.permit_date)}</td>
                      <td className="py-3 px-4 text-slate-500 font-mono">{formatTime(p.permit_time)}</td>
                      <td className="py-3 px-4 text-slate-500 max-w-xs truncate">{p.notes || '—'}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleDelete(p.id)}
                          className="p-1.5 text-slate-400 hover:text-error-600 hover:bg-error-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* New permit modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Registrar Permiso"
        description="Registro diario de permisos con fecha y hora."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreate}>Registrar Permiso</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label="Estudiante *"
            value={newPermit.student_id}
            onChange={(e) => setNewPermit((p) => ({ ...p, student_id: e.target.value }))}
          >
            <option value="">Seleccione un estudiante</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{fullName(s)} — {s.cedula}</option>
            ))}
          </Select>
          <Select
            label="Tipo de Permiso *"
            value={newPermit.type}
            onChange={(e) => setNewPermit((p) => ({ ...p, type: e.target.value as PermitType }))}
          >
            {PERMIT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Fecha"
              type="date"
              value={newPermit.permit_date}
              onChange={(e) => setNewPermit((p) => ({ ...p, permit_date: e.target.value }))}
            />
            <Input
              label="Hora"
              type="time"
              value={newPermit.permit_time}
              onChange={(e) => setNewPermit((p) => ({ ...p, permit_time: e.target.value }))}
            />
          </div>
          <Textarea
            label="Notas (opcional)"
            value={newPermit.notes}
            onChange={(e) => setNewPermit((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Información adicional..."
            rows={3}
          />
        </div>
      </Modal>
    </div>
  );
}
