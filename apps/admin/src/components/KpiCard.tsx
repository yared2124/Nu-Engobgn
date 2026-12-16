import React from 'react';

export function KpiCard({
  label,
  value,
  sublabel,
  icon,
  tone = 'default',
  featured = false,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
  tone?: 'default' | 'warning' | 'success';
  featured?: boolean;
}) {
  const iconWrapClass = featured
    ? 'bg-brand-500 text-white shadow-sm'
    : tone === 'warning'
      ? 'bg-accent-50 text-accent-700'
      : tone === 'success'
        ? 'bg-mint-50 text-mint-700'
        : 'bg-subtle text-ink';

  const subClass =
    tone === 'warning'
      ? 'text-accent-700 font-medium'
      : tone === 'success'
        ? 'text-mint-700 font-medium'
        : 'text-hint';

  return (
    <div className="flex flex-col justify-between rounded-[20px] border border-line bg-surface p-5 shadow-card transition hover:border-brand-300/60">
      <div className="flex items-center justify-between gap-2">
        <span className={`flex h-9 w-9 items-center justify-center rounded-full ${iconWrapClass}`}>
          {icon}
        </span>
        {tone === 'warning' && (
          <span className="rounded-full bg-accent-50 px-2 py-0.5 text-[10px] font-semibold text-accent-700">
            SLA Alert
          </span>
        )}
      </div>
      <div className="mt-5">
        <div className="text-[26px] font-semibold leading-none tracking-tight tabular-nums text-ink">
          {value}
        </div>
        <div className="mt-2 text-[13px] font-medium text-muted">{label}</div>
        {sublabel && <div className={`mt-1 text-[11px] ${subClass}`}>{sublabel}</div>}
      </div>
    </div>
  );
}
