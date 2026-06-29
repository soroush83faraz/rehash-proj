"use client";

import RehashBackLink from "@/components/ui/navigation/RehashBackLink";
import RehashTitle from "@/components/ui/typography/RehashTitle";
import RehashText from "@/components/ui/typography/RehashText";

export default function AddActivityHeader() {
  return (
    <header className="px-5 pt-6 mb-4">
      <RehashBackLink href="/map" />

      <RehashTitle size="lg" className="mt-4 mb-2">
        افزودن فعالیت جدید
      </RehashTitle>

      <RehashText size="sm" muted>
        جزئیات فعالیت را وارد کن تا دیگران بهتر پیدایش کنند.
      </RehashText>
    </header>
  );
}
