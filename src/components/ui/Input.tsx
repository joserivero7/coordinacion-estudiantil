import { cn } from '@/lib/utils';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, className, id, ...props }: InputProps) {
  const inputId = id || props.name;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          'px-4 py-2.5 text-sm text-slate-900 bg-white border rounded-xl transition-all duration-150 placeholder:text-slate-400 focus:outline-none focus:ring-2',
          error
            ? 'border-error-300 focus:ring-error-500/20 focus:border-error-500'
            : 'border-slate-300 focus:ring-primary-500/20 focus:border-primary-500',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-error-600">{error}</p>}
      {hint && !error && <p className="text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  children: React.ReactNode;
}

export function Select({ label, error, className, id, children, ...props }: SelectProps) {
  const selectId = id || props.name;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={selectId} className="text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={cn(
          'px-4 py-2.5 text-sm text-slate-900 bg-white border rounded-xl transition-all duration-150 focus:outline-none focus:ring-2',
          error
            ? 'border-error-300 focus:ring-error-500/20 focus:border-error-500'
            : 'border-slate-300 focus:ring-primary-500/20 focus:border-primary-500',
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-error-600">{error}</p>}
    </div>
  );
}

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export function Textarea({ label, error, className, id, ...props }: TextareaProps) {
  const textareaId = id || props.name;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={textareaId} className="text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        className={cn(
          'px-4 py-2.5 text-sm text-slate-900 bg-white border rounded-xl transition-all duration-150 placeholder:text-slate-400 focus:outline-none focus:ring-2 resize-none',
          error
            ? 'border-error-300 focus:ring-error-500/20 focus:border-error-500'
            : 'border-slate-300 focus:ring-primary-500/20 focus:border-primary-500',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-error-600">{error}</p>}
    </div>
  );
}
