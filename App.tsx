import { useState } from 'react';
import { Layout } from '@/components/layout/Layout';
import type { PageKey } from '@/components/layout/Sidebar';
import { Dashboard } from '@/pages/Dashboard';
import { StudentsPage } from '@/pages/StudentsPage';
import { GradesPage } from '@/pages/GradesPage';
import { PermitsPage } from '@/pages/PermitsPage';
import { AttendancePage } from '@/pages/AttendancePage';

import { AppointmentsPage } from '@/pages/AppointmentsPage';

const pageMeta: Record<PageKey, { title: string; subtitle: string }> = {
  dashboard: { title: 'Panel Principal', subtitle: 'Resumen general del sistema escolar' },
  students: { title: 'Estudiantes', subtitle: 'Gestión de fichas y datos personales' },
  grades: { title: 'Control Académico', subtitle: 'Calificaciones por lapsos y áreas' },
  permits: { title: 'Permisos Diarios', subtitle: 'Registro de permisos y autorizaciones' },
  attendance: { title: 'Asistencia y Salud', subtitle: 'Control de inasistencias y reposos médicos' },
  indiscipline: { title: 'Indisciplina', subtitle: 'Actas y eventos disciplinarios' },
  appointments: { title: 'Citas con Representantes', subtitle: 'Citaciones, historial y acuerdos' },
};

function App() {
  const [page, setPage] = useState<PageKey>('dashboard');
  const meta = pageMeta[page];

  return (
    <Layout
      current={page}
      onNavigate={setPage}
      title={meta.title}
      subtitle={meta.subtitle}
    >
      {page === 'dashboard' && <Dashboard onNavigate={setPage} />}
      {page === 'students' && <StudentsPage />}
      {page === 'grades' && <GradesPage />}
      {page === 'permits' && <PermitsPage />}
      {page === 'attendance' && <AttendancePage />}
      {page === 'indiscipline' && <AttendancePage initialTab="indiscipline" />}
      {page === 'appointments' && <AppointmentsPage />}
    </Layout>
  );
}

export default App;
