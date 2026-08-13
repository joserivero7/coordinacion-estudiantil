import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import { YEARS, SECTIONS } from '@/lib/constants';
import { blobToDataUrl, cn } from '@/lib/utils';
import { Upload, X, Heart } from 'lucide-react';
import type { Student } from '@/lib/types';

interface StudentFormProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: Partial<Student>) => Promise<void>;
  student?: Student | null;
}

const emptyForm: Partial<Student> = {
  photo_url: null,
  first_name: '',
  last_name: '',
  cedula: '',
  school_year: 1,
  section: 'A',
  active: true,
};

export function StudentForm({ open, onClose, onSave, student }: StudentFormProps) {
  const [form, setForm] = useState<Partial<Student>>(student ?? emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(student?.photo_url ?? null);
  const isEdit = !!student;

  const update = (field: keyof Student, value: unknown) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      setError('La foto no debe exceder 2 MB.');
      return;
    }
    const dataUrl = await blobToDataUrl(file);
    setPhotoPreview(dataUrl);
    update('photo_url', dataUrl);
  };

  const handleSubmit = async () => {
    if (!form.first_name?.trim() || !form.last_name?.trim() || !form.cedula?.trim()) {
      setError('Nombre, apellido y cédula son obligatorios.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el estudiante.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Editar Estudiante' : 'Nuevo Estudiante'}
      description="Complete la ficha con los datos personales, de salud y representantes."
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving ? 'Guardando...' : isEdit ? 'Guardar Cambios' : 'Registrar Estudiante'}
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        {error && (
          <div className="p-3 bg-error-50 border border-error-200 rounded-xl text-sm text-error-700">
            {error}
          </div>
        )}

        {/* Photo */}
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar
              src={photoPreview}
              first={form.first_name || ''}
              last={form.last_name || ''}
              size="xl"
            />
            {photoPreview && (
              <button
                onClick={() => {
                  setPhotoPreview(null);
                  update('photo_url', null);
                }}
                className="absolute -top-1 -right-1 p-1 bg-error-500 text-white rounded-full hover:bg-error-600"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
          <div>
            <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-200 cursor-pointer transition-colors">
              <Upload className="w-4 h-4" />
              Subir fotografía
              <input type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
            </label>
            <p className="mt-1.5 text-xs text-slate-400">JPG o PNG, máximo 2 MB</p>
          </div>
        </div>

        {/* Personal Data */}
        <FormSection title="Datos Personales">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Nombre *"
              value={form.first_name ?? ''}
              onChange={(e) => update('first_name', e.target.value)}
              placeholder="Ej: María José"
            />
            <Input
              label="Apellido *"
              value={form.last_name ?? ''}
              onChange={(e) => update('last_name', e.target.value)}
              placeholder="Ej: Pérez Gómez"
            />
            <Input
              label="Cédula de Identidad *"
              value={form.cedula ?? ''}
              onChange={(e) => update('cedula', e.target.value)}
              placeholder="Ej: V-12.345.678"
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Año *"
                value={String(form.school_year ?? 1)}
                onChange={(e) => update('school_year', Number(e.target.value))}
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>{y}° Año</option>
                ))}
              </Select>
              <Select
                label="Sección *"
                value={form.section ?? 'A'}
                onChange={(e) => update('section', e.target.value)}
              >
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>Sección {s}</option>
                ))}
              </Select>
            </div>
          </div>
        </FormSection>

        {/* Health */}
        <FormSection title="Información de Salud" icon={<Heart className="w-4 h-4 text-error-500" />}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Alergias"
              value={form.health_allergies ?? ''}
              onChange={(e) => update('health_allergies', e.target.value)}
              placeholder="Ej: Penicilina, maní"
            />
            <Input
              label="Problemas físicos"
              value={form.health_physical_problems ?? ''}
              onChange={(e) => update('health_physical_problems', e.target.value)}
              placeholder="Ej: Asma, escoliosis"
            />
            <Input
              label="Limitaciones"
              value={form.health_limitations ?? ''}
              onChange={(e) => update('health_limitations', e.target.value)}
              placeholder="Ej: No puede correr"
            />
            <Input
              label="Problemas visuales"
              value={form.health_visual_problems ?? ''}
              onChange={(e) => update('health_visual_problems', e.target.value)}
              placeholder="Ej: Miopía, uso de lentes"
            />
          </div>
          <Textarea
            label="Condiciones específicas (TDAH, TEA, otras)"
            value={form.health_conditions ?? ''}
            onChange={(e) => update('health_conditions', e.target.value)}
            placeholder="Describa cualquier condición que requiera atención especial..."
            rows={3}
          />
        </FormSection>

        {/* Representatives */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <FormSection title="Representante Principal">
            <div className="space-y-3">
              <Input label="Nombre completo" value={form.rep1_name ?? ''} onChange={(e) => update('rep1_name', e.target.value)} placeholder="Nombre y apellido" />
              <Input label="Cédula" value={form.rep1_cedula ?? ''} onChange={(e) => update('rep1_cedula', e.target.value)} placeholder="V-XX.XXX.XXX" />
              <Input label="Dirección de habitación" value={form.rep1_address ?? ''} onChange={(e) => update('rep1_address', e.target.value)} placeholder="Dirección completa" />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Teléfono celular" value={form.rep1_phone ?? ''} onChange={(e) => update('rep1_phone', e.target.value)} placeholder="04XX-XXX-XXXX" />
                <Input label="Correo electrónico" type="email" value={form.rep1_email ?? ''} onChange={(e) => update('rep1_email', e.target.value)} placeholder="correo@ejemplo.com" />
              </div>
            </div>
          </FormSection>

          <FormSection title="Representante Secundario">
            <div className="space-y-3">
              <Input label="Nombre completo" value={form.rep2_name ?? ''} onChange={(e) => update('rep2_name', e.target.value)} placeholder="Nombre y apellido" />
              <Input label="Cédula" value={form.rep2_cedula ?? ''} onChange={(e) => update('rep2_cedula', e.target.value)} placeholder="V-XX.XXX.XXX" />
              <Input label="Dirección" value={form.rep2_address ?? ''} onChange={(e) => update('rep2_address', e.target.value)} placeholder="Dirección completa" />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Teléfono" value={form.rep2_phone ?? ''} onChange={(e) => update('rep2_phone', e.target.value)} placeholder="04XX-XXX-XXXX" />
                <Input label="Correo electrónico" type="email" value={form.rep2_email ?? ''} onChange={(e) => update('rep2_email', e.target.value)} placeholder="correo@ejemplo.com" />
              </div>
            </div>
          </FormSection>
        </div>

        {/* Authorized pickup */}
        <FormSection title="Persona Autorizada para Retirar al Estudiante">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Nombre completo" value={form.authorized_name ?? ''} onChange={(e) => update('authorized_name', e.target.value)} placeholder="Nombre y apellido" />
            <Input label="Cédula" value={form.authorized_cedula ?? ''} onChange={(e) => update('authorized_cedula', e.target.value)} placeholder="V-XX.XXX.XXX" />
            <Input label="Teléfono" value={form.authorized_phone ?? ''} onChange={(e) => update('authorized_phone', e.target.value)} placeholder="04XX-XXX-XXXX" />
            <Input label="Relación con el estudiante" value={form.authorized_relation ?? ''} onChange={(e) => update('authorized_relation', e.target.value)} placeholder="Ej: Abuela, Tío" />
          </div>
        </FormSection>

        {/* Active toggle */}
        <label className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl cursor-pointer">
          <input
            type="checkbox"
            checked={form.active ?? true}
            onChange={(e) => update('active', e.target.checked)}
            className="w-5 h-5 rounded text-primary-600 focus:ring-primary-500/20"
          />
          <div>
            <p className="text-sm font-medium text-slate-700">Estudiante activo</p>
            <p className="text-xs text-slate-400">Desmarcar para desincorporación lógica</p>
          </div>
        </label>
      </div>
    </Modal>
  );
}

function FormSection({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-3">
        {icon}
        {title}
      </h3>
      {children}
    </div>
  );
}
