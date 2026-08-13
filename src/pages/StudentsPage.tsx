import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import type { Student } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { StudentForm } from './students/StudentForm';
import { StudentDetail } from './students/StudentDetail';
import { YEARS, SECTIONS } from '@/lib/constants';
import { fullName, yearLabel, cn } from '@/lib/utils';
import {
  Search, Plus, Users, LayoutGrid, List, Pencil, Trash2,
  Eye, UserX, UserCheck, Filter,
} from 'lucide-react';

type ViewMode = 'grid' | 'list';

export function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [showFilters, setShowFilters] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [selected, setSelected] = useState<Student | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Student | null>(null);

  const loadStudents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .order('last_name')
      .order('first_name');
    if (error) {
      console.error('Error loading students:', error);
    } else {
      setStudents(data ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const filtered = useMemo(() => {
    return students.filter((s) => {
      const q = search.toLowerCase().trim();
      const matchesSearch = !q ||
        fullName(s).toLowerCase().includes(q) ||
        s.cedula.toLowerCase().includes(q);
      const matchesYear = !yearFilter || s.school_year === Number(yearFilter);
      const matchesSection = !sectionFilter || s.section === sectionFilter;
      const matchesStatus = !statusFilter ||
        (statusFilter === 'active' && s.active) ||
        (statusFilter === 'inactive' && !s.active);
      return matchesSearch && matchesYear && matchesSection && matchesStatus;
    });
  }, [students, search, yearFilter, sectionFilter, statusFilter]);

  const handleSave = async (data: Partial<Student>) => {
    if (editing) {
      const { error } = await supabase.from('students').update(data).eq('id', editing.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('students').insert(data);
      if (error) throw error;
    }
    await loadStudents();
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    const { error } = await supabase.from('students').delete().eq('id', confirmDelete.id);
    if (error) {
      alert('Error al eliminar: ' + error.message);
    } else {
      await loadStudents();
    }
    setConfirmDelete(null);
  };

  const toggleActive = async (student: Student) => {
    const { error } = await supabase
      .from('students')
      .update({ active: !student.active })
      .eq('id', student.id);
    if (error) {
      alert('Error: ' + error.message);
    } else {
      await loadStudents();
    }
  };

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (s: Student) => {
    setEditing(s);
    setDetailOpen(false);
    setFormOpen(true);
  };

  const openDetail = (s: Student) => {
    setSelected(s);
    setDetailOpen(true);
  };

  const activeCount = students.filter((s) => s.active).length;
  const inactiveCount = students.length - activeCount;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre o cédula..."
            className="w-full pl-11 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
          />
        </div>
        <div className="flex gap-2">
          <Button
            variant={showFilters ? 'primary' : 'outline'}
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter className="w-4 h-4" />
            Filtros
          </Button>
          <div className="flex bg-white border border-slate-300 rounded-xl overflow-hidden">
            <button
              onClick={() => setViewMode('grid')}
              className={cn('p-2.5 transition-colors', viewMode === 'grid' ? 'bg-primary-50 text-primary-600' : 'text-slate-400 hover:bg-slate-50')}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={cn('p-2.5 transition-colors border-l border-slate-200', viewMode === 'list' ? 'bg-primary-50 text-primary-600' : 'text-slate-400 hover:bg-slate-50')}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
          <Button onClick={openNew}>
            <Plus className="w-4 h-4" />
            Nuevo Estudiante
          </Button>
        </div>
      </div>

      {/* Filters panel */}
      {showFilters && (
        <Card className="p-4 animate-slide-up">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select label="Año" value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
              <option value="">Todos los años</option>
              {YEARS.map((y) => (
                <option key={y} value={y}>{yearLabel(y)}</option>
              ))}
            </Select>
            <Select label="Sección" value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)}>
              <option value="">Todas las secciones</option>
              {SECTIONS.map((s) => (
                <option key={s} value={s}>Sección {s}</option>
              ))}
            </Select>
            <Select label="Estado" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">Todos</option>
              <option value="active">Activos</option>
              <option value="inactive">Desincorporados</option>
            </Select>
          </div>
        </Card>
      )}

      {/* Summary bar */}
      <div className="flex items-center gap-4 text-sm">
        <span className="text-slate-500">
          <strong className="text-slate-900">{filtered.length}</strong> de {students.length} estudiantes
        </span>
        <Badge color="success">{activeCount} activos</Badge>
        {inactiveCount > 0 && <Badge color="error">{inactiveCount} desincorporados</Badge>}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-3 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Users className="w-12 h-12" />}
            title="No se encontraron estudiantes"
            description={search || yearFilter || sectionFilter ? "Pruebe ajustar los filtros de búsqueda." : "Comience registrando el primer estudiante."}
            action={!search && !yearFilter && !sectionFilter ? (
              <Button onClick={openNew}>
                <Plus className="w-4 h-4" />
                Registrar Estudiante
              </Button>
            ) : undefined}
          />
        </Card>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((s) => (
            <Card
              key={s.id}
              className="hover:shadow-md transition-shadow cursor-pointer group"
              {...({ onClick: () => openDetail(s) } as object)}
            >
              <div className="p-5">
                <div className="flex items-start gap-3">
                  <Avatar src={s.photo_url} first={s.first_name} last={s.last_name} size="lg" />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-900 truncate">{fullName(s)}</h3>
                    <p className="text-xs text-slate-400 truncate">{s.cedula}</p>
                    <div className="flex items-center gap-1.5 mt-2">
                      <Badge color="primary">{yearLabel(s.school_year)}</Badge>
                      <Badge color="accent">Sec {s.section}</Badge>
                    </div>
                  </div>
                </div>
                {!s.active && (
                  <div className="mt-3">
                    <Badge color="error">Desincorporado</Badge>
                  </div>
                )}
                <div className="flex items-center gap-1 mt-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => { e.stopPropagation(); openDetail(s); }}
                    className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                    title="Ver ficha"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); openEdit(s); }}
                    className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                    title="Editar"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleActive(s); }}
                    className="p-2 text-slate-400 hover:text-warning-600 hover:bg-warning-50 rounded-lg transition-colors"
                    title={s.active ? 'Desincorporar' : 'Reincorporar'}
                  >
                    {s.active ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setConfirmDelete(s); }}
                    className="p-2 text-slate-400 hover:text-error-600 hover:bg-error-50 rounded-lg transition-colors ml-auto"
                    title="Eliminar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50">
                  <th className="text-left py-3 px-4 font-semibold text-slate-600">Estudiante</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-600">Cédula</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-600">Año</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-600">Sección</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-600">Estado</th>
                  <th className="text-right py-3 px-4 font-semibold text-slate-600">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                    onClick={() => openDetail(s)}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <Avatar src={s.photo_url} first={s.first_name} last={s.last_name} size="sm" />
                        <span className="font-medium text-slate-700">{fullName(s)}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{s.cedula}</td>
                    <td className="py-3 px-4 text-slate-500">{yearLabel(s.school_year)}</td>
                    <td className="py-3 px-4 text-slate-500">{s.section}</td>
                    <td className="py-3 px-4">
                      {s.active ? <Badge color="success">Activo</Badge> : <Badge color="error">Desincorporado</Badge>}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={(e) => { e.stopPropagation(); openEdit(s); }}
                          className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleActive(s); }}
                          className="p-1.5 text-slate-400 hover:text-warning-600 hover:bg-warning-50 rounded-lg transition-colors"
                        >
                          {s.active ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); setConfirmDelete(s); }}
                          className="p-1.5 text-slate-400 hover:text-error-600 hover:bg-error-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Modals */}
      <StudentForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSave={handleSave}
        student={editing}
      />
      <StudentDetail
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        onEdit={() => selected && openEdit(selected)}
        student={selected}
      />
      <ConfirmDialog
        open={!!confirmDelete}
        title="Eliminar Estudiante"
        message={`¿Está seguro de eliminar permanentemente la ficha de ${confirmDelete ? fullName(confirmDelete) : ''}? Esta acción no se puede deshacer y se eliminarán también sus calificaciones, permisos y registros asociados.`}
        confirmLabel="Eliminar Permanentemente"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
