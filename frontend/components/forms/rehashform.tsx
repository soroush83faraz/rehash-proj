// RehashForm.tsx
"use client";

import React, { useRef, useState, useEffect } from "react";
import { Form, Input } from "@heroui/react";

type FieldConfig = {
  name: string;
  label?: string;
  placeholder?: string;
  type?: string;
  isRequired?: boolean;
  errorMessage?: string;
  labelPlacement?: "inside" | "outside" | "outside-left";
  autoComplete?: string;
  //checking if the input is valid
  pattern?: RegExp;
  patternErrorMessage?: string;
};

type RehashFormProps = {
  fields: FieldConfig[];
  onSubmit?: (values: Record<string, FormDataEntryValue>) => void;
  className?: string;
  formId?: string;
  onValuesChange?: (values: Record<string, string>) => void; // ✅ IMPORTANT
  initialValues?: Record<string, string>;
};

export default function RehashForm({
  fields,
  onSubmit,
  className = "w-full max-w-xs flex flex-col gap-4",
  formId = "rehash-form",
  onValuesChange,
  initialValues = {},
}: RehashFormProps) {
  const [values, setValues] = useState<Record<string, string>>(
    () => initialValues || {}
  );
  const [extraErrors, setExtraErrors] = useState<Record<string, string>>({});
  const [passwordVisible, setPasswordVisible] = useState<
    Record<string, boolean>
  >({});
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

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

  const handleChange = (name: string, value: string) => {
    const newValues = { ...values, [name]: value };
    setValues(newValues);

    if (name === "password" || name === "confirmPassword") {
      runPasswordValidation(newValues);
    }

    const fieldConfig = fields.find((f) => f.name === name);
    if (fieldConfig?.pattern) {
      setExtraErrors((prev) => {
        const next = { ...prev };

        if (value && !fieldConfig.pattern!.test(value)) {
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

    // ✅ this is what updates `requestValues` / `verifyValues` in the page
    onValuesChange?.(newValues);
  };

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
      onValuesChange?.(newValues); // ✅ also here

      const next = inputRefs.current[index + 1];
      if (next) {
        next.focus();
      } else {
        (e.currentTarget as HTMLInputElement).form?.requestSubmit();
      }
    }
  };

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
      const pattern = field.pattern;
      if (!pattern) return;

      const value = (data[field.name] as string) ?? "";
      if (value && !pattern.test(value)) {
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
    onSubmit?.(data);
  };

  const togglePassword = (name: string) => {
    setPasswordVisible((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  return (
    <Form id={formId} className={className} onSubmit={handleSubmit}>
      {fields.map((field, index) => {
        const isPasswordField =
          field.name === "password" || field.name === "confirmPassword";
        const customError = extraErrors[field.name];
        const visible = passwordVisible[field.name] ?? false;
        const requiredMessage =
          field.errorMessage || "لطفاً این فیلد را پر کنید";

        return (
          <Input
            key={`${field.name}-${index}`}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            name={field.name}
            label={field.label}
            placeholder={field.placeholder}
            type={
              isPasswordField
                ? visible
                  ? "text"
                  : "password"
                : field.type ?? "text"
            }
            autoComplete={field.autoComplete}
            isRequired={field.isRequired}
            value={values[field.name] ?? ""}
            isInvalid={!!customError}
            errorMessage={customError ?? field.errorMessage}
            labelPlacement={field.labelPlacement ?? "outside"}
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
        );
      })}
    </Form>
  );
}
