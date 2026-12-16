'use client';

import React, { useState } from 'react';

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
