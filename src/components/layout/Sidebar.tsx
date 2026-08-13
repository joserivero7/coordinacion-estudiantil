import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Clock,
  CalendarCheck,
  FileWarning,
  PhoneCall,
  X,
} from 'lucide-react';

export type PageKey =
  | 'dashboard'
  | 'students'
  | 'grades'
  | 'permits'
  | 'attendance'
  | 'indiscipline'
  | 'appointments';

interface NavItem {
  key: PageKey;
  label: string;
  icon: React.ReactNode;
  description: string;
}

const navItems: NavItem[] = [
  { key: 'dashboard', label: 'Panel Principal', icon: <LayoutDashboard className="w-5 h-5" />, description: 'Resumen general' },
  { key: 'students', label: 'Estudiantes', icon: <Users className="w-5 h-5" />, description: 'Fichas y datos personales' },
  { key: 'grades', label: 'Calificaciones', icon: <GraduationCap className="w-5 h-5" />, description: 'Control académico' },
  { key: 'permits', label: 'Permisos Diarios', icon: <Clock className="w-5 h-5" />, description: 'Servicio médico, baño, retiro' },
  { key: 'attendance', label: 'Asistencia y Salud', icon: <CalendarCheck className="w-5 h-5" />, description: 'Inasistencias y reposos' },
  { key: 'indiscipline', label: 'Indisciplina', icon: <FileWarning className="w-5 h-5" />, description: 'Actas de indisciplina' },
  { key: 'appointments', label: 'Citas con Representantes', icon: <PhoneCall className="w-5 h-5" />, description: 'Citaciones y acuerdos' },
];

interface SidebarProps {
  current: PageKey;
  onNavigate: (page: PageKey) => void;
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ current, onNavigate, open, onClose }: SidebarProps) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={cn(
          'fixed lg:sticky top-0 left-0 z-40 h-screen w-72 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-600 to-accent-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-md shadow-primary-600/20">
              CE
            </div>
            <div>
              <h1 className="font-bold text-slate-900 text-sm leading-tight">Coordinación Escolar</h1>
              <p className="text-xs text-slate-400">Control Estudiantil</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-2 text-slate-400 hover:bg-slate-100 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 overflow-y-auto">
          <p className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">Módulos</p>
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => {
                onNavigate(item.key);
                onClose();
              }}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 mb-0.5',
                current === item.key
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              )}
            >
              <span className={cn(
                'flex-shrink-0',
                current === item.key ? 'text-primary-600' : 'text-slate-400'
              )}>
                {item.icon}
              </span>
              <div className="text-left flex-1 min-w-0">
                <p className="truncate">{item.label}</p>
                <p className={cn(
                  'text-xs truncate',
                  current === item.key ? 'text-primary-400' : 'text-slate-400'
                )}>
                  {item.description}
                </p>
              </div>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="flex items-center gap-3 p-2">
            <div className="w-9 h-9 bg-slate-100 rounded-full flex items-center justify-center text-slate-500 font-semibold text-sm">
              PE
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-700 truncate">Personal Escolar</p>
              <p className="text-xs text-slate-400">Docente / Directivo</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
