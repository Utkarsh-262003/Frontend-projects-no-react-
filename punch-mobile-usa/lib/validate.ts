/**
 * Input helpers and DEMO device checks.
 * IMEI / ICCID / card numbers are validated with the real Luhn checksum.
 * The compatibility verdict itself is simulated — wire `checkImei` to the
 * carrier's device-eligibility API before launch.
 */
import { hash } from "./zip";

export const digits = (s: string): string => s.replace(/\D/g, "");

export function luhn(num: string): boolean {
  const d = digits(num);
  if (d.length < 2) return false;
  let sum = 0;
  let dbl = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = d.charCodeAt(i) - 48;
    if (dbl) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

/** (301) 555-0142 style, progressive while typing. */
export function formatPhone(raw: string): string {
  const d = digits(raw).slice(0, 10);
  if (d.length < 4) return d;
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

export const isPhone = (raw: string): boolean => digits(raw).length === 10;

export const isEmail = (raw: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw.trim());

export const isZip = (raw: string): boolean => /^\d{5}$/.test(raw.trim());

/** 4242 4242 4242 4242 grouping. */
export function formatCard(raw: string): string {
  return digits(raw)
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}

/** MM / YY, progressive. */
export function formatExpiry(raw: string): string {
  const d = digits(raw).slice(0, 4);
  return d.length <= 2 ? d : `${d.slice(0, 2)} / ${d.slice(2)}`;
}

export function expiryValid(raw: string, now = new Date()): boolean {
  const d = digits(raw);
  if (d.length !== 4) return false;
  const m = Number(d.slice(0, 2));
  const y = 2000 + Number(d.slice(2));
  if (m < 1 || m > 12) return false;
  const end = new Date(y, m, 1); // first day of the month after expiry
  return end > now;
}

export type CardCheck = { ok: boolean; message?: string };

export function checkCard(number: string, expiry: string, cvc: string): CardCheck {
  const n = digits(number);
  if (n.length < 15 || !luhn(n)) return { ok: false, message: "That card number doesn’t look right." };
  if (!expiryValid(expiry)) return { ok: false, message: "Check the expiry date." };
  if (!/^\d{3,4}$/.test(cvc)) return { ok: false, message: "Enter the 3 or 4 digit security code." };
  return { ok: true };
}

/** Groups an IMEI as 35 209900 176148 1 for readability. */
export function formatImei(raw: string): string {
  const d = digits(raw).slice(0, 15);
  const parts = [d.slice(0, 2), d.slice(2, 8), d.slice(8, 14), d.slice(14)].filter(Boolean);
  return parts.join(" ");
}

export type ImeiResult =
  | {
      ok: true;
      imei: string;
      compatible: true;
      fiveG: boolean;
      volte: true;
      esim: boolean;
    }
  | { ok: true; imei: string; compatible: false; reason: string }
  | { ok: false; imei: string; error: string };

export function checkImei(raw: string): ImeiResult {
  const imei = digits(raw);
  if (imei.length !== 15) {
    return { ok: false, imei, error: "An IMEI is 15 digits. Dial *#06# to see yours." };
  }
  if (!luhn(imei)) {
    return { ok: false, imei, error: "That IMEI doesn’t pass the checksum. Check for a typo." };
  }
  const h = hash(imei);
  if (h % 9 === 0) {
    return {
      ok: true,
      imei,
      compatible: false,
      reason:
        "This phone looks locked to another carrier. Ask your current carrier to unlock it, then check again.",
    };
  }
  return { ok: true, imei, compatible: true, fiveG: h % 5 !== 0, volte: true, esim: h % 3 !== 0 };
}

export type IccidResult = { ok: true; iccid: string } | { ok: false; error: string };

export function checkIccid(raw: string): IccidResult {
  const d = digits(raw);
  if (d.length < 19 || d.length > 20) {
    return { ok: false, error: "The SIM number (ICCID) is 19 or 20 digits, printed on the SIM card." };
  }
  if (!d.startsWith("89")) return { ok: false, error: "SIM numbers start with 89. Check the card again." };
  if (!luhn(d)) return { ok: false, error: "That SIM number doesn’t pass the checksum. Check for a typo." };
  return { ok: true, iccid: d };
}

/** Fake but stable new number in a requested area code. */
export function assignNumber(areaCode: string, seed: string): string {
  const ac = /^\d{3}$/.test(areaCode) ? areaCode : "301";
  const h = hash(seed + ac);
  const mid = 200 + (h % 700);
  const end = String((h >>> 10) % 10000).padStart(4, "0");
  return `${ac}${mid}${end}`;
}

/** Order / confirmation ids: PM-7K3Q-92XD */
export function makeId(prefix = "PM"): string {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 8; i++) s += a[Math.floor(Math.random() * a.length)];
  return `${prefix}-${s.slice(0, 4)}-${s.slice(4)}`;
}

/** Valid test numbers people can paste into the demo. */
export const DEMO_INPUTS = {
  zip: "78701",
  imei: "352099001761481",
  iccid: "8901260123456789011",
  card: "4242 4242 4242 4242",
};
