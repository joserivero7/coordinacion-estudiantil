import { cn } from '@/lib/utils';

interface BarChartProps {
  data: { label: string; value: number; color?: string }[];
  max?: number;
  unit?: string;
  className?: string;
}

export function BarChart({ data, max, unit, className }: BarChartProps) {
  const maxValue = max ?? Math.max(...data.map((d) => d.value), 1);
  const chartMax = Math.ceil(maxValue * 1.15);

  return (
    <div className={cn('flex items-end gap-2 h-48', className)}>
      {data.map((d, i) => {
        const heightPct = (d.value / chartMax) * 100;
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-2 min-w-0">
            <div className="flex-1 w-full flex flex-col justify-end relative group">
              <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-semibold text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity">
                {d.value}{unit}
              </span>
              <div
                className={cn('w-full rounded-t-lg transition-all duration-300 hover:opacity-80', d.color || 'bg-primary-500')}
                style={{ height: `${Math.max(heightPct, 2)}%` }}
              />
            </div>
            <span className="text-xs text-slate-500 truncate w-full text-center">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}
