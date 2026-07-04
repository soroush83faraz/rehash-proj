// Jalali (Persian) date helpers for the profile trust surfaces.

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export const faNum = (n: number | string) => Number(n).toLocaleString("fa-IR");

export function toFaDigits(s: string): string {
  return s.replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

export function formatJalali(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export function formatJalaliDayMonth(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    day: "numeric",
    month: "long",
  }).format(d);
}

export function jalaliYear(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric" }).format(d);
}

// Fine-grained countdown to a FUTURE moment, Persian: "۲ روز مانده" / "۳ ساعت مانده"
// / "۱۵ دقیقه مانده". Returns "به‌زودی" once the moment has passed.
export function countdownFa(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const diffMs = d.getTime() - Date.now();
  if (diffMs <= 0) return "به‌زودی";

  const mins = Math.round(diffMs / 60000);
  if (mins < 60) return `${faNum(Math.max(1, mins))} دقیقه مانده`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${faNum(hours)} ساعت مانده`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${faNum(days)} روز مانده`;
  if (days < 365) return `${faNum(Math.round(days / 30))} ماه مانده`;
  return `${faNum(Math.round(days / 365))} سال مانده`;
}

// Coarse relative label in Persian: "۳ روز پیش" / "۲ هفته دیگر".
export function relativeFa(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const diffMs = d.getTime() - Date.now();
  const past = diffMs < 0;
  const days = Math.round(Math.abs(diffMs) / 86400000);

  let label: string;
  if (days < 1) return "امروز";
  else if (days === 1) label = past ? "دیروز" : "فردا";
  else if (days < 7) label = `${faNum(days)} روز`;
  else if (days < 30) label = `${faNum(Math.round(days / 7))} هفته`;
  else if (days < 365) label = `${faNum(Math.round(days / 30))} ماه`;
  else label = `${faNum(Math.round(days / 365))} سال`;

  if (days === 1) return label; // دیروز / فردا already complete
  return past ? `${label} پیش` : `${label} دیگر`;
}
