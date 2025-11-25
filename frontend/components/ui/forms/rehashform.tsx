"use client";

import React, { useRef, useState } from "react";
import { Form, Input, DatePicker } from "@heroui/react";
import type { DateValue } from "@internationalized/date";
import { I18nProvider } from "@react-aria/i18n";
import RehashLabel from "@/components/ui/typography/RehashLabel";

// ------------------ Shared style types ------------------

type FieldVariant = "flat" | "bordered" | "faded" | "underlined";
type FieldColor =
  | "default"
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "danger";

// ------------------ FieldConfig ------------------

type BaseFieldConfig = {
  name: string; // کلید اصلی/ID فیلد در FormData
  label?: string;
  placeholder?: string;
  isRequired?: boolean;
  errorMessage?: string;
  labelPlacement?: "inside" | "outside" | "outside-left";
  autoComplete?: string;
  pattern?: string | RegExp;
  patternErrorMessage?: string;

  variant?: FieldVariant;
  color?: FieldColor;
};

type InputFieldConfig = BaseFieldConfig & {
  kind?: "input";
  type?: string; // "text" | "email" | "password" | ...
};

type DatePickerFieldConfig = BaseFieldConfig & {
  kind: "datePicker"; // 👈 فیلدهای تقویمی HeroUI
  granularity?: "day" | "hour" | "minute" | "second";
  minValue?: DateValue | null | undefined;
  maxValue?: DateValue | null | undefined;
};

export type FieldConfig = InputFieldConfig | DatePickerFieldConfig;

// ------------------ Props ------------------

type RehashFormProps = {
  fields: FieldConfig[];
  onSubmit?: (values: Record<string, FormDataEntryValue>) => void;
  className?: string;
  formId?: string;
  onValuesChange?: (values: Record<string, string>) => void;
  initialValues?: Record<string, string>;
  logOnSubmit?: boolean;
};

// ------------------ Component ------------------

