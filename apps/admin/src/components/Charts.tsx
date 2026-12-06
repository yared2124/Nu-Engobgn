'use client';

import React from 'react';
import { colors } from '@/theme/colors';

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export function BookingDonutChart({ slices, total }: { slices: DonutSlice[]; total: number }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
        <svg viewBox="0 0 120 120" className="h-36 w-36 -rotate-90">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={colors.subtle}
            strokeWidth="16"
          />
          {total > 0 &&
            slices
              .filter((s) => s.value > 0)
              .map((slice) => {
                const dash = (slice.value / total) * circumference;
                const currentOffset = offset;
                offset += dash;
                return (
                  <circle
                    key={slice.label}
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth="16"
                    strokeDasharray={`${dash} ${circumference - dash}`}
                    strokeDashoffset={-currentOffset}
                  />
                );
              })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold text-ink">{total}</span>
          <span className="text-[11px] font-medium text-muted">Requests</span>
        </div>
      </div>

      <div className="grid w-full grid-cols-2 gap-x-4 gap-y-2 text-xs">
        {slices.map((s) => {
          const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
          return (
            <div key={s.label} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 truncate">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                <span className="truncate text-muted">{s.label}</span>
              </div>
              <span className="font-semibold text-ink">
                {s.value} <span className="font-normal text-hint">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface TrendPoint {
  label: string;
  requests: number;
}

export function WeeklyTrendChart({ points }: { points: TrendPoint[] }) {
  const width = 320;
  const height = 136;
  const padX = 16;
  const padY = 16;
  const maxVal = Math.max(...points.map((p) => p.requests), 1);

  const coords = points.map((p, i) => {
    const x = padX + (i / Math.max(points.length - 1, 1)) * (width - padX * 2);
    const y = height - padY - (p.requests / maxVal) * (height - padY * 2);
    return { x, y, ...p };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1]!.x} ${height - padY} L ${coords[0]!.x} ${height - padY} Z`
      : '';

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-36 w-full overflow-visible">
        <defs>
          <linearGradient id="nuWeeklyTrendGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.primary} stopOpacity="0.22" />
            <stop offset="100%" stopColor={colors.primary} stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = height - padY - ratio * (height - padY * 2);
          return (
            <line
              key={ratio}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke={colors.border}
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          );
        })}
        {areaPath && <path d={areaPath} fill="url(#nuWeeklyTrendGrad)" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={colors.primary}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {coords.map((c) => (
          <g key={c.label}>
            <circle cx={c.x} cy={c.y} r="3.5" fill={colors.surface} stroke={colors.primary} strokeWidth="2" />
          </g>
        ))}
      </svg>
      <div className="mt-1 flex justify-between px-2 text-[11px] font-medium text-muted">
        {points.map((p) => (
          <span key={p.label}>{p.label}</span>
        ))}
      </div>
    </div>
  );
}

