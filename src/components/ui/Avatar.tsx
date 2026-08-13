import { cn, initials } from '@/lib/utils';

interface AvatarProps {
  src?: string | null;
  first: string;
  last: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizes = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
  xl: 'w-20 h-20 text-2xl',
};

export function Avatar({ src, first, last, size = 'md', className }: AvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={`${first} ${last}`}
        className={cn('rounded-full object-cover border border-slate-200', sizes[size], className)}
      />
    );
  }
  return (
    <div
      className={cn(
        'rounded-full bg-gradient-to-br from-primary-500 to-accent-500 text-white font-semibold flex items-center justify-center',
        sizes[size],
        className
      )}
    >
      {initials(first, last)}
    </div>
  );
}
