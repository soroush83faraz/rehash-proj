// app/test-activities/page.tsx (or wherever your test page is)
"use client";

import { useState } from "react";
import EventBottomSheet from "@/components/ui/cards/EventBottomSheet";
import RehashButton from "@/components/ui/buttons/RehashButton";
import EventDetailsCard from "@/components/ui/cards/EventDetailsCard";
import { useAuthStore } from "@/store/auth";

const mockMembers = [
  {
    id: "u1",
    name: "Ali Reza",
    avatarUrl: "https://i.pravatar.cc/100?img=1",
  },
  {
    id: "u2",
    name: "Sara",
    avatarUrl: "https://i.pravatar.cc/100?img=2",
  },
  {
    id: "u3",
    name: "Mehdi",
    avatarUrl: "https://i.pravatar.cc/100?img=3",
  },
];

const TestPage = () => {
  const [isBottomSheetOpen, setIsBottomSheetOpen] = useState(false);

  const toggleBottomSheet = () => {
    setIsBottomSheetOpen((prev) => !prev);
  };
  const { accessToken } = useAuthStore.getState();
  console.log("accessToken", accessToken);
  return (
    <div className="min-h-screen bg-gray-100 p-4 space-y-6">
      {/* Test trigger for EventBottomSheet */}
      <div className="space-y-2">
        <h2 className="text-sm font-semibold">
          تست کارت پیوستن به فعالیت (Bottom Sheet)
        </h2>
        <RehashButton
          text="تست کارت پیوستن به فعالیت"
          onClick={toggleBottomSheet}
        />
        <EventBottomSheet
          isOpen={isBottomSheetOpen}
          onClose={toggleBottomSheet}
          id="12345"
          title="دویدن در پارک"
          location="پارک لاله"
          startTime="امروز، ساعت ۱۸:۰۰"
          capacity={11}
          participantsCount={6}
        />
      </div>

      {/* Divider */}
      <hr className="border-gray-300" />

      {/* Test ActivityDetailsCard */}
      <div className="space-y-2">
        <h2 className="text-sm font-semibold">تست کارت جزئیات فعالیت</h2>
        <EventDetailsCard
          id="12345"
          name="دویدن گروهی در پارک لاله"
          description="هر هفته یک دورهمی ورزشی دوستانه برای دویدن و کشش. سطح فعالیت متوسط است و برای همه مناسب است."
          activityType="ورزشی - دویدن"
          startDateTime="دوشنبه ۱۲ آذر، ساعت ۱۸:۰۰"
          capacity={15}
          membersCount={mockMembers.length}
          locationName="پارک لاله، تهران"
          latitude={35.7175}
          longitude={51.3936}
          members={mockMembers}
          initialIsMember={false}
        />
      </div>
    </div>
  );
};

export default TestPage;
