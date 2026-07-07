"use client";

import RehashButton from "@/components/ui/buttons/RehashButton";

type Props = {
  isLoading: boolean;
  text: string;
  onSubmit: () => void;
  /** label shown while loading (defaults to the create wording) */
  loadingText?: string;
};

export default function SubmitBar({
  isLoading,
  onSubmit,
  text,
  loadingText = "در حال ایجاد...",
}: Props) {
  return (
    <div
      className="fixed left-0 right-0 z-20 flex justify-center md:pr-60"
      style={{ bottom: "var(--nav-h)" }}
    >
      <div className="w-full max-w-2xl border-t border-line bg-surface px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <RehashButton
          text={isLoading ? loadingText : text}
          onPress={onSubmit}
          isLoading={isLoading}
          customSize="medium"
          className="rounded-2xl font-semibold text-[1.05rem]"
        />
      </div>
    </div>
  );
}
