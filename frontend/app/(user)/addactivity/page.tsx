// app/(whatever)/AddActivityPage.tsx
"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import AddActivityHeader from "./components/AddActivityHeader";
import CategoryField from "./components/CategoryField";
import SubcategoryField from "./components/SubCategoryField";
import NameDescriptionFields from "./components/NameDescriptionFields";
import DateTimeField from "./components/DateTimeField";
import CapacityField from "./components/CapacityField";
import LocationPicker from "./components/LocationPicker";
import SubmitBar from "./components/SubmitBar";
import JalaliDateTimeSheet from "./components/JalaliDateTimeSheet";
import { useSearchParams } from "next/navigation";
// -----------------------------
// Types
// -----------------------------
type ActivityCategory = "sports" | "fun" | "intellectual";

export type NewActivityState = {
  category: ActivityCategory | "";
  subcategory: string;
  name: string;
  description: string;
  startTime: string;
  capacity: string;
  lat: number | null;
  lng: number | null;
};

export type FormErrors = Partial<
  Record<keyof NewActivityState | "location", string>
>;

// -----------------------------
// Page Component
// -----------------------------
export default function AddActivityPage() {
  const [form, setForm] = useState<NewActivityState>({
    category: "",
    subcategory: "",
    name: "",
    description: "",
    startTime: "",
    capacity: "",
    lat: null,
    lng: null,
  });
  const params = useSearchParams();
  const fromPicker = params.get("fromPicker");
  const latQuery = params.get("lat");
  const lngQuery = params.get("lng");
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDateModalOpen, setIsDateModalOpen] = useState(false);
  useEffect(() => {
    if (fromPicker && latQuery && lngQuery) {
      setForm((p) => ({
        ...p,
        lat: Number(latQuery),
        lng: Number(lngQuery),
      }));
    }
  }, [fromPicker, latQuery, lngQuery]);

  // -----------------------------
  // Validation
  // -----------------------------
  const validate = (): boolean => {
    const e: FormErrors = {};

    if (!form.category) e.category = "نوع فعالیت الزامی است";
    if (!form.subcategory) e.subcategory = "نوع فعالیت را مشخص کن";
    if (!form.name.trim()) e.name = "نام فعالیت را وارد کن";
    if (!form.startTime) e.startTime = "زمان شروع الزامی است";

    if (
      !form.capacity ||
      Number.isNaN(Number(form.capacity)) ||
      Number(form.capacity) <= 0
    ) {
      e.capacity = "ظرفیت عددی معتبر وارد کن";
    }

    if (form.lat === null || form.lng === null) {
      e.location = "موقعیت را انتخاب کن";
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // -----------------------------
  // Submit Handler (POST واقعی)
  // -----------------------------
  const handleSubmit = async () => {
    if (!validate()) {
      showRehashToast({
        type: "error",
        message: "فیلدهای ضروری را کامل کن",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        category: form.category,
        subcategory: form.subcategory,
        name: form.name,
        description: form.description || undefined,
        startTime: form.startTime,
        capacity: Number(form.capacity),
        location: {
          lat: form.lat,
          lng: form.lng,
        },
      };

      const res = await apiFetch("/activities/create-activity", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        let errorMessage = "خطا در ثبت فعالیت. دوباره تلاش کن.";

        try {
          const data = await res.json();
          if (data?.message) {
            errorMessage = data.message;
          }
        } catch {
          // ignore
        }

        showRehashToast({
          type: "error",
          message: errorMessage,
        });
        return;
      }

      showRehashToast({
        type: "success",
        message: "فعالیت با موفقیت ثبت شد",
      });

      setForm({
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
      console.error("Create activity error:", err);
      showRehashToast({
        type: "error",
        message: "خطا در ارتباط با سرور. دوباره تلاش کن.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div dir="rtl" className="relative min-h-screen bg-white pb-28">
      {/* Header */}
      <AddActivityHeader />

      {/* Form */}
      <div className="px-5 flex flex-col gap-5 mt-4">
        <CategoryField
          value={form.category}
          error={errors.category}
          onChange={(v) =>
            setForm((p) => ({
              ...p,
              category: v,
              subcategory: "",
            }))
          }
        />

        <SubcategoryField
          category={form.category}
          value={form.subcategory}
          error={errors.subcategory}
          onChange={(v) => setForm((p) => ({ ...p, subcategory: v }))}
        />

        <NameDescriptionFields
          name={form.name}
          description={form.description}
          nameError={errors.name}
          onChangeName={(name) => setForm((p) => ({ ...p, name }))}
          onChangeDescription={(description) =>
            setForm((p) => ({ ...p, description }))
          }
        />

        <DateTimeField
          value={form.startTime}
          error={errors.startTime}
          onOpen={() => setIsDateModalOpen(true)}
        />

        <CapacityField
          value={form.capacity}
          error={errors.capacity}
          onChange={(capacity) => setForm((p) => ({ ...p, capacity }))}
        />

        <LocationPicker
          lat={form.lat}
          lng={form.lng}
          error={errors.location}

        />
      </div>

      {/* Bottom Submit Button */}
      <SubmitBar isLoading={isSubmitting} onSubmit={handleSubmit} />

      {/* Date Picker Modal */}
      <JalaliDateTimeSheet
        isOpen={isDateModalOpen}
        onClose={() => setIsDateModalOpen(false)}
        onConfirm={(date) => {
          setForm((p) => ({ ...p, startTime: date }));
          setErrors((p) => ({ ...p, startTime: undefined }));
          setIsDateModalOpen(false);
        }}
      />
    </div>
  );
}
