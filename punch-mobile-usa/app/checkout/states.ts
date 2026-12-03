import { stateName } from "@/lib/zip";

const CODES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "DC", "FL", "GA", "HI", "ID", "IL", "IN", "IA", "KS",
  "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", "NM", "NY", "NC",
  "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY",
];

/** 50 states + DC, sorted by name for the shipping address select. */
export const US_STATES = CODES.map((code) => ({ code, name: stateName(code) })).sort((a, b) =>
  a.name.localeCompare(b.name),
);
