"use client";

import React, { useRef, useState } from "react";
import { Form, Input, DatePicker } from "@heroui/react";
import { Eye, EyeOff } from "lucide-react";
import type { DateValue } from "@internationalized/date";
import { I18nProvider } from "@react-aria/i18n";
import RehashLabel from "@/components/ui/typography/RehashLabel";

// 🔒 minimum cooldown (ms) after any submit attempt
const MIN_COOLDOWN_MS = 3000;

// ------------------ Shared style types ------------------

type FieldVariant = "flat" | "bordered" | "faded" | "underlined";
type FieldColor =
  | "default"
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "danger";

// ✅ Built-in validation types
type ValidationType = "email" | "iranPhone" | "emailOrIranPhone";

// ✅ Shared regexes
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const iranPhoneRegex = /^(?:\+98|0)?9\d{9}$/;

const getPatternForValidationType = (
  type?: ValidationType
): RegExp | undefined => {
  switch (type) {
    case "email":
      return emailRegex;
    case "iranPhone":
      return iranPhoneRegex;
    case "emailOrIranPhone":
      return new RegExp(`(${emailRegex.source})|(${iranPhoneRegex.source})`);
    default:
      return undefined;
  }
};

// ------------------ FieldConfig ------------------

type BaseFieldConfig = {
  name: string; // کلید اصلی/ID فیلد در FormData
  label?: string;
  placeholder?: string;
  isRequired?: boolean;
  errorMessage?: string;
  labelPlacement?: "inside" | "outside" | "outside-left";
  autoComplete?: string;

  // می‌تونه string یا RegExp باشه (برای سازگاری با کدهای قدیمی)
  pattern?: RegExp | string;
  patternErrorMessage?: string;

  // ✅ نوع اعتبارسنجی داخلی
  validationType?: ValidationType;

  // 🎨 استایل‌های مشترک
  variant?: FieldVariant;
  color?: FieldColor;
  /** optional leading icon (lucide) shown at the field start */
  startIcon?: React.ReactNode;
};

type InputFieldConfig = BaseFieldConfig & {
  kind?: "input";
  type?: string; // "text" | "email" | "password" | ...
};

type DatePickerFieldConfig = BaseFieldConfig & {
  kind: "datePicker";
  granularity?: "day" | "hour" | "minute" | "second";
  minValue?: DateValue | null | undefined;
  maxValue?: DateValue | null | undefined;
};

export type FieldConfig = InputFieldConfig | DatePickerFieldConfig;

// ------------------ Props ------------------

