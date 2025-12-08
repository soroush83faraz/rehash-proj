"use client";

import { useState, useEffect } from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Select,
  SelectItem,
  Button,
} from "@heroui/react";

import RehashButton from "@/components/ui/buttons/RehashButton";

// --- Helpers ---
const PERSIAN_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

const PERSIAN_DIGITS = ["۰","۱","۲","۳","۴","۵","۶","۷","۸","۹"];

const toPersian = (val: string | number) =>
  val
    .toString()
    .split("")
    .map((d) =>
      isNaN(Number(d)) ? d : PERSIAN_DIGITS[parseInt(d, 10)]
    )
    .join("");

const getDaysInJalaliMonth = (y: number, m: number) => {
  if (m <= 6) return 31;
  if (m <= 11) return 30;
  const isLeap = ((y % 33) * 8 + 13) % 33 < 8;
  return isLeap ? 30 : 29;
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (value: string) => void;
  initialValue?: string;
};

export default function JalaliDateTimeSheet({
  isOpen,
  onClose,
  onConfirm,
  initialValue,
}: Props) {
  // Default date/time
  const [year, setYear] = useState(1403);
  const [month, setMonth] = useState(10);
  const [day, setDay] = useState(1);
  const [hour, setHour] = useState(18);
  const [minute, setMinute] = useState(0);

  // Load initial value (optional)
  useEffect(() => {
    if (!initialValue) return;
    // Expected format: 1403/10/05 - 18:30
    const [date, time] = initialValue.split(" - ");
    if (!date || !time) return;

    const [y, m, d] = date.split("/").map((x) => parseInt(x, 10));
    const [hh, mm] = time.split(":").map((x) => parseInt(x, 10));

    if (y) setYear(y);
    if (m) setMonth(m);
    if (d) setDay(d);
    if (hh >= 0) setHour(hh);
    if (mm >= 0) setMinute(mm);
  }, [initialValue]);

  // Confirm
  const handleConfirm = () => {
    const result = `${toPersian(year)}/${toPersian(month)}/${toPersian(
      day
    )} - ${toPersian(hour.toString().padStart(2, "0"))}:${toPersian(
      minute.toString().padStart(2, "0")
    )}`;

    onConfirm(result);
  };

  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={(o) => !o && onClose()}
      placement="bottom-center"
      hideCloseButton
      className="max-h-[80vh] overflow-y-auto rounded-t-3xl rounded-b-none bg-white"
      backdrop="blur"
    >
      <ModalContent>
        <ModalHeader className="flex flex-col text-center pt-4">
          <span className="mx-auto mb-2 h-1 w-12 rounded-full bg-gray-300" />
          <span className="text-lg font-bold">انتخاب تاریخ و ساعت</span>
        </ModalHeader>

        <ModalBody className="space-y-6 pb-2">
          {/* === تاریخ === */}
          <div>
            <h3 className="font-semibold text-sm mb-3 text-right">تاریخ</h3>

            {/* سال + ماه */}
            <div className="flex gap-3 mb-4">
              {/* Year */}
              <Select
                className="flex-1"
                radius="lg"
                selectedKeys={[year.toString()]}
                onSelectionChange={(keys) => {
                  const [first] = Array.from(keys);
                  if (first) setYear(parseInt(first as string, 10));
                }}
                classNames={{
                  trigger: "border border-gray-200",
                  value: "text-right",
                }}
              >
                {[1403, 1404, 1405].map((y) => (
                  <SelectItem key={y.toString()}>{toPersian(y)}</SelectItem>
                ))}
              </Select>

              {/* Month */}
              <Select
                className="flex-1"
                radius="lg"
                selectedKeys={[month.toString()]}
                onSelectionChange={(keys) => {
                  const [first] = Array.from(keys);
                  if (!first) return;
                  const m = parseInt(first as string, 10);
                  setMonth(m);
                  if (day > getDaysInJalaliMonth(year, m))
                    setDay(getDaysInJalaliMonth(year, m));
                }}
                classNames={{
                  trigger: "border border-gray-200",
                  value: "text-right",
                }}
              >
                {PERSIAN_MONTHS.map((m, i) => (
                  <SelectItem key={(i + 1).toString()}>{m}</SelectItem>
                ))}
              </Select>
            </div>

            {/* Days grid */}
            <div className="grid grid-cols-7 gap-2">
              {Array.from(
                { length: getDaysInJalaliMonth(year, month) },
                (_, i) => i + 1
              ).map((d) => (
                <button
                  key={d}
                  onClick={() => setDay(d)}
                  className={`aspect-square rounded-xl flex items-center justify-center text-sm transition-colors ${
                    day === d
                      ? "bg-[#17C964] text-white font-bold"
                      : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  {toPersian(d)}
                </button>
              ))}
            </div>
          </div>

          {/* === ساعت === */}
          <div>
            <h3 className="font-semibold text-sm mb-3 text-right">ساعت</h3>

            <div className="flex gap-4 justify-center">
              {/* Minutes */}
              <div className="flex-1">
                <p className="text-xs text-gray-500 text-center mb-1">دقیقه</p>
                <div className="grid grid-cols-3 gap-2">
                  {Array.from({ length: 12 }, (_, i) => i * 5).map((m) => (
                    <button
                      key={m}
                      onClick={() => setMinute(m)}
                      className={`py-2 rounded-xl text-sm ${
                        minute === m
                          ? "bg-[#17C964] text-white font-bold"
                          : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      {toPersian(m.toString().padStart(2, "0"))}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center text-2xl font-bold text-gray-400">
                :
              </div>

              {/* Hours */}
              <div className="flex-1">
                <p className="text-xs text-gray-500 text-center mb-1">ساعت</p>
                <div className="grid grid-cols-3 gap-2">
                  {Array.from({ length: 24 }, (_, i) => i).map((h) => (
                    <button
                      key={h}
                      onClick={() => setHour(h)}
                      className={`py-2 rounded-xl text-sm ${
                        hour === h
                          ? "bg-[#17C964] text-white font-bold"
                          : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      {toPersian(h.toString().padStart(2, "0"))}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </ModalBody>

        <ModalFooter className="flex flex-col gap-2 pb-5">
          <RehashButton
            text="تایید زمان و تاریخ"
            onPress={handleConfirm}
            customColor="green"
            customSize="medium"
            isFullWidth
          />

          <Button
            variant="light"
            fullWidth
            onPress={onClose}
            className="text-gray-600 text-sm"
          >
            انصراف
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
