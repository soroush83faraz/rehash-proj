"use client";

import RehashBackLink from "@/components/ui/navigation/RehashBackLink";

export default function AddActivityHeader() {
  return (
    <header className="px-5 pt-6 mb-4">
      <RehashBackLink href="/profile/activity" />

      <h1 className="mt-4 mb-2 text-[1.8rem] font-bold leading-[1.4] text-right">
        افزودن فعالیت جدید
      </h1>

      <p className="m-0 text-right text-[0.9rem] text-black/65">
        جزئیات فعالیت را وارد کن تا دیگران بهتر پیدایش کنند.
      </p>
    </header>
  );
}
