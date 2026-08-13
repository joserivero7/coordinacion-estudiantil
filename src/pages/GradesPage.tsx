import { useEffect, useState, useMemo, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Student, Subject, Grade } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Select, Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { YEARS, SECTIONS, LAPSES } from '@/lib/constants';
import { fullName, yearLabel, gradeColor, gradeLabel, cn } from '@/lib/utils';
import { printDocument } from '@/lib/pdf';
import { GraduationCap, Save, FileText, Search } from 'lucide-react';

export function GradesPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [yearSel, setYearSel] = useState('1');
  const [sectionSel, setSectionSel] = useState('A');
  const [lapsoSel, setLapsoSel] = useState('1');
  const [subjectSel, setSubjectSel] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [search, setSearch] = useState('');

  const [draftGrades, setDraftGrades] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    const [subRes, stuRes] = await Promise.all([
      supabase.from('subjects').select('*').order('display_order'),
      supabase.from('students').select('*').eq('active', true).order('last_name').order('first_name'),
    ]);
    setSubjects(subRes.data ?? []);
    setStudents(stuRes.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const loadGrades = useCallback(async () => {
    if (!yearSel || !sectionSel) return;
    const stuIds = students
      .filter((s) => s.school_year === Number(yearSel) && s.section === sectionSel)
      .map((s) => s.id);
    if (stuIds.length === 0) {
      setGrades([]);
      return;
    }
    const { data } = await supabase
      .from('grades')
      .select('*')
      .in('student_id', stuIds)
      .eq('lapso', Number(lapsoSel));
    setGrades(data ?? []);
  }, [yearSel, sectionSel, lapsoSel, students]);

  useEffect(() => {
    loadGrades();
  }, [loadGrades]);

  const sectionStudents = useMemo(() => {
    return students.filter((s) =>
      s.school_year === Number(yearSel) &&
      s.section === sectionSel &&
      (!search || fullName(s).toLowerCase().includes(search.toLowerCase()))
    );
  }, [students, yearSel, sectionSel, search]);

  const filteredSubjects = useMemo(() => {
    return subjectSel ? subjects.filter((s) => s.id === subjectSel) : subjects;
  }, [subjects, subjectSel]);

  const gradeFor = (studentId: string, subjectId: string): string => {
    const g = grades.find((g) => g.student_id === studentId && g.subject_id === subjectId && g.lapso === Number(lapsoSel));
    const draft = draftGrades[`${studentId}-${subjectId}`];
    return draft !== undefined ? draft : g ? String(g.grade) : '';
  };

  const handleGradeChange = (studentId: string, subjectId: string, value: string) => {
    if (value === '') {
      setDraftGrades((prev) => {
        const next = { ...prev };
        next[`${studentId}-${subjectId}`] = '';
        return next;
      });
      return;
    }
    const num = Number(value);
    if (isNaN(num) || num < 0 || num > 20) return;
    setDraftGrades((prev) => ({ ...prev, [`${studentId}-${subjectId}`]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    const lapso = Number(lapsoSel);
    const updates: Promise<unknown>[] = [];

    for (const [key, value] of Object.entries(draftGrades)) {
      const [studentId, subjectId] = key.split('-');
      if (value === '' || value === undefined) continue;
      const gradeVal = Number(value);
      if (isNaN(gradeVal) || gradeVal < 0 || gradeVal > 20) continue;

      const existing = grades.find(
        (g) => g.student_id === studentId && g.subject_id === subjectId && g.lapso === lapso
      );

      if (existing) {
        const query = supabase.from('grades').update({
          grade: gradeVal,
          teacher_name: teacherName || existing.teacher_name,
        }).eq('id', existing.id);
        updates.push(query as unknown as Promise<unknown>);
      } else {
        const query = supabase.from('grades').insert({
          student_id: studentId,
          subject_id: subjectId,
          lapso,
          grade: gradeVal,
          teacher_name: teacherName || null,
        });
        updates.push(query as unknown as Promise<unknown>);
      }
    }

    await Promise.all(updates);
    setDraftGrades({});
    setSaving(false);
    await loadGrades();
  };

  const hasDrafts = Object.keys(draftGrades).some((k) => draftGrades[k] !== '' && draftGrades[k] !== undefined);

  const exportNomina = () => {
    const subject = subjectSel ? subjects.find((s) => s.id === subjectSel) : null;
    const subjectName = subject ? subject.name : 'Todas las áreas';
    const lapsoName = `Lapso ${lapsoSel}`;

    let tableRows = '';
    sectionStudents.forEach((stu, i) => {
      const gradesHtml = filteredSubjects.map((sub) => {
        const g = grades.find((g) => g.student_id === stu.id && g.subject_id === sub.id && g.lapso === Number(lapsoSel));
        return `<td style="text-align:center">${g ? Number(g.grade).toFixed(1) : '—'}</td>`;
      }).join('');

      const vals = filteredSubjects.map((sub) => {
        const g = grades.find((g) => g.student_id === stu.id && g.subject_id === sub.id && g.lapso === Number(lapsoSel));
        return g ? Number(g.grade) : null;
      }).filter((v): v is number => v != null);
      const avg = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : '—';

      tableRows += `<tr>
        <td>${i + 1}</td>
        <td>${fullName(stu)}</td>
        <td style="text-align:center">${stu.cedula}</td>
        ${gradesHtml}
        <td style="text-align:center;font-weight:600">${avg}</td>
      </tr>`;
    });

    const subjectHeaders = filteredSubjects.map((s) => `<th style="text-align:center">${s.name}</th>`).join('');

    printDocument(`
      <div class="header">
        <h1>Nómina de Calificaciones</h1>
        <p>${yearLabel(Number(yearSel))} — Sección ${sectionSel} | ${lapsoName} | ${subjectName}</p>
        ${teacherName ? `<p>Docente: ${teacherName}</p>` : ''}
      </div>
      <div class="section-title">Registro de Calificaciones (Escala 0–20)</div>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Estudiante</th>
            <th style="text-align:center">Cédula</th>
            ${subjectHeaders}
            <th style="text-align:center">Promedio</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>
    `, `Nómina ${yearLabel(Number(yearSel))} Sección ${sectionSel} ${lapsoName}`);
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
      {/* Controls */}
      <Card className="p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Select label="Año" value={yearSel} onChange={(e) => { setYearSel(e.target.value); setDraftGrades({}); }}>
            {YEARS.map((y) => <option key={y} value={y}>{yearLabel(y)}</option>)}
          </Select>
          <Select label="Sección" value={sectionSel} onChange={(e) => { setSectionSel(e.target.value); setDraftGrades({}); }}>
            {SECTIONS.map((s) => <option key={s} value={s}>Sección {s}</option>)}
          </Select>
          <Select label="Lapso" value={lapsoSel} onChange={(e) => { setLapsoSel(e.target.value); setDraftGrades({}); }}>
            {LAPSES.map((l) => <option key={l} value={l}>Lapso {l}</option>)}
          </Select>
          <Select label="Área (opcional)" value={subjectSel} onChange={(e) => setSubjectSel(e.target.value)}>
            <option value="">Todas las áreas</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          <Input
            label="Docente responsable"
            value={teacherName}
            onChange={(e) => setTeacherName(e.target.value)}
            placeholder="Nombre del docente"
          />
          <div className="flex items-end gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar estudiante..."
                className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
              />
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
          <p className="text-sm text-slate-500">
            {sectionStudents.length} estudiantes · {filteredSubjects.length} área{filteredSubjects.length !== 1 ? 's' : ''}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={exportNomina} disabled={sectionStudents.length === 0}>
              <FileText className="w-4 h-4" />
              Exportar Nómina PDF
            </Button>
            <Button onClick={handleSave} disabled={!hasDrafts || saving}>
              <Save className="w-4 h-4" />
              {saving ? 'Guardando...' : 'Guardar Calificaciones'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Grade entry grid */}
      {sectionStudents.length === 0 ? (
        <Card>
          <EmptyState
            icon={<GraduationCap className="w-12 h-12" />}
            title="No hay estudiantes en esta sección"
            description="Seleccione otro año o sección, o registre estudiantes para esta sección."
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50">
                  <th className="text-left py-3 px-3 font-semibold text-slate-600 sticky left-0 bg-slate-50 z-10 min-w-[200px]">Estudiante</th>
                  {filteredSubjects.map((sub) => (
                    <th key={sub.id} className="text-center py-3 px-2 font-semibold text-slate-600 min-w-[90px]">
                      <span className="block text-xs">{sub.name}</span>
                    </th>
                  ))}
                  <th className="text-center py-3 px-3 font-semibold text-slate-600 min-w-[100px]">Promedio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sectionStudents.map((stu) => {
                  const vals = filteredSubjects.map((sub) => {
                    const g = grades.find((g) => g.student_id === stu.id && g.subject_id === sub.id && g.lapso === Number(lapsoSel));
                    const draft = draftGrades[`${stu.id}-${sub.id}`];
                    return draft !== undefined && draft !== '' ? Number(draft) : g ? Number(g.grade) : null;
                  }).filter((v): v is number => v != null);
                  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;

                  return (
                    <tr key={stu.id} className="hover:bg-slate-50/50">
                      <td className="py-2 px-3 font-medium text-slate-700 sticky left-0 bg-white z-10">
                        {fullName(stu)}
                      </td>
                      {filteredSubjects.map((sub) => {
                        const val = gradeFor(stu.id, sub.id);
                        const numVal = val ? Number(val) : null;
                        return (
                          <td key={sub.id} className="text-center py-2 px-1">
                            <input
                              type="number"
                              min={0}
                              max={20}
                              step={0.5}
                              value={val}
                              onChange={(e) => handleGradeChange(stu.id, sub.id, e.target.value)}
                              className={cn(
                                'w-16 px-2 py-1.5 text-center text-sm border rounded-lg focus:outline-none focus:ring-2 transition-all',
                                numVal != null
                                  ? gradeColor(numVal) + ' border-current'
                                  : 'border-slate-200 focus:ring-primary-500/20 focus:border-primary-500',
                                draftGrades[`${stu.id}-${sub.id}`] !== undefined && 'ring-2 ring-warning-400/50'
                              )}
                            />
                          </td>
                        );
                      })}
                      <td className="text-center py-2 px-2">
                        {avg != null ? (
                          <span className={cn('inline-block px-2 py-0.5 rounded-md text-xs font-semibold border', gradeColor(avg))}>
                            {avg.toFixed(1)}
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
        </Card>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="text-slate-400">Escala:</span>
        <Badge color="success">18-20 Excelente</Badge>
        <Badge color="primary">14-17 Aprobado</Badge>
        <Badge color="warning">10-13 Condicional</Badge>
        <Badge color="error">0-9 Reprobado</Badge>
      </div>
    </div>
  );
}
