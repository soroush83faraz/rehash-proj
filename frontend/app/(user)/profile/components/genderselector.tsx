"use client";

import { useEffect, useState } from "react";
import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashLabel from "@/components/ui/typography/RehashLabel";

type Gender = "MALE" | "FEMALE" | "none";

type GenderSelectorProps = {
  formId: string;
  defaultValue?: Gender;
  onChange?: (value: Gender) => void;
};

export default function GenderSelector({
  formId,
  defaultValue = "none",
  onChange,
}: GenderSelectorProps) {
  const [gender, setGender] = useState<Gender>(defaultValue);

  useEffect(() => {
    setGender(defaultValue);
  }, [defaultValue]);

  const set = (v: Gender) => {
    setGender(v);
    onChange?.(v);
  };

  return (
    <div className="mt-4">
      <RehashLabel required={false}>جنسیت (اختیاری)</RehashLabel>

      <input type="hidden" name="gender" value={gender} form={formId} />

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <RehashButton
          text="زن"
          type="button"
          isFullWidth={false}
          customSize="small"
          customColor={gender === "FEMALE" ? "green" : "white"}
          isBordered={gender !== "FEMALE"}
          onClick={() => set("FEMALE")}
          className="min-h-11 rounded-full px-5"
        />

        <RehashButton
          text="مرد"
          type="button"
          isFullWidth={false}
          customSize="small"
          customColor={gender === "MALE" ? "green" : "white"}
          isBordered={gender !== "MALE"}
          onClick={() => set("MALE")}
          className="min-h-11 rounded-full px-5"
        />

        <RehashButton
          text="ترجیح می‌دهم نگویم"
          type="button"
          isFullWidth={false}
          customSize="small"
          customColor={gender === "none" ? "green" : "white"}
          isBordered={gender !== "none"}
          onClick={() => set("none")}
          className="min-h-11 rounded-full px-5"
        />
      </div>
    </div>
  );
}
