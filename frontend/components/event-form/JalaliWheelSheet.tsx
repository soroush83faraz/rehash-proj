"use client";

import { useEffect, useMemo, useState } from "react";
import RehashBottomSheet from "@/components/ui/drawer/RehashBottomSheet";
import RehashButton from "@/components/ui/buttons/RehashButton";
import WheelColumn, { type WheelItem } from "./WheelColumn";
import {
  PERSIAN_MONTHS,
  buildYears,
  clampDay,
  daysInJalaliMonth,
  defaultJalaliParts,
  formatJalaliString,
  isPastSelection,
  parseJalaliString,
  toFa,
} from "./jalaliWheel";

const HOURS: WheelItem[] = Array.from({ length: 24 }, (_, h) => ({
  value: h,
  label: toFa(String(h).padStart(2, "0")),
}));
const MINUTES: WheelItem[] = Array.from({ length: 12 }, (_, i) => ({
  value: i * 5,
  label: toFa(String(i * 5).padStart(2, "0")),
}));

/**
 * iOS-style Jalali date+time picker hosted in the FIXED bottom sheet (no drag, so
 * it never fights the wheels' vertical scroll). Emits the canonical string
 * "۱۴۰۳/۰۵/۲۶ - ۱۸:۳۰" via onConfirm; blocks past selections inline.
 */
export default function JalaliWheelSheet({
  isOpen,
  onClose,
  value,
  onConfirm,
}: {
  isOpen: boolean;
  onClose: () => void;
  value?: string;
  onConfirm: (jalaliString: string) => void;
}) {
  const years = useMemo(() => buildYears(3), []);
  const [jy, setJy] = useState(years[0]);
  const [jm, setJm] = useState(1);
  const [jd, setJd] = useState(1);
  const [hh, setHh] = useState(18);
  const [mi, setMi] = useState(0);
  const [pastError, setPastError] = useState(false);

  // (re)seed from the incoming value (or a sensible default) each time it opens
  useEffect(() => {
    if (!isOpen) return;
    const seed = parseJalaliString(value || "") ?? defaultJalaliParts();
    setJy(years.includes(seed.jy) ? seed.jy : years[0]);
    setJm(Math.min(Math.max(1, seed.jm), 12));
    setJd(clampDay(seed.jd, seed.jy, seed.jm));
    setHh(Math.min(Math.max(0, seed.hh), 23));
    setMi(Math.round(Math.min(Math.max(0, seed.mi), 59) / 5) * 5 % 60);
    setPastError(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // keep the day valid when month/year change
  useEffect(() => {
    setJd((d) => clampDay(d, jy, jm));
  }, [jy, jm]);

  const dayItems: WheelItem[] = useMemo(() => {
    const n = daysInJalaliMonth(jy, jm);
    return Array.from({ length: n }, (_, i) => ({ value: i + 1, label: toFa(i + 1) }));
  }, [jy, jm]);
  const monthItems: WheelItem[] = useMemo(
    () => PERSIAN_MONTHS.map((label, i) => ({ value: i + 1, label })),
    []
  );
  const yearItems: WheelItem[] = useMemo(
    () => years.map((y) => ({ value: y, label: toFa(y) })),
    [years]
  );

  const confirm = () => {
    if (isPastSelection(jy, jm, jd, hh, mi)) {
      setPastError(true);
      return;
    }
    onConfirm(formatJalaliString(jy, jm, jd, hh, mi));
  };

  return (
    <RehashBottomSheet isOpen={isOpen} onClose={onClose}>
      <div dir="rtl" className="space-y-5 px-1">
        <h3 className="text-center text-heading font-bold text-content">زمان شروع</h3>

        {/* date wheels: day | month | year (month loops; day/year are bounded) */}
        <WheelGroup labels={["روز", "ماه", "سال"]}>
          <WheelColumn items={dayItems} value={jd} onChange={setJd} ariaLabel="روز" />
          <WheelColumn items={monthItems} value={jm} onChange={setJm} ariaLabel="ماه" loop />
          <WheelColumn items={yearItems} value={jy} onChange={setJy} ariaLabel="سال" />
        </WheelGroup>

        {/* time wheels: hour (left) : minute (right) — infinite */}
        <WheelGroup labels={["ساعت", "دقیقه"]} ltr>
          <WheelColumn items={HOURS} value={hh} onChange={setHh} ariaLabel="ساعت" loop />
          <WheelColumn items={MINUTES} value={mi} onChange={setMi} ariaLabel="دقیقه" loop />
        </WheelGroup>

        {pastError && (
          <p role="alert" className="text-center text-caption text-danger">
            زمان شروع باید در آینده باشد.
          </p>
        )}

        <div className="flex gap-3 pt-1">
          <RehashButton text="بستن" customColor="white" customSize="small" onPress={onClose} />
          <RehashButton text="تأیید زمان" customSize="small" onPress={confirm} />
        </div>
      </div>
    </RehashBottomSheet>
  );
}

function WheelGroup({
  labels,
  children,
  ltr = false,
}: {
  labels: string[];
  children: React.ReactNode;
  /** force left-to-right column order (e.g. time: hour on the left, minute on the right) */
  ltr?: boolean;
}) {
  return (
    <div
      dir={ltr ? "ltr" : undefined}
      className="rounded-[var(--radius-lg)] border border-line bg-surface p-2"
    >
      <div className="grid" style={{ gridTemplateColumns: `repeat(${labels.length}, 1fr)` }}>
        {labels.map((l) => (
          <span key={l} className="text-center text-micro text-content-muted">
            {l}
          </span>
        ))}
      </div>
      <div className="grid" style={{ gridTemplateColumns: `repeat(${labels.length}, 1fr)` }}>
        {children}
      </div>
    </div>
  );
}
