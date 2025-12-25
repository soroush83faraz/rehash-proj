import { toGregorian } from "jalaali-js";

const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
const englishDigits = "0123456789";

function faToEn(input: string): string {
  return input.replace(/[۰-۹]/g, (d) =>
    englishDigits[persianDigits.indexOf(d)]
  );
}
export function gregorianToJalali(date: string): string {
  if (!date) return "";

  const d = new Date(date);
  if (isNaN(d.getTime())) return "";

  return new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export function jalaliToGregorian(date: string): Date | null {
  if (!date) return null;

  // "۱۴۰۵/۱۰/۲۶ - ۰۶:۳۰"
  const normalized = faToEn(date);

  const [datePart, timePart] = normalized.split(" - ");
  if (!datePart) return null;

  const [jy, jm, jd] = datePart.split("/").map(Number);
  const [hour = 0, minute = 0] = timePart
    ? timePart.split(":").map(Number)
    : [];

  if (!jy || !jm || !jd) return null;

  const { gy, gm, gd } = toGregorian(jy, jm, jd);

  return new Date(gy, gm - 1, gd, hour, minute);
}