export default function RehashForm({
  fields,
  onSubmit,
  className = "w-full max-w-xs flex flex-col gap-4",
  formId = "rehash-form",
  onValuesChange,
  initialValues = {},
  logOnSubmit = false,
}: RehashFormProps) {
  const [values, setValues] = useState<Record<string, string>>(
    () => initialValues || {}
  );
  const [extraErrors, setExtraErrors] = useState<Record<string, string>>({});
  const [passwordVisible, setPasswordVisible] = useState<
    Record<string, boolean>
  >({});
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // ------------------ Password Validation ------------------

  const runPasswordValidation = (newValues: Record<string, string>) => {
    const pwd = newValues.password ?? "";
    const confirm = newValues.confirmPassword ?? "";

    setExtraErrors((prev) => {
      const next: Record<string, string> = { ...prev };

      if (pwd && pwd.length < 8) {
        next.password = "رمز عبور باید حداقل ۸ کاراکتر باشد";
      } else {
        delete next.password;
      }

      if (confirm && pwd && confirm !== pwd) {
        next.confirmPassword = "تکرار رمز عبور مطابقت ندارد";
      } else {
        delete next.confirmPassword;
      }

      return next;
    });
  };

  // ------------------ Common Change Handler ------------------

  const handleChange = (name: string, value: string) => {
    const newValues = { ...values, [name]: value };
    setValues(newValues);

    // اعتبارسنجی پسورد
    if (name === "password" || name === "confirmPassword") {
      runPasswordValidation(newValues);
    }

    const fieldConfig = fields.find((f) => f.name === name);
    if (fieldConfig?.pattern) {
      const rawPattern = fieldConfig.pattern;
      const regex =
        rawPattern instanceof RegExp ? rawPattern : new RegExp(rawPattern);

      setExtraErrors((prev) => {
        const next = { ...prev };

        if (value && !regex.test(value)) {
          next[name] =
            fieldConfig.patternErrorMessage ??
            fieldConfig.errorMessage ??
            "فرمت مقدار وارد شده صحیح نیست";
        } else {
          delete next[name];
        }

        return next;
      });
    }

    onValuesChange?.(newValues);
  };

  // ------------------ Enter Navigation ------------------

  const handleKeyDown = (
    e: React.KeyboardEvent,
    index: number,
    name: string
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();

      const currentValue = (e.currentTarget as HTMLInputElement).value;
      const newValues = { ...values, [name]: currentValue };
      setValues(newValues);

      if (name === "password" || name === "confirmPassword") {
        runPasswordValidation(newValues);
      }

      onValuesChange?.(newValues);

      const next = inputRefs.current[index + 1];
      if (next) {
        next.focus();
      } else {
        (e.currentTarget as HTMLInputElement).form?.requestSubmit();
      }
    }
  };

  // ------------------ Submit ------------------

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    const data: Record<string, FormDataEntryValue> = Object.fromEntries(
      formData.entries()
    );

    const pwd = (formData.get("password") as string) ?? "";
    const confirm = (formData.get("confirmPassword") as string) ?? "";

    const newExtraErrors: Record<string, string> = {};

    if (pwd && pwd.length < 8) {
      newExtraErrors.password = "رمز عبور باید حداقل ۸ کاراکتر باشد";
    }

    if (confirm && pwd && confirm !== pwd) {
      newExtraErrors.confirmPassword = "تکرار رمز عبور مطابقت ندارد";
    }

    fields.forEach((field) => {
      const rawPattern = field.pattern;
      if (!rawPattern) return;

      const regex =
        rawPattern instanceof RegExp ? rawPattern : new RegExp(rawPattern);

      const value = (data[field.name] as string) ?? "";
      if (value && !regex.test(value)) {
        newExtraErrors[field.name] =
          field.patternErrorMessage ??
          field.errorMessage ??
          "فرمت مقدار وارد شده صحیح نیست";
      }
    });

    if (Object.keys(newExtraErrors).length > 0) {
      setExtraErrors(newExtraErrors);
      return;
    }

    setExtraErrors({});

    if (logOnSubmit) {
      console.log("FORM SUBMIT DATA:", data);
    }

    onSubmit?.(data);
  };

  const togglePassword = (name: string) => {
    setPasswordVisible((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  // ------------------ Field Renderer ------------------

  const renderField = (field: FieldConfig, index: number) => {
    const customError = extraErrors[field.name];
    const requiredMessage = field.errorMessage || "لطفاً این فیلد را پر کنید";

    const isPasswordField =
      field.name === "password" || field.name === "confirmPassword";
    const visible = passwordVisible[field.name] ?? false;

    // 🎨 استایل پیش‌فرض اگر چیزی ندی
    const variant = field.variant ?? "bordered";
    const color = field.color ?? "default";

    //lale node for our custom form label
    const labelNode = field.label ? (
      <RehashLabel required={field.isRequired}>{field.label}</RehashLabel>
    ) : undefined;

    // -------- DatePicker field --------
    if (field.kind === "datePicker") {
      return (
        <div key={`${field.name}-${index}`} className="w-full">
          {field.label && (
            <RehashLabel required={field.isRequired}>{field.label}</RehashLabel>
          )}
          <I18nProvider locale="fa-IR-u-ca-persian">
            <DatePicker
              className="w-full"
              classNames={{ label: "text-black dark:text-white" }}
              name={field.name}
              label={undefined} // no internal label
              labelPlacement="inside"
              variant={variant}
              color={color}
              isRequired={field.isRequired}
              isInvalid={!!customError}
              errorMessage={customError ?? field.errorMessage}
              granularity={field.granularity ?? "day"}
              minValue={field.minValue}
              maxValue={field.maxValue}
              onChange={(date: DateValue | null) => {
                const strValue = date ? date.toString() : "";
                handleChange(field.name, strValue);
              }}
              validationBehavior="native"
            />
          </I18nProvider>
        </div>
      );
    }

    // -------- Input field (default) --------

    const inputType =
      isPasswordField && !visible
        ? "password"
        : field.type ?? (isPasswordField ? "password" : "text");

    return (
      <div key={field.name} className="w-full">
        {/* Our custom label */}
        {field.label && (
          <RehashLabel required={field.isRequired}>{field.label}</RehashLabel>
        )}

        <Input
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          name={field.name}
          placeholder={field.placeholder}
          type={inputType}
          autoComplete={field.autoComplete}
          isRequired={field.isRequired}
          value={values[field.name] ?? ""}
          isInvalid={!!customError}
          errorMessage={customError ?? field.errorMessage}
          variant={variant}
          color={color}
          // IMPORTANT — disable internal labels:
          label={undefined}
          labelPlacement="inside"
          onChange={(e) => {
            (e.target as HTMLInputElement).setCustomValidity("");
            handleChange(field.name, e.target.value);
          }}
          onKeyDown={(e) => handleKeyDown(e, index, field.name)}
          onInvalid={(e) => {
            (e.target as HTMLInputElement).setCustomValidity(requiredMessage);
          }}
          endContent={
            isPasswordField && (
              <button
                type="button"
                onClick={() => togglePassword(field.name)}
                className="text-xs text-default-500 focus:outline-none"
              >
                {visible ? "🔑" : "🔐"}
              </button>
            )
          }
        />
      </div>
    );
  };

  // ------------------ Render ------------------

  return (
    <Form id={formId} className={className} onSubmit={handleSubmit}>
      {fields.map((field, index) => renderField(field, index))}
    </Form>
  );
}
