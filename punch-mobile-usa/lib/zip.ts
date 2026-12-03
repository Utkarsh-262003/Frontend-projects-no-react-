/**
 * ZIP → state lookup and a DEMO coverage estimate.
 *
 * The state comes from the USPS 3-digit ZIP prefix ranges, so it is real.
 * The coverage tier is NOT real: it is derived from a hash of the ZIP so the
 * preview behaves consistently. Swap `estimateCoverage` for the carrier's
 * coverage API before launch.
 */
import map from "./us-map.json";

export type Tier = "5g-plus" | "5g" | "lte";

export const TIER_LABEL: Record<Tier, string> = {
  "5g-plus": "5G Ultra",
  "5g": "5G",
  lte: "4G LTE",
};

export const TIER_DETAIL: Record<Tier, string> = {
  "5g-plus": "Our fastest band. Expect quick downloads and smooth video, indoors and out.",
  "5g": "Solid 5G across the area. Indoor signal can vary by building.",
  lte: "Reliable 4G LTE. Calls, texts and everyday data work as expected.",
};

type Range = [from: number, to: number, state: string];

// USPS 3-digit ZIP prefix → state (contiguous ranges, approximate at a few edges).
const RANGES: Range[] = [
  [10, 27, "MA"], [28, 29, "RI"], [30, 38, "NH"], [39, 49, "ME"], [50, 54, "VT"],
  [55, 55, "MA"], [56, 59, "VT"], [60, 69, "CT"], [70, 89, "NJ"], [100, 149, "NY"],
  [150, 196, "PA"], [197, 199, "DE"], [200, 205, "DC"], [206, 219, "MD"], [220, 246, "VA"],
  [247, 268, "WV"], [270, 289, "NC"], [290, 299, "SC"], [300, 319, "GA"], [320, 349, "FL"],
  [350, 369, "AL"], [370, 385, "TN"], [386, 397, "MS"], [398, 399, "GA"], [400, 427, "KY"],
  [430, 459, "OH"], [460, 479, "IN"], [480, 499, "MI"], [500, 528, "IA"], [530, 549, "WI"],
  [550, 567, "MN"], [569, 569, "DC"], [570, 577, "SD"], [580, 588, "ND"], [590, 599, "MT"],
  [600, 629, "IL"], [630, 658, "MO"], [660, 679, "KS"], [680, 693, "NE"], [700, 714, "LA"],
  [716, 729, "AR"], [730, 732, "OK"], [733, 733, "TX"], [734, 749, "OK"], [750, 799, "TX"],
  [800, 816, "CO"], [820, 831, "WY"], [832, 838, "ID"], [840, 847, "UT"], [850, 865, "AZ"],
  [870, 884, "NM"], [885, 885, "TX"], [889, 898, "NV"], [900, 961, "CA"], [967, 968, "HI"],
  [970, 979, "OR"], [980, 994, "WA"], [995, 999, "AK"],
];

const META = (map as unknown as { meta: Record<string, { name: string }> }).meta;

export function stateForZip(zip: string): string | null {
  if (!/^\d{5}$/.test(zip)) return null;
  const p = Number(zip.slice(0, 3));
  const hit = RANGES.find(([a, b]) => p >= a && p <= b);
  return hit ? hit[2] : null;
}

export const stateName = (code: string): string => META[code]?.name ?? code;

export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export type CoverageResult =
  | {
      ok: true;
      zip: string;
      state: string;
      stateName: string;
      tier: Tier;
      /** Estimated indoor signal, 1–5 bars. */
      bars: 1 | 2 | 3 | 4 | 5;
    }
  | { ok: false; zip: string; error: string };

export function estimateCoverage(rawZip: string): CoverageResult {
  const zip = rawZip.replace(/\D/g, "").slice(0, 5);
  if (zip.length !== 5) return { ok: false, zip, error: "Enter a 5-digit ZIP code." };
  const state = stateForZip(zip);
  if (!state) {
    return {
      ok: false,
      zip,
      error: "We couldn’t place that ZIP. Check the number, or try a nearby ZIP.",
    };
  }
  const h = hash(zip);
  const roll = h % 100;
  const tier: Tier = roll < 38 ? "5g-plus" : roll < 84 ? "5g" : "lte";
  const base = tier === "5g-plus" ? 4 : tier === "5g" ? 3 : 2;
  const bars = Math.min(5, base + ((h >>> 8) % 2)) as 1 | 2 | 3 | 4 | 5;
  return { ok: true, zip, state, stateName: stateName(state), tier, bars };
}
