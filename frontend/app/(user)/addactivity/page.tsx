"use client";

import { useState } from "react";
import {
  Input,
  Select,
  SelectItem,
  Textarea,
  Chip,
} from "@heroui/react";
import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";

// =======================
// Mock data / constants (بعداً می‌تونی از بک‌اند بگیری)
// =======================

const CATEGORY_OPTIONS = [
  { id: "sport", label: "ورزشی" },
  { id: "fun", label: "تفریحی" },
  { id: "mind", label: "فکری" },
];

const ICON_OPTIONS = ["⚽️", "🏀", "🏔️", "🏃‍♂️", "🏋️‍♀️", "🎮", "🎬", "🎲", "🎧"];

const MOOD_OPTIONS = [
  "آرام و ریلکس",
  "پر انرژی",
  "گروهی",
  "دو نفره",
  "آموزشی",
  "رقابتی",
];

// =======================
// Main page – AddActivityPage
// (بعداً می‌تونی منطق رو ببری توی container و UI رو جدا کنی)
// =======================

export default function AddActivityPage() {
  // ---- Form state (می‌تونی بعداً بذاری توی useForm / React Hook Form) ----
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [location, setLocation] = useState("");
  const [selectedIcon, setSelectedIcon] = useState<string | null>(null);
  const [customIcon, setCustomIcon] = useState("");
  const [selectedMoods, setSelectedMoods] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // =======================
  // Helpers
  // =======================

  const toggleMood = (mood: string) => {
    setSelectedMoods((prev) =>
      prev.includes(mood) ? prev.filter((m) => m !== mood) : [...prev, mood]
    );
  };

  // =======================
  // Submit handler (اتصال به API بعداً)
  // =======================

  const handleSubmit = async () => {
    if (!name.trim()) {
      showRehashToast({
        type: "error",
        message: "نام فعالیت را وارد کن",
      });
      return;
    }

    if (!category) {
      showRehashToast({
        type: "error",
        message: "دسته‌بندی فعالیت را انتخاب کن",
      });
      return;
    }

    if (!selectedIcon && !customIcon.trim()) {
      showRehashToast({
        type: "error",
        message: "یکی از ایموجی‌ها را انتخاب کن یا ایموجی خودت را وارد کن",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // اینجا بعداً به API واقعی وصل کن
      const payload = {
        name,
        category,
        location: location.trim() || null,
        icon: customIcon.trim() || selectedIcon,
        moods: selectedMoods,
      };

      console.log("SUBMIT ACTIVITY", payload);

      await new Promise((resolve) => setTimeout(resolve, 1200));

      showRehashToast({
        type: "success",
        message: "فعالیت با موفقیت اضافه شد",
      });

      // بعداً اینجا ریدایرکت واقعی
      // router.push("/profile/activity-list")
    } catch (e) {
      showRehashToast({
        type: "error",
        message: "خطا در ذخیره فعالیت. دوباره تلاش کن",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="relative flex min-h-screen flex-col bg-white text-[#071D1D]"
      dir="rtl"
    >
      {/* پس‌زمینه خیلی ملایم – می‌تونی کامل حذفش کنی */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div
          className="absolute -top-40 -right-40 rounded-full"
          style={{
            width: "420px",
            height: "420px",
            background:
              "radial-gradient(circle, rgba(23,201,100,0.08) 0%, rgba(255,255,255,0) 70%)",
          }}
        />
        <div
          className="absolute -bottom-40 -left-40 rounded-full"
          style={{
            width: "480px",
            height: "480px",
            background:
              "radial-gradient(circle, rgba(23,201,150,0.06) 0%, rgba(255,255,255,0) 70%)",
          }}
        />
      </div>

      {/* محتوای اصلی صفحه */}
      <div className="relative z-10 flex w-full max-w-md flex-col mx-auto pb-32 px-6 pt-8">
        {/* ======================= */}
        {/* Back link + Title (بعداً جدا: <AddActivityHeader />) */}
        {/* ======================= */}
        <div className="mb-8">
          <RehashBackLink href="/profile/activity" />

          <h1 className="mt-4 mb-2 text-right text-[1.9rem] font-bold leading-[1.35]">
            افزودن فعالیت جدید
          </h1>
          <p className="m-0 text-right text-[0.95rem] text-black/70">
            جزئیات فعالیت را وارد کن تا دیگران راحت‌تر آن را پیدا کنند.
          </p>
        </div>

        {/* ======================= */}
        {/* Basic info section (بعداً: <ActivityBasicInfoForm />) */}
        {/* ======================= */}
        <section className="mb-8 space-y-4">
          <h2 className="text-right text-[1rem] font-semibold mb-2">
            اطلاعات پایه
          </h2>

          {/* نام فعالیت */}
          <Input
            label="نام فعالیت"
            labelPlacement="outside"
            placeholder="مثلاً فوتبال دوستانه"
            value={name}
            onChange={(e) => setName(e.target.value)}
            radius="lg"
            classNames={{
              label: "text-[0.9rem] text-black/80",
              inputWrapper:
                "bg-white border border-black/10 shadow-sm hover:border-black/20 data-[focus-visible=true]:border-[#17C964] data-[focus-visible=true]:ring-0",
              input: "text-right",
            }}
          />

          {/* دسته‌بندی */}
          <Select
            label="دسته‌بندی"
            labelPlacement="outside"
            selectedKeys={category ? [category] : []}
            onSelectionChange={(keys) => {
              const [first] = Array.from(keys) as string[];
              setCategory(first ?? null);
            }}
            placeholder="انتخاب دسته‌بندی"
            radius="lg"
            classNames={{
              label: "text-[0.9rem] text-black/80",
              trigger:
                "bg-white border border-black/10 shadow-sm hover:border-black/20",
              value: "text-right",
            }}
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <SelectItem key={opt.id}>{opt.label}</SelectItem>
            ))}
          </Select>

          {/* محل برگزاری – اختیاری */}
          <Input
            label="محل برگزاری (اختیاری)"
            labelPlacement="outside"
            placeholder="مثلاً پارک ملت، سالن ورزشی ..."
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            radius="lg"
            classNames={{
              label: "text-[0.9rem] text-black/70",
              inputWrapper:
                "bg-white border border-black/10 shadow-sm hover:border-black/20",
              input: "text-right",
            }}
          />
        </section>

        {/* ======================= */}
        {/* Icon section (بعداً: <ActivityIconPicker />) */}
        {/* ======================= */}
        <section className="mb-8">
          <h2 className="text-right text-[1rem] font-semibold mb-2">
            آیکون فعالیت
          </h2>
          <p className="text-[0.85rem] text-black/60 text-right mb-3">
            یکی از ایموجی‌ها را انتخاب کن یا ایموجی دلخواه خودت را وارد کن.
          </p>

          {/* ردیف ایموجی‌ها */}
          <div className="flex flex-wrap gap-3 justify-center mb-4">
            {ICON_OPTIONS.map((icon) => {
              const isActive = selectedIcon === icon;
              return (
                <button
                  key={icon}
                  type="button"
                  onClick={() =>
                    setSelectedIcon((prev) => (prev === icon ? null : icon))
                  }
                  className={`
                    flex h-12 w-12 items-center justify-center rounded-full
                    border text-2xl transition-all
                    ${
                      isActive
                        ? "border-[#17C964] bg-[#17C964]/10"
                        : "border-black/10 bg-white hover:border-[#17C964]/60 hover:bg-[#17C964]/5"
                    }
                  `}
                >
                  <span aria-hidden="true">{icon}</span>
                </button>
              );
            })}
          </div>

          {/* ایموجی دلخواه */}
          <Input
            label="ایموجی دلخواه (اختیاری)"
            labelPlacement="outside"
            placeholder="مثلاً ✨ یا 🤝"
            value={customIcon}
            onChange={(e) => {
              setCustomIcon(e.target.value);
              if (e.target.value) {
                setSelectedIcon(null);
              }
            }}
            radius="lg"
            classNames={{
              label: "text-[0.9rem] text-black/70",
              inputWrapper:
                "bg-white border border-black/10 shadow-sm hover:border-black/20",
              input: "text-right",
            }}
          />
        </section>

        {/* ======================= */}
        {/* Mood / Vibe section (بعداً: <ActivityMoodSelector />) */}
        {/* ======================= */}
        <section className="mb-10">
          <h2 className="text-right text-[1rem] font-semibold mb-2">
            نوع و حال و هوای فعالیت
          </h2>
          <p className="text-[0.85rem] text-black/60 text-right mb-3">
            می‌توانی چند حالت را انتخاب کنی تا دیگران بهتر متوجه بشوند این
            فعالیت چه فضایی دارد.
          </p>

          <div className="flex flex-wrap gap-2 justify-end">
            {MOOD_OPTIONS.map((mood) => {
              const isSelected = selectedMoods.includes(mood);
              return (
                <Chip
                  key={mood}
                  onClick={() => toggleMood(mood)}
                  variant={isSelected ? "solid" : "bordered"}
                  color={isSelected ? "success" : "default"}
                  className="cursor-pointer text-[0.8rem]"
                >
                  {mood}
                </Chip>
              );
            })}
          </div>

          {/* توضیحات اضافی اگر خواستی */}
          {/* <Textarea ... /> */}
        </section>
      </div>

      {/* ======================= */}
      {/* Bottom fixed submit bar (بعداً: <AddActivitySubmitBar />) */}
      {/* ======================= */}
      <div
        className="fixed bottom-0 left-0 right-0 z-20 flex justify-center"
        style={{
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
        }}
      >
        <div
          className="w-full max-w-md px-6 py-4"
          style={{
            background:
              "linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.95) 20%, rgba(255,255,255,1) 40%)",
          }}
        >
          <RehashButton
            onPress={handleSubmit}
            isLoading={isSubmitting}
            isDisabled={false}
            text={
              isSubmitting
                ? "در حال افزودن..."
                : "تایید و افزودن فعالیت"
            }
            customColor="green"
            customSize="medium"
            isFullWidth
            className="rounded-2xl font-[600] text-[1.05rem] shadow-[0_4px_14px_rgba(23,201,100,0.35)]"
          />
        </div>
      </div>
    </div>
  );
}
