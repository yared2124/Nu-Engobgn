'use client';

import React, { useState } from 'react';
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
    <div className="flex flex-col items-center gap-6 py-2 sm:flex-row">
      <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
        <svg viewBox="0 0 120 120" className="h-40 w-40 -rotate-90">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            className="stroke-subtle"
            strokeWidth="15"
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
                    strokeWidth="15"
                    strokeDasharray={`${dash} ${circumference - dash}`}
                    strokeDashoffset={-currentOffset}
                  />
                );
              })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-semibold text-ink">{total}</span>
          <span className="text-[11px] font-medium text-hint">Requests</span>
        </div>
      </div>

      <div className="grid w-full grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
        {slices.map((s) => {
          const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
          return (
            <div
              key={s.label}
              className="flex items-center justify-between gap-2 rounded-xl border border-line bg-subtle/40 px-3 py-2"
            >
              <div className="flex items-center gap-2 truncate">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                <span className="truncate font-medium text-muted">{s.label}</span>
              </div>
              <span className="font-semibold tabular-nums text-ink">
                {s.value} <span className="font-normal text-hint">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface ColumnPoint {
  label: string;
  value: number;
  formatted?: string;
  tint?: 'neutral' | 'mint' | 'sky';
}

export function PastelColumnChart({
  points,
  defaultActiveIndex = 3,
  yTicks,
}: {
  points: ColumnPoint[];
  defaultActiveIndex?: number;
  yTicks?: string[];
}) {
  const [activeIndex, setActiveIndex] = useState(
    Math.min(defaultActiveIndex, Math.max(points.length - 1, 0)),
  );
  const maxVal = Math.max(...points.map((p) => p.value), 1);
  const ticks = yTicks ?? [
    `${Math.ceil(maxVal)}`,
    `${Math.ceil(maxVal * 0.75)}`,
    `${Math.ceil(maxVal * 0.5)}`,
    `${Math.ceil(maxVal * 0.25)}`,
    '0',
  ];

  return (
    <div className="flex items-stretch gap-3 pt-1">
      {/* Y-axis scale */}
      <div className="hidden flex-col justify-between pb-1 pt-2 text-[11px] font-medium tabular-nums text-hint sm:flex">
        {ticks.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>

      {/* Column tracks */}
      <div className="grid flex-1 grid-cols-7 gap-2 sm:gap-3">
        {points.map((point, idx) => {
          const isActive = idx === activeIndex;
          const pct = Math.max(18, Math.round((point.value / maxVal) * 100));
          const trackHeight = Math.min(100, Math.max(58, pct + 18));

          const fillClass = isActive
            ? 'bg-skyBrand-300 bg-hatch'
            : point.tint === 'mint'
              ? 'bg-mint-50'
              : 'bg-subtle';

          const pillClass = isActive
            ? 'bg-brand-500 text-white shadow-sm'
            : point.tint === 'mint'
              ? 'bg-mint-50 text-mint-700'
              : 'bg-subtle text-muted';

          return (
            <button
              key={point.label}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className="group flex h-[206px] flex-col items-center justify-end focus:outline-none"
              aria-pressed={isActive}
            >
              {/* Floating capsule label + value */}
              <div className="mb-1.5 flex flex-col items-center gap-1">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${pillClass}`}
                >
                  {point.label}
                </span>
                <span
                  className={`text-[11px] font-semibold tabular-nums transition ${
                    isActive ? 'text-ink' : 'text-muted group-hover:text-ink'
                  }`}
                >
                  {point.formatted ?? point.value}
                </span>
              </div>

              {/* Rounded track container */}
              <div
                className="relative flex w-full items-end overflow-hidden rounded-2xl bg-subtle/75 transition-all"
                style={{ height: `${Math.round(trackHeight * 1.4)}px` }}
              >
                <div
                  className={`w-full rounded-2xl transition-all duration-300 ${fillClass}`}
                  style={{ height: isActive ? `${Math.max(46, Math.round(pct * 0.8))}%` : '100%' }}
                />
              </div>
            </button>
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
            <stop offset="0%" stopColor={colors.skyStrong} stopOpacity="0.22" />
            <stop offset="100%" stopColor={colors.skyStrong} stopOpacity="0.01" />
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
              className="stroke-line"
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
