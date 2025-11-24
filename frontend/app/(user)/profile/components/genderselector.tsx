"use client";

import { useState } from "react";
import RehashButton from "@/components/ui/customizedUIs/RehashButton";

type GenderSelectorProps = {
  formId: string;
};

export default function GenderSelector({ formId }: GenderSelectorProps) {
  const [gender, setGender] = useState<"male" | "female" | "none">("none");

  return (
    <div className="mt-4">
      <label className="text-sm mb-2 block text-gray-700">
        جنسیت (اختیاری)
      </label>

      {/* این input مخفی به همون فرم وصل میشه و gender رو تو FormData میذاره */}
      <input type="hidden" name="gender" value={gender} form={formId} />

      <div className="flex items-center gap-2">
        <RehashButton
          text="زن"
          type="button"
          isFullWidth={false}
          customSize="small"
          customColor={gender === "female" ? "green" : "white"}
          isBordered={gender !== "female"}
          onClick={() => setGender("female")}
        />

        <RehashButton
          text="مرد"
          type="button"
          isFullWidth={false}
          customSize="small"
          customColor={gender === "male" ? "green" : "white"}
          isBordered={gender !== "male"}
          onClick={() => setGender("male")}
        />

        <RehashButton
          text="ترجیح می‌دهم نگویم"
          type="button"
          isFullWidth={false}
          customSize="small"
          customColor={gender === "none" ? "green" : "white"}
          isBordered={gender !== "none"}
          onClick={() => setGender("none")}
        />
      </div>
    </div>
  );
}
