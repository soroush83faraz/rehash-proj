"use client";

import React, { useRef, useState } from "react";
import { Form, Input, Button } from "@heroui/react";

//field configuration (add name and label at least)
type FieldConfig = {
  name: string;
  label: string;
  placeholder?: string;
  type?: string;
  isRequired?: boolean;
  errorMessage?: string;
  labelPlacement?: "inside" | "outside" | "outside-left";
  autoComplete?: string;
};

type RehashFormProps = {
  fields: FieldConfig[];
  onSubmit?: (values: Record<string, FormDataEntryValue>) => void;
  submitLabel?: string;
  className?: string;
};

export default function RehashForm({
  fields,
  onSubmit,
  submitLabel = "Submit",
  className = "w-full max-w-xs flex flex-col gap-4",
}: RehashFormProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [extraErrors, setExtraErrors] = useState<Record<string, string>>({});
  const [passwordVisible, setPasswordVisible] = useState<Record<string, boolean>>(
    {}
  );
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  
  const runPasswordValidation = (newValues: Record<string, string>) => {
    const pwd = newValues.password ?? "";
    const confirm = newValues.confirmPassword ?? "";

    setExtraErrors((prev) => {
      const next: Record<string, string> = { ...prev };

      //password must be more than 8 char , customize validation
      if (pwd && pwd.length < 8) {
        next.password = "رمز عبور باید حداقل ۸ کاراکتر باشد";
      } else {
        delete next.password;
      }

      //confirm password when its not match
      if (confirm && pwd && confirm !== pwd) {
        next.confirmPassword = "تکرار رمز عبور مطابقت ندارد";
      } else {
        delete next.confirmPassword;
      }

      return next;
    });
  };

  // handling changes 
  const handleChange = (name: string, value: string) => {
    const newValues = { ...values, [name]: value };
    setValues(newValues);

    if (name === "password" || name === "confirmPassword") {
      runPasswordValidation(newValues);
    }
  };

  //changing focus with Enter
  const handleKeyDown = (
    e: React.KeyboardEvent,
    index: number,
    name: string
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();

      //in real time validating the confirm password (i know thats fucking cool)
      const currentValue = (e.currentTarget as HTMLInputElement).value;
      const newValues = { ...values, [name]: currentValue };
      setValues(newValues);
      if (name === "password" || name === "confirmPassword") {
        runPasswordValidation(newValues);
      }

      const next = inputRefs.current[index + 1];
      if (next) {
        next.focus();
      } else {
        (e.currentTarget as HTMLInputElement).form?.requestSubmit();
      }
    }
  };

  // submiting the form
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

    if (Object.keys(newExtraErrors).length > 0) {
      setExtraErrors(newExtraErrors);
      return;
    }

    //deleting errors
    setExtraErrors({});
    console.log("RehashForm submit →", data);
    onSubmit?.(data);
  };

  const togglePassword = (name: string) => {
    setPasswordVisible((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  return (
    <Form className={className} onSubmit={handleSubmit}>
      {fields.map((field, index) => {
        const isPasswordField =
          field.name === "password" || field.name === "confirmPassword";
        const customError = extraErrors[field.name];
        const visible = passwordVisible[field.name] ?? false;

        //making the list of inputs of rehashform into front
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
            isInvalid={isPasswordField && customError ? true : undefined}
            errorMessage={customError ?? field.errorMessage}
            labelPlacement={field.labelPlacement ?? "outside"}
            onChange={(e) => handleChange(field.name, e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, index, field.name)}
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

      <Button color="primary" type="submit">
        {submitLabel}
      </Button>
    </Form>
  );
}