type RehashFormProps = {
  fields: FieldConfig[];
  onSubmit?: (
    values: Record<string, FormDataEntryValue>
  ) => void | Promise<void>;
  className?: string;
  formId?: string;
  onValuesChange?: (values: Record<string, string>) => void;
  initialValues?: Record<string, string>;
  logOnSubmit?: boolean;
  size?: "sm" | "md" | "lg";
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
  size = "md",
}: RehashFormProps) {
  const [values, setValues] = useState<Record<string, string>>(
    () => initialValues || {}
  );
  const [extraErrors, setExtraErrors] = useState<Record<string, string>>({});
  const [passwordVisible, setPasswordVisible] = useState<
    Record<string, boolean>
  >({});
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ✅ helper to enable/disable all submit buttons for this form
  const setSubmitButtonsDisabled = (disabled: boolean) => {
    if (typeof window === "undefined") return;

    // Buttons inside the form element
    const formEl = document.getElementById(formId) as HTMLFormElement | null;
    if (formEl) {
      const inside = formEl.querySelectorAll<
        HTMLButtonElement | HTMLInputElement
      >('button[type="submit"], input[type="submit"]');
      inside.forEach((btn) => {
        btn.disabled = disabled;
      });
    }

    // Buttons outside using form attribute
    const external = document.querySelectorAll<
      HTMLButtonElement | HTMLInputElement
    >(
      `button[type="submit"][form="${formId}"], input[type="submit"][form="${formId}"]`
    );
    external.forEach((btn) => {
      btn.disabled = disabled;
    });
  };

  // ✅ پیش‌پردازش فیلدها برای تزریق اتوماتیک pattern
  const processedFields: FieldConfig[] = fields.map((field) => {
    // اگر خودت pattern دادی، دست نمی‌زنیم
    if (field.pattern) {
      return field;
    }

    // اگر validationType ست شده، از اون استفاده می‌کنیم
    if (field.validationType) {
      const autoPattern = getPatternForValidationType(field.validationType);
      if (autoPattern) {
        return {
          ...field,
          pattern: autoPattern,
          patternErrorMessage:
            field.patternErrorMessage ||
            (field.validationType === "email"
              ? "ایمیل معتبر نیست"
              : field.validationType === "iranPhone"
              ? "شماره موبایل معتبر نیست"
              : "ایمیل یا شماره موبایل معتبر نیست"),
        };
      }
    }

    // 🔹 اتوماتیک برای فیلدهایی با name رایج
    if (["email", "identifier", "username"].includes(field.name)) {
      const autoPattern = new RegExp(
        `(${emailRegex.source})|(${iranPhoneRegex.source})`
      );
      return {
        ...field,
        pattern: autoPattern,
        patternErrorMessage:
          field.patternErrorMessage || "ایمیل یا شماره موبایل معتبر نیست",
      };
    }

    return field;
  });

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

    // ✅ اعتبارسنجی pattern / regex در لحظه تایپ
    const fieldConfig = processedFields.find((f) => f.name === name);
    if (fieldConfig?.pattern) {
      const rawPattern = fieldConfig.pattern;
      const regex =
        rawPattern instanceof RegExp ? rawPattern : new RegExp(rawPattern);

      setExtraErrors((prev) => {
        const next = { ...prev };
        const mustValidate = fieldConfig.isRequired || value.length > 0;

        if (mustValidate && value && !regex.test(value)) {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 🛡️ Global double-submit guard
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitButtonsDisabled(true);

    const start = Date.now();

    try {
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

      // ✅ pattern / validationType check on submit
      processedFields.forEach((field) => {
        let regex: RegExp | undefined;

        if (field.pattern) {
          regex =
            field.pattern instanceof RegExp
              ? field.pattern
              : new RegExp(field.pattern);
        } else if (field.validationType) {
          regex = getPatternForValidationType(field.validationType);
        }

        if (!regex) return;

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

      if (onSubmit) {
        const maybePromise = onSubmit(data) as unknown;
        if (maybePromise && typeof (maybePromise as any).then === "function") {
          await (maybePromise as Promise<unknown>);
        }
      }
    } finally {
      const elapsed = Date.now() - start;
      const remaining = MIN_COOLDOWN_MS - elapsed;

      if (remaining > 0) {
        setTimeout(() => {
          setIsSubmitting(false);
          setSubmitButtonsDisabled(false);
        }, remaining);
      } else {
        setIsSubmitting(false);
        setSubmitButtonsDisabled(false);
      }
    }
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

    const variant = field.variant ?? "bordered";
    const color = field.color ?? "default";

    // -------- DatePicker field --------
    if (field.kind === "datePicker") {
      const labelId = `${field.name}-label`;
      return (
        <div key={`${field.name}-${index}`} className="w-full">
          {field.label && (
            <RehashLabel id={labelId} required={field.isRequired}>
              {field.label}
            </RehashLabel>
          )}
          <div dir="ltr">
            <I18nProvider locale="fa-IR-u-ca-persian">
              <DatePicker
                className="w-full"
                classNames={{ label: "text-content" }}
                name={field.name}
                label={undefined}
                aria-labelledby={labelId}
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
        </div>
      );
    }

    // -------- Input field --------
    const inputType = isPasswordField
      ? visible
        ? "text"
        : "password"
      : field.type ?? "text";

    const isLTRField =
      field.validationType === "email" ||
      field.validationType === "iranPhone" ||
      field.validationType === "emailOrIranPhone";

    return (
      <div key={field.name} className="w-full">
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
          size={size}
          radius="lg"
          startContent={field.startIcon}
          label={undefined}
          labelPlacement="inside"
          dir={isLTRField ? "ltr" : undefined}
          classNames={
            isLTRField
              ? {
                  input: "text-left",
                }
              : undefined
          }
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
                aria-label={visible ? "پنهان کردن رمز" : "نمایش رمز"}
                className="text-content-muted hover:text-content focus:outline-none"
              >
                {visible ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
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
      {processedFields.map((field, index) => renderField(field, index))}
    </Form>
  );
}
