"use client";

import { useState } from "react";
import {
  Input,
  Textarea,
  Select,
  SelectItem,
  Chip,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
} from "@heroui/react";

import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";

// =====================================================
// Types & helpers (همون لاجیک ویدیوت ولی خلاصه‌تر)
// =====================================================

type ActivityCategory = "sports" | "fun" | "intellectual";

type NewActivityState = {
  category: ActivityCategory | "";
  subcategory: string;
  name: string;
  description: string;
  startTime: string;
  capacity: string;
  lat: number | null;
  lng: number | null;
};

type FormErrors = Partial<Record<keyof NewActivityState | "location", string>>;

const SPORTS_ACTIVITIES = [
  "فوتبال",
  "بسکتبال",
  "والیبال",
  "دوچرخه‌سواری",
  "دویدن",
  "یوگا",
  "شنا",
  "بدنسازی",
  "کوهنوردی",
  "پیلاتس",
];

const FUN_ACTIVITIES = [
  "کافه",
  "پیاده‌روی",
  "سینما",
  "موزه",
  "رستوران",
  "کنسرت",
  "اتاق فرار",
  "بردگیم",
  "بازی رومیزی",
  "پیک‌نیک",
];

const INTELLECTUAL_ACTIVITIES = [
  "کتاب‌خوانی",
  "شطرنج",
  "بحث علمی",
  "زبان",
  "نقاشی",
  "موسیقی",
  "برنامه‌نویسی",
  "گفت‌وگوی فلسفی",
  "کارگاه آموزشی",
  "باشگاه مطالعه",
];

const SUBCATEGORY_OPTIONS: Record<ActivityCategory, string[]> = {
  sports: SPORTS_ACTIVITIES,
  fun: FUN_ACTIVITIES,
  intellectual: INTELLECTUAL_ACTIVITIES,
};

// ---- جلالی ساده مثل ویدیوت ----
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

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

const toPersianNumber = (num: number | string): string =>
  num
    .toString()
    .split("")
    .map((d) => {
      const n = parseInt(d, 10);
      return Number.isNaN(n) ? d : PERSIAN_DIGITS[n];
    })
    .join("");

const getDaysInJalaliMonth = (year: number, month: number): number => {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  const isLeap = ((year % 33) * 8 + 13) % 33 < 8;
  return isLeap ? 30 : 29;
};

// =====================================================
// 1) صفحه اصلی AddActivityPage (قابل جدا شدن به container/presentational)
// =====================================================

