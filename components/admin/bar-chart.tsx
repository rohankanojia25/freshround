"use client";

import { useId, useState } from "react";
import type { DayPoint } from "@/lib/adminTypes";

const W = 560;
const H = 200;
const PAD = { top: 12, right: 8, bottom: 26, left: 32 };

function niceMax(max: number): number {
  if (max <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => max / s <= 4) ?? pow * 10;
  return Math.ceil(max / step) * step;
}

function label(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

/** Single-series daily bar chart with a hover tooltip and a table fallback. */
export function BarChart({
  title,
  data,
  unit,
}: {
  title: string;
  data: DayPoint[];
  unit: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const tableId = useId();
  const total = data.reduce((s, d) => s + d.count, 0);
  const max = niceMax(Math.max(...data.map((d) => d.count), 0));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const slot = innerW / data.length;
  const barW = Math.max(3, slot - 2); // 2px gap between bars
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH;
  const ticks = [0, max / 2, max];
  const active = hover !== null ? data[hover] : null;

  return (
    <figure className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="font-semibold text-[var(--ink)]">{title}</span>
        <span className="text-[0.85rem] text-[var(--muted)]">
          <span className="font-heading text-[1.35rem] text-[var(--ink)]">{total}</span> in 30 days
        </span>
      </figcaption>

      <div className="relative mt-3">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full"
          role="img"
          aria-label={`${title}: ${total} ${unit} in the last 30 days`}
          aria-describedby={tableId}
          onMouseLeave={() => setHover(null)}
        >
          {/* recessive grid */}
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={PAD.left}
                x2={W - PAD.right}
                y1={y(t)}
                y2={y(t)}
                stroke="var(--border)"
                strokeWidth={1}
              />
              <text
                x={PAD.left - 6}
                y={y(t) + 4}
                textAnchor="end"
                fontSize="13"
                fill="var(--muted)"
              >
                {Number.isInteger(t) ? t : t.toFixed(1)}
              </text>
            </g>
          ))}

          {data.map((d, i) => {
            const x = PAD.left + i * slot + (slot - barW) / 2;
            const h = Math.max(0, PAD.top + innerH - y(d.count));
            const r = Math.min(4, barW / 2, h);
            const top = PAD.top + innerH - h;
            return (
              <g key={d.date}>
                {h > 0 && (
                  <path
                    d={`M${x},${PAD.top + innerH} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${PAD.top + innerH} Z`}
                    fill="var(--sprout)"
                    opacity={hover === null || hover === i ? 1 : 0.45}
                  />
                )}
                {/* hit target larger than the bar */}
                <rect
                  x={PAD.left + i * slot}
                  y={PAD.top}
                  width={slot}
                  height={innerH}
                  fill="transparent"
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  tabIndex={-1}
                />
              </g>
            );
          })}

          {/* x labels: first, middle, last */}
          {[0, Math.floor(data.length / 2), data.length - 1].map((i) =>
            data[i] ? (
              <text
                key={i}
                x={PAD.left + i * slot + slot / 2}
                y={H - 6}
                textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"}
                fontSize="13"
                fill="var(--muted)"
              >
                {label(data[i].date)}
              </text>
            ) : null
          )}
        </svg>

        {active && hover !== null && (
          <div
            className="pointer-events-none absolute top-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[0.82rem] shadow-[var(--shadow-card)]"
            style={{
              left: `${((PAD.left + hover * slot + slot / 2) / W) * 100}%`,
              transform: `translateX(${hover > data.length * 0.7 ? "-100%" : "-50%"})`,
            }}
          >
            <span className="text-[var(--muted)]">{label(active.date)}</span>{" "}
            <span className="font-semibold text-[var(--ink)]">
              {active.count} {unit}
            </span>
          </div>
        )}
      </div>

      <details className="mt-2 text-[0.82rem] text-[var(--muted)]">
        <summary className="cursor-pointer">View as table</summary>
        <table id={tableId} className="mt-2 w-full">
          <thead>
            <tr className="text-left">
              <th className="py-1 font-medium">Day</th>
              <th className="py-1 text-right font-medium">{unit}</th>
            </tr>
          </thead>
          <tbody>
            {data
              .filter((d) => d.count > 0)
              .map((d) => (
                <tr key={d.date}>
                  <td className="py-0.5">{label(d.date)}</td>
                  <td className="py-0.5 text-right text-[var(--ink)]">{d.count}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
