"use client";

import { useState } from "react";
import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashLabel from "@/components/ui/typography/RehashLabel";

type GenderSelectorProps = {
  formId: string;
};

export default function GenderSelector({ formId }: GenderSelectorProps) {
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "none">("none");

  return (
    <div className="mt-4">
      {/* 🔹 Using RehashLabel instead of <label> */}
      <RehashLabel required={false}>جنسیت (اختیاری)</RehashLabel>

      {/* Hidden input for form */}
      <input type="hidden" name="gender" value={gender} form={formId} />

      <div className="flex items-center gap-2 mt-1">
        <RehashButton
          text="زن"
          type="button"
          isFullWidth={false}
          customSize="small"
          customColor={gender === "FEMALE" ? "green" : "white"}
          isBordered={gender !== "FEMALE"}
          onClick={() => setGender("FEMALE")}
        />

        <RehashButton
          text="مرد"
          type="button"
          isFullWidth={false}
          customSize="small"
          customColor={gender === "MALE" ? "green" : "white"}
          isBordered={gender !== "MALE"}
          onClick={() => setGender("MALE")}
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
