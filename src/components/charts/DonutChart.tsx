import { cn } from '@/lib/utils';

interface DonutChartProps {
  data: { label: string; value: number; color: string }[];
  className?: string;
  centerLabel?: string;
  centerValue?: string | number;
}

export function DonutChart({ data, className, centerLabel, centerValue }: DonutChartProps) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className={cn('flex items-center gap-6', className)}>
      <div className="relative flex-shrink-0">
        <svg viewBox="0 0 100 100" className="w-32 h-32 -rotate-90">
          <circle cx="50" cy="50" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="12" />
          {total > 0 &&
            data.map((d, i) => {
              const dash = (d.value / total) * circumference;
              const circle = (
                <circle
                  key={i}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={d.color}
                  strokeWidth="12"
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-offset}
                  className="transition-all duration-500"
                />
              );
              offset += dash;
              return circle;
            })}
        </svg>
        {(centerLabel || centerValue) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {centerValue && <span className="text-xl font-bold text-slate-900">{centerValue}</span>}
            {centerLabel && <span className="text-xs text-slate-400">{centerLabel}</span>}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} />
            <span className="text-sm text-slate-600">{d.label}</span>
            <span className="text-sm font-semibold text-slate-900 ml-auto">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