export default function AddActivityPage() {
  const [newActivity, setNewActivity] = useState<NewActivityState>({
    category: "",
    subcategory: "",
    name: "",
    description: "",
    startTime: "",
    capacity: "",
    lat: null,
    lng: null,
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDateTimeOpen, setIsDateTimeOpen] = useState(false);

  // ---------- validation ----------
  const validateForm = (): boolean => {
    const e: FormErrors = {};

    if (!newActivity.category) e.category = "نوع فعالیت الزامی است";
    if (!newActivity.subcategory.trim())
      e.subcategory = "نوع فعالیت را انتخاب کن یا بنویس";
    if (!newActivity.name.trim()) e.name = "نام فعالیت الزامی است";
    if (!newActivity.startTime.trim()) e.startTime = "زمان شروع الزامی است";

    if (!newActivity.capacity || parseInt(newActivity.capacity, 10) <= 0) {
      e.capacity = "ظرفیت باید عددی مثبت باشد";
    }

    if (newActivity.lat === null || newActivity.lng === null) {
      e.location = "لطفاً موقعیت فعالیت را روی نقشه انتخاب کن";
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ---------- map click برای لوکیشن ----------
  const handleMapClickForLocation = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const lat = 35.6892 + ((y / rect.height - 0.5) * 0.2);
    const lng = 51.389 + ((x / rect.width - 0.5) * 0.2);

    setNewActivity((prev) => ({ ...prev, lat, lng }));
    setErrors((prev) => {
      const { location, ...rest } = prev;
      return rest;
    });
  };

  // ---------- submit ----------
  const handleCreateActivity = async () => {
    if (!validateForm()) {
      showRehashToast({
        type: "error",
        message: "لطفاً فیلدهای لازم را تکمیل کن",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        ...newActivity,
        capacity: parseInt(newActivity.capacity, 10),
      };

      console.log("CREATE_ACTIVITY_PAYLOAD", payload);

      // جای API واقعی
      await new Promise((r) => setTimeout(r, 1000));

      showRehashToast({
        type: "success",
        message: "فعالیت با موفقیت ایجاد شد",
      });

      // ریست فرم
      setNewActivity({
        category: "",
        subcategory: "",
        name: "",
        description: "",
        startTime: "",
        capacity: "",
        lat: null,
        lng: null,
      });
      setErrors({});
    } catch (err) {
      showRehashToast({
        type: "error",
        message: "خطا در ایجاد فعالیت. دوباره تلاش کن",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="relative min-h-screen bg-white text-[#071D1D] flex flex-col"
    >
      <div>
        <div
          className="absolute -top-40 -right-40 rounded-full"
        />
        <div
          className="absolute -bottom-40 -left-40 rounded-full"
          style={{
            width: 420,
            height: 420,
            background:
              "radial-gradient(circle, rgba(64,207,17,0.10) 0%, rgba(255,255,255,0) 70%)",
          }}
        />
      </div>

      {/* محتوای اصلی */}
      <div className="relative z-10 w-full max-w-md mx-auto flex-1 flex flex-col pb-28 px-4 pt-6">
        {/* Header (می‌شه جداش کرد به <AddActivityHeader/>) */}
        <header className="mb-6">
          <RehashBackLink href="/profile/activity" />
          <h1 className="mt-4 mb-2 text-[1.8rem] font-bold leading-[1.4] text-right">
            افزودن فعالیت جدید
          </h1>
          <p className="m-0 text-right text-[0.9rem] text-black/65">
            جزئیات فعالیت را وارد کن تا دیگران راحت‌تر آن را پیدا کنند.
          </p>
        </header>

        {/* فرم (قابل جداسازی به AddActivityForm) */}
        <main className="space-y-5">
          <CategoryField
            value={newActivity.category}
            error={errors.category}
            onChange={(category) =>
              setNewActivity((prev) => ({
                ...prev,
                category,
                subcategory: "",
              }))
            }
          />

          <SubcategoryField
            category={newActivity.category}
            value={newActivity.subcategory}
            error={errors.subcategory}
            onChipSelect={(val) =>
              setNewActivity((prev) => ({ ...prev, subcategory: val }))
            }
            onChangeInput={(val) =>
              setNewActivity((prev) => ({ ...prev, subcategory: val }))
            }
          />

          <NameAndDescriptionFields
            name={newActivity.name}
            description={newActivity.description}
            nameError={errors.name}
            onChangeName={(val) =>
              setNewActivity((prev) => ({ ...prev, name: val }))
            }
            onChangeDescription={(val) =>
              setNewActivity((prev) => ({ ...prev, description: val }))
            }
          />

          <DateTimeField
            value={newActivity.startTime}
            error={errors.startTime}
            onOpenPicker={() => setIsDateTimeOpen(true)}
          />

          <CapacityField
            value={newActivity.capacity}
            error={errors.capacity}
            onChange={(val) =>
              setNewActivity((prev) => ({ ...prev, capacity: val }))
            }
          />

          <LocationField
            lat={newActivity.lat}
            lng={newActivity.lng}
            error={errors.location}
            onMapClick={handleMapClickForLocation}
          />
        </main>
      </div>

      {/* دکمه ثابت پایین صفحه */}
      <BottomSubmitBar
        isSubmitting={isSubmitting}
        onSubmit={handleCreateActivity}
      />

      {/* bottom-sheet انتخاب تاریخ/ساعت با HeroUI Modal */}
      <JalaliDateTimeSheet
        isOpen={isDateTimeOpen}
        initialValue={newActivity.startTime}
        onClose={() => setIsDateTimeOpen(false)}
        onConfirm={(full) => {
          setIsDateTimeOpen(false);
          setNewActivity((prev) => ({ ...prev, startTime: full }));
          setErrors((prev) => {
            const { startTime, ...rest } = prev;
            return rest;
          });
        }}
      />
    </div>
  );
}

// =====================================================
// 2) کامپوننت‌های کوچک‌تر
// =====================================================

type CategoryFieldProps = {
  value: ActivityCategory | "";
  error?: string;
  onChange: (val: ActivityCategory) => void;
};

function CategoryField({ value, error, onChange }: CategoryFieldProps) {
  return (
    <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
      <label className="block text-sm font-medium mb-2">
        نوع فعالیت <span className="text-red-500">*</span>
      </label>
      <Select
        selectedKeys={value ? [value] : []}
        onSelectionChange={(keys) => {
          const [first] = Array.from(keys) as ActivityCategory[];
          if (first) onChange(first);
        }}
        placeholder="انتخاب کنید"
        radius="lg"
        classNames={{
          trigger:
            "bg-white border border-gray-200 hover:border-gray-300 data-[focus-visible=true]:border-[#17C964]",
          value: "text-right",
        }}
      >
        <SelectItem key="sports">فعالیت‌های ورزشی</SelectItem>
        <SelectItem key="fun">فعالیت‌های خوش‌گذرونی</SelectItem>
        <SelectItem key="intellectual">فعالیت‌های فکری</SelectItem>
      </Select>
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </section>
  );
}

type SubcategoryFieldProps = {
  category: ActivityCategory | "";
  value: string;
  error?: string;
  onChipSelect: (val: string) => void;
  onChangeInput: (val: string) => void;
};

function SubcategoryField({
  category,
  value,
  error,
  onChipSelect,
  onChangeInput,
}: SubcategoryFieldProps) {
  const list = category ? SUBCATEGORY_OPTIONS[category] : [];

  return (
    <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
      <label className="block text-sm font-medium mb-2">
        نوع فعالیت (جزئی‌تر) <span className="text-red-500">*</span>
      </label>

      {!category ? (
        <p className="text-xs text-gray-500 mt-1">
          ابتدا دسته کلی فعالیت را انتخاب کن تا پیشنهادها نمایش داده شوند.
        </p>
      ) : (
        <>
          <p className="text-xs text-gray-500 mb-2">
            یکی از گزینه‌های پیشنهادی را انتخاب کن یا فعالیت دلخواهت را بنویس.
          </p>
          <div className="flex flex-wrap gap-2 mb-3 max-h-24 overflow-y-auto">
            {list.map((item) => {
              const selected = value === item;
              return (
                <Chip
                  key={item}
                  onClick={() => onChipSelect(item)}
                  variant={selected ? "solid" : "bordered"}
                  color={selected ? "success" : "default"}
                  className="cursor-pointer text-xs px-3 py-1"
                >
                  {item}
                </Chip>
              );
            })}
          </div>

          <Input
            value={value}
            onChange={(e) => onChangeInput(e.target.value)}
            placeholder="یا فعالیت موردنظرت را اینجا بنویس"
            radius="lg"
            classNames={{
              inputWrapper:
                "bg-white border border-gray-200 hover:border-gray-300 data-[focus-visible=true]:border-[#17C964]",
              input: "text-right text-sm",
            }}
          />
        </>
      )}

      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </section>
  );
}

type NameAndDescriptionFieldsProps = {
  name: string;
  description: string;
  nameError?: string;
  onChangeName: (v: string) => void;
  onChangeDescription: (v: string) => void;
};

function NameAndDescriptionFields({
  name,
  description,
  nameError,
  onChangeName,
  onChangeDescription,
}: NameAndDescriptionFieldsProps) {
  return (
    <>
      <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <label className="block text-sm font-medium mb-2">
          نام فعالیت <span className="text-red-500">*</span>
        </label>
        <Input
          value={name}
          onChange={(e) => onChangeName(e.target.value)}
          placeholder="مثلاً: فوتبال پنج‌شنبه شب دوستانه"
          radius="lg"
          classNames={{
            inputWrapper:
              "bg-white border border-gray-200 hover:border-gray-300 data-[focus-visible=true]:border-[#17C964]",
            input: "text-right text-sm",
          }}
        />
        {nameError && <p className="text-red-500 text-xs mt-1">{nameError}</p>}
      </section>

      <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <label className="block text-sm font-medium mb-2">توضیحات</label>
        <Textarea
          value={description}
          onChange={(e) => onChangeDescription(e.target.value)}
          placeholder="توضیحات بیشتر درباره فعالیت..."
          minRows={4}
          radius="lg"
          classNames={{
            inputWrapper:
              "bg-white border border-gray-200 hover:border-gray-300 data-[focus-visible=true]:border-[#17C964]",
            input: "text-right text-sm",
          }}
        />
      </section>
    </>
  );
}

type DateTimeFieldProps = {
  value: string;
  error?: string;
  onOpenPicker: () => void;
};

function DateTimeField({ value, error, onOpenPicker }: DateTimeFieldProps) {
  return (
    <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
      <label className="block text-sm font-medium mb-2">
        تاریخ و ساعت شروع <span className="text-red-500">*</span>
      </label>
      <button
        type="button"
        onClick={onOpenPicker}
        className="w-full flex items-center justify-between px-4 py-3 rounded-2xl border border-gray-200 bg-white text-sm hover:border-gray-300"
      >
        <span className={value ? "text-[#071D1D]" : "text-gray-400"}>
          {value || "انتخاب تاریخ و ساعت"}
        </span>
      </button>
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </section>
  );
}

type CapacityFieldProps = {
  value: string;
  error?: string;
  onChange: (v: string) => void;
};

function CapacityField({ value, error, onChange }: CapacityFieldProps) {
  return (
    <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
      <label className="block text-sm font-medium mb-2">
        ظرفیت <span className="text-red-500">*</span>
      </label>
      <Input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        min={1}
        placeholder="تعداد نفرات"
        radius="lg"
        classNames={{
          inputWrapper:
            "bg-white border border-gray-200 hover:border-gray-300 data-[focus-visible=true]:border-[#17C964]",
          input: "text-right text-sm",
        }}
      />
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </section>
  );
}

type LocationFieldProps = {
  lat: number | null;
  lng: number | null;
  error?: string;
  onMapClick: (e: React.MouseEvent<HTMLDivElement>) => void;
};

function LocationField({ lat, lng, error, onMapClick }: LocationFieldProps) {
  const hasLocation = lat !== null && lng !== null;

  return (
    <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
      <label className="block text-sm font-medium mb-2">
        انتخاب موقعیت روی نقشه <span className="text-red-500">*</span>
      </label>
      <div
        onClick={onMapClick}
        className="w-full h-48 rounded-2xl border-2 border-dashed border-gray-300 relative cursor-crosshair hover:border-[#17C964] transition-colors overflow-hidden"
        style={{
          backgroundColor: "#E5E7EB",
          backgroundImage:
            "url('https://tile.openstreetmap.org/12/2200/1477.png')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        {hasLocation ? (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-gray-400 text-sm text-center px-4">
              روی نقشه کلیک کن تا موقعیت فعالیت انتخاب شود
            </p>
          </div>
        )}
      </div>
      {!hasLocation && !error && (
        <p className="text-gray-500 text-xs mt-1">
          لطفاً روی نقشه کلیک کن تا موقعیت انتخاب شود
        </p>
      )}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </section>
  );
}

// دکمه پایین صفحه
type BottomSubmitBarProps = {
  isSubmitting: boolean;
  onSubmit: () => void;
};

function BottomSubmitBar({ isSubmitting, onSubmit }: BottomSubmitBarProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-20 flex justify-center">
      <div
        className="w-full max-w-md px-4 pt-3 pb-5"
        style={{
          background:
            "linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.95) 25%, rgba(255,255,255,1) 45%)",
          paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 16px)",
        }}
      >
        <RehashButton
          onPress={onSubmit}
          isLoading={isSubmitting}
          text={isSubmitting ? "در حال ایجاد..." : "تایید و افزودن فعالیت"}
          customColor="green"
          customSize="medium"
          isFullWidth
          className="rounded-2xl font-semibold text-[1.05rem] shadow-[0_4px_14px_rgba(23,201,100,0.35)]"
        />
      </div>
    </div>
  );
}

// =====================================================
// 3) Bottom-sheet انتخاب تاریخ و ساعت با HeroUI Modal
// =====================================================

type JalaliDateTimeSheetProps = {
  isOpen: boolean;
  initialValue: string;
  onClose: () => void;
  onConfirm: (value: string) => void;
};

function JalaliDateTimeSheet({
  isOpen,
  initialValue,
  onClose,
  onConfirm,
}: JalaliDateTimeSheetProps) {
  const [year, setYear] = useState(1403);
  const [month, setMonth] = useState(9);
  const [day, setDay] = useState(15);
  const [hour, setHour] = useState(18);
  const [minute, setMinute] = useState(0);

  const handleConfirm = () => {
    const dateStr = `${toPersianNumber(year)}/${toPersianNumber(
      month
    )}/${toPersianNumber(day)}`;
    const timeStr = `${toPersianNumber(hour.toString().padStart(2, "0"))}:${toPersianNumber(
      minute.toString().padStart(2, "0")
    )}`;
    onConfirm(`${dateStr} - ${timeStr}`);
  };

  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      placement="bottom-center"
      hideCloseButton
      className="max-h-[80vh] overflow-y-auto rounded-t-3xl rounded-b-none"
      backdrop="blur"
    >
      <ModalContent>
        <ModalHeader className="flex flex-col gap-1 text-center">
          <span className="mx-auto mt-2 h-1 w-12 rounded-full bg-gray-300" />
          <span className="text-lg font-bold mt-2">انتخاب تاریخ و ساعت</span>
        </ModalHeader>
        <ModalBody className="space-y-6 pb-2">
          {/* تاریخ */}
          <div>
            <h3 className="font-semibold text-sm mb-3 text-right">تاریخ</h3>
            <div className="flex gap-3 mb-4">
              <Select
                selectedKeys={[year.toString()]}
                onSelectionChange={(keys) => {
                  const [first] = Array.from(keys);
                  if (first) setYear(parseInt(first as string, 10));
                }}
                className="flex-1"
                radius="lg"
                classNames={{
                  trigger: "border border-gray-200",
                  value: "text-right",
                }}
              >
                {[1403, 1404, 1405].map((y) => (
                  <SelectItem key={y.toString()}>
                    {toPersianNumber(y)}
                  </SelectItem>
                ))}
              </Select>

              <Select
                selectedKeys={[month.toString()]}
                onSelectionChange={(keys) => {
                  const [first] = Array.from(keys);
                  if (!first) return;
                  const m = parseInt(first as string, 10);
                  setMonth(m);
                  const maxDays = getDaysInJalaliMonth(year, m);
                  if (day > maxDays) setDay(maxDays);
                }}
                className="flex-1"
                radius="lg"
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

            <div className="grid grid-cols-7 gap-2">
              {Array.from(
                { length: getDaysInJalaliMonth(year, month) },
                (_, i) => i + 1
              ).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDay(d)}
                  className={`aspect-square rounded-xl flex items-center justify-center text-sm transition-colors ${
                    day === d
                      ? "bg-[#17C964] text-white font-bold"
                      : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  {toPersianNumber(d)}
                </button>
              ))}
            </div>
          </div>

          {/* ساعت */}
          <div>
            <h3 className="font-semibold text-sm mb-3 text-right">ساعت</h3>
            <div className="flex gap-4 justify-center">
              <div className="flex-1">
                <p className="text-xs text-gray-500 text-center mb-1">دقیقه</p>
                <div className="grid grid-cols-3 gap-2">
                  {Array.from({ length: 12 }, (_, i) => i * 5).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMinute(m)}
                      className={`py-2 rounded-xl text-sm transition-colors ${
                        minute === m
                          ? "bg-[#17C964] text-white font-bold"
                          : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      {toPersianNumber(m.toString().padStart(2, "0"))}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center text-2xl font-bold text-gray-400">
                :
              </div>

              <div className="flex-1">
                <p className="text-xs text-gray-500 text-center mb-1">ساعت</p>
                <div className="grid grid-cols-3 gap-2">
                  {Array.from({ length: 24 }, (_, i) => i).map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setHour(h)}
                      className={`py-2 rounded-xl text-sm transition-colors ${
                        hour === h
                          ? "bg-[#17C964] text-white font-bold"
                          : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      {toPersianNumber(h.toString().padStart(2, "0"))}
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
