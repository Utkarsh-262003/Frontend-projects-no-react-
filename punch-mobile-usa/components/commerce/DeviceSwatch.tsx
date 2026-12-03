"use client";

import { useId } from "react";
import type { Phone } from "@/lib/data";
import styles from "./DeviceSwatch.module.css";

type Lens = { x: number; y: number; r: number };

/**
 * Camera layout per brand. Purely a silhouette cue so the catalogue doesn’t read
 * as six identical slabs; it makes no claim about the camera hardware.
 */
const CAMERA: Record<Phone["brand"], { plate?: { x: number; y: number; w: number; h: number; r: number }; lenses: Lens[]; flash: { x: number; y: number } }> = {
  Apple: {
    plate: { x: 18, y: 16, w: 28, h: 52, r: 14 },
    lenses: [
      { x: 32, y: 30, r: 9 },
      { x: 32, y: 54, r: 9 },
    ],
    flash: { x: 55, y: 24 },
  },
  Samsung: {
    lenses: [
      { x: 31, y: 28, r: 8.5 },
      { x: 31, y: 50, r: 8.5 },
      { x: 31, y: 72, r: 8.5 },
    ],
    flash: { x: 50, y: 28 },
  },
  Google: {
    plate: { x: 16, y: 18, w: 60, h: 26, r: 13 },
    lenses: [
      { x: 31, y: 31, r: 8 },
      { x: 56, y: 31, r: 8 },
    ],
    flash: { x: 88, y: 31 },
  },
  Motorola: {
    plate: { x: 16, y: 16, w: 50, h: 50, r: 13 },
    lenses: [
      { x: 32, y: 33, r: 10.5 },
      { x: 53, y: 29, r: 6 },
    ],
    flash: { x: 53, y: 50 },
  },
};

/**
 * Flat product silhouette (back of the phone) filled with the chosen colour.
 * The fill transitions, so swapping colours reads as a recolour rather than a new image.
 */
export function DeviceSwatch({
  brand,
  hex,
  label,
  className,
}: {
  brand: Phone["brand"];
  /** Product colour from lib/data. */
  hex: string;
  /** Accessible name, e.g. "iPhone 16 in Teal". Omit when the swatch is decorative. */
  label?: string;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const cam = CAMERA[brand];

  return (
    <svg
      viewBox="0 0 128 240"
      className={`${styles.swatch} ${className ?? ""}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <defs>
        <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className={styles.sheenHi} />
          <stop offset="0.42" className={styles.sheenMid} />
          <stop offset="1" className={styles.sheenLo} />
        </linearGradient>
      </defs>

      <rect className={styles.body} x="6" y="4" width="116" height="232" rx="22" style={{ fill: hex }} />
      <rect x="6" y="4" width="116" height="232" rx="22" fill={`url(#${uid}-sheen)`} />
      <rect className={styles.edge} x="6.5" y="4.5" width="115" height="231" rx="21.5" />

      {cam.plate ? (
        <rect
          className={styles.plate}
          x={cam.plate.x}
          y={cam.plate.y}
          width={cam.plate.w}
          height={cam.plate.h}
          rx={cam.plate.r}
        />
      ) : null}
      {cam.lenses.map((l) => (
        <g key={`${l.x}-${l.y}`}>
          <circle className={styles.ring} cx={l.x} cy={l.y} r={l.r} />
          <circle className={styles.glass} cx={l.x} cy={l.y} r={l.r * 0.6} />
          <circle className={styles.glint} cx={l.x - l.r * 0.22} cy={l.y - l.r * 0.22} r={l.r * 0.16} />
        </g>
      ))}
      <circle className={styles.flash} cx={cam.flash.x} cy={cam.flash.y} r="2.8" />
    </svg>
  );
}
