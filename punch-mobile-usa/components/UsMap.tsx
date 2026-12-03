"use client";

import { memo, useId } from "react";
import data from "@/lib/us-map.json";
import { TIER_LABEL, type Tier } from "@/lib/zip";
import styles from "./UsMap.module.css";

type MapData = {
  w: number;
  h: number;
  dots: Record<string, [number, number][]>;
  meta: Record<string, { name: string; c: [number, number] | null }>;
};

const MAP = data as unknown as MapData;
const R = 3.5;
/** Signal radius around the ping, in map units — makes small states read as lit too. */
const HALO = 95;
const ALL_DOTS: { st: string; x: number; y: number }[] = Object.entries(MAP.dots).flatMap(([st, pts]) =>
  pts.map(([x, y]) => ({ st, x, y })),
);

/** Major metros, pre-projected into the map's Albers USA space (975 × 610). */
const CITY: Record<string, [number, number]> = {
  SEA: [97.7, 46.2], SF: [34.8, 261.5], LA: [86.9, 363.2], PHX: [197.3, 399.7], SLC: [228.5, 235.3],
  DEN: [342.9, 273.9], DAL: [482.9, 440.5], HOU: [510.4, 509.2], MSP: [541.8, 161], STL: [599.8, 303.5],
  CHI: [638.2, 226.1], ATL: [714.9, 405.1], MIA: [822.8, 572.6], DC: [827.4, 267.5], NYC: [869.8, 215.8],
  BOS: [908.7, 167.1],
};

const LINKS: [string, string][] = [
  ["SEA", "SF"], ["SF", "LA"], ["LA", "PHX"], ["SEA", "SLC"], ["SLC", "DEN"], ["PHX", "DEN"],
  ["DEN", "CHI"], ["DEN", "DAL"], ["DAL", "HOU"], ["DAL", "ATL"], ["MSP", "CHI"], ["CHI", "STL"],
  ["STL", "ATL"], ["CHI", "NYC"], ["ATL", "MIA"], ["ATL", "DC"], ["DC", "NYC"], ["NYC", "BOS"],
];

/** Quadratic arcs that bow upward, like flight paths. */
const ARCS = LINKS.map(([a, b], i) => {
  const [x0, y0] = CITY[a];
  const [x1, y1] = CITY[b];
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const d = Math.hypot(x1 - x0, y1 - y0);
  let nx = -(y1 - y0) / d;
  let ny = (x1 - x0) / d;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const k = d * 0.22;
  const cx = mx + nx * k;
  const cy = my + ny * k;
  return {
    id: `${a}-${b}`,
    d: `M${x0} ${y0} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x1} ${y1}`,
    dur: 2.6 + ((i * 7) % 5) * 0.55,
    delay: 1.4 + ((i * 3) % 7) * 0.45,
  };
});

/** Every dot in the country, dim. Rendered once and memoised: ~2,700 circles. */
const BaseDots = memo(function BaseDots({ mask }: { mask: string }) {
  return (
    <g className={styles.base} mask={`url(#${mask})`}>
      {Object.values(MAP.dots).flatMap((pts) =>
        pts.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={R} />),
      )}
    </g>
  );
});

const Network = memo(function Network() {
  return (
    <g className={styles.network} aria-hidden="true">
      {ARCS.map((a) => (
        <g key={a.id}>
          <path d={a.d} className={styles.arcTrack} />
          <path
            d={a.d}
            pathLength={100}
            className={styles.arcPulse}
            style={{ animationDuration: `${a.dur}s`, animationDelay: `${a.delay}s` }}
          />
        </g>
      ))}
      {Object.entries(CITY).map(([k, [x, y]], i) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <circle r={9} className={styles.nodeRing} style={{ animationDelay: `${1.2 + (i % 8) * 0.35}s` }} />
          <circle r={3.2} className={styles.node} style={{ animationDelay: `${0.9 + i * 0.05}s` }} />
        </g>
      ))}
    </g>
  );
});

/**
 * Dot-matrix map of the US. It draws itself in on load, runs a live network of
 * arcs between metros while idle, and lights a state from its centre outward when
 * you pass `state`. The tier only changes the colour — dots are the state's real outline.
 */
export function UsMap({
  state,
  tier,
  caption,
  sweep = true,
  network = true,
}: {
  state?: string | null;
  tier?: Tier | null;
  caption?: string;
  /** Idle scanning line while nothing is selected. */
  sweep?: boolean;
  /** Animated arcs between metros. */
  network?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const maskId = `reveal-${uid}`;
  const gradId = `wipe-${uid}`;
  const pts = state ? MAP.dots[state] : undefined;
  const center = state ? MAP.meta[state]?.c : null;
  const name = state ? MAP.meta[state]?.name : null;

  return (
    <figure className={styles.map} data-tier={tier ?? "none"} data-lit={Boolean(center)}>
      <svg
        viewBox={`0 0 ${MAP.w} ${MAP.h}`}
        role="img"
        aria-label={
          name && tier
            ? `Map of the United States with ${name} highlighted: ${TIER_LABEL[tier]} estimated.`
            : "Dot map of the United States."
        }
      >
        <defs>
          <linearGradient id={gradId} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="white" />
            <stop offset="0.9" stopColor="white" />
            <stop offset="1" stopColor="black" />
          </linearGradient>
          <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={MAP.w} height={MAP.h}>
            <rect className={styles.wipe} x={0} y={-20} width={1200} height={MAP.h + 40} fill={`url(#${gradId})`} />
          </mask>
        </defs>

        <BaseDots mask={maskId} />
        {network ? <Network /> : null}

        {center ? (
          <g className={styles.halo} key={`h-${state}`}>
            {ALL_DOTS.filter((d) => d.st !== state && Math.hypot(d.x - center[0], d.y - center[1]) < HALO).map((d) => {
              const dist = Math.hypot(d.x - center[0], d.y - center[1]);
              return (
                <circle
                  key={`${d.x}-${d.y}`}
                  cx={d.x}
                  cy={d.y}
                  r={R}
                  style={{
                    opacity: Number((0.75 * (1 - dist / HALO)).toFixed(2)),
                    animationDelay: `${Math.round(dist * 2.2)}ms`,
                  }}
                />
              );
            })}
          </g>
        ) : null}
        {pts && center ? (
          <g className={styles.lit} key={state ?? ""}>
            {pts.map(([x, y]) => (
              <circle
                key={`${x}-${y}`}
                cx={x}
                cy={y}
                r={R}
                style={{ animationDelay: `${Math.round(Math.hypot(x - center[0], y - center[1]) * 2.2)}ms` }}
              />
            ))}
          </g>
        ) : null}
        {center ? (
          <g className={styles.ping} transform={`translate(${center[0]} ${center[1]})`} key={`p-${state}`}>
            <circle r={14} className={styles.ring} />
            <circle r={14} className={`${styles.ring} ${styles.ring2}`} />
            <circle r={6} className={styles.core} />
          </g>
        ) : sweep ? (
          <rect className={styles.sweep} x={0} y={0} width={2} height={MAP.h} />
        ) : null}
      </svg>
      {caption ? <figcaption className={styles.caption}>{caption}</figcaption> : null}
    </figure>
  );
}
