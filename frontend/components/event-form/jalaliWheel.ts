// Pure Jalali helpers for the scrolling-wheel date/time picker. Uses jalaali-js
// (already a dependency) for correct month lengths / leap years / today, and
// emits the EXACT string contract the rest of the app expects:
//   "۱۴۰۳/۰۵/۲۶ - ۱۸:۳۰"  (Persian digits) → jalaliToGregorian() consumes it.
import { toJalaali, jalaaliMonthLength } from "jalaali-js";
import { jalaliToGregorian } from "@/app/utils/date";

const FA = "۰۱۲۳۴۵۶۷۸۹";
export const toFa = (n: number | string): string =>
  String(n).replace(/\d/g, (d) => FA[Number(d)]);
const faToEn = (s: string): string => s.replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)));
const pad2 = (n: number): string => String(n).padStart(2, "0");

export const PERSIAN_MONTHS = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
];

export type JalaliParts = { jy: number; jm: number; jd: number; hh: number; mi: number };

export function todayJalali(): { jy: number; jm: number; jd: number } {
  const { jy, jm, jd } = toJalaali(new Date());
  return { jy, jm, jd };
}

export function daysInJalaliMonth(jy: number, jm: number): number {
  return jalaaliMonthLength(jy, jm);
}

/** Years from this year up to +span (NOT hardcoded — derives from today). */
export function buildYears(span = 3): number[] {
  const { jy } = todayJalali();
  return Array.from({ length: span + 1 }, (_, i) => jy + i);
}

export function clampDay(jd: number, jy: number, jm: number): number {
  return Math.min(Math.max(1, jd), daysInJalaliMonth(jy, jm));
}

/** Emit the canonical display/contract string. */
export function formatJalaliString(
  jy: number, jm: number, jd: number, hh: number, mi: number
): string {
  return `${toFa(jy)}/${toFa(pad2(jm))}/${toFa(pad2(jd))} - ${toFa(pad2(hh))}:${toFa(pad2(mi))}`;
}

export function parseJalaliString(s: string): JalaliParts | null {
  if (!s) return null;
  const n = faToEn(s);
  const [datePart, timePart] = n.split(" - ");
  if (!datePart) return null;
  const [jy, jm, jd] = datePart.split("/").map(Number);
  const [hh = 0, mi = 0] = timePart ? timePart.split(":").map(Number) : [];
  if (!jy || !jm || !jd) return null;
  return { jy, jm, jd, hh, mi };
}

/** True if the given Jalali selection is in the past (matches server future-only rule). */
export function isPastSelection(
  jy: number, jm: number, jd: number, hh: number, mi: number
): boolean {
  const g = jalaliToGregorian(formatJalaliString(jy, jm, jd, hh, mi));
  if (!g) return false;
  return g.getTime() < Date.now();
}

export function isPastJalaliString(s: string): boolean {
  const p = parseJalaliString(s);
  if (!p) return false;
  return isPastSelection(p.jy, p.jm, p.jd, p.hh, p.mi);
}

/** Sensible default when opening the sheet with no value: today at the next round hour. */
export function defaultJalaliParts(): JalaliParts {
  const { jy, jm, jd } = todayJalali();
  const now = new Date();
  let hh = now.getHours() + 1;
  if (hh > 23) hh = 23;
  return { jy, jm, jd, hh, mi: 0 };
}
