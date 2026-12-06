import React from 'react';

export function KpiCard({
  label,
  value,
  sublabel,
  icon,
  tone = 'default',
}: {
  label: string;
  value: string | number;
  sublabel: string;
  icon: React.ReactNode;
  tone?: 'default' | 'warning' | 'success';
}) {
  const valueClass =
    tone === 'warning'
      ? 'text-accent-700'
      : tone === 'success'
        ? 'text-brand-600'
        : 'text-ink';
  const subClass = tone === 'warning' ? 'text-accent-700 font-medium' : 'text-muted';

  return (
    <div className="rounded-xl border border-line bg-surface p-4 shadow-card transition hover:border-hint">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-subtle text-navy-700">
          {icon}
        </span>
      </div>
      <div className={`mt-2 text-2xl font-bold tracking-tight ${valueClass}`}>{value}</div>
      <div className={`mt-1 text-xs ${subClass}`}>{sublabel}</div>
    </div>
  );
}

