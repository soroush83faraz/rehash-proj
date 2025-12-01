"use client";

import EventBottomSheet from "@/components/ui/cards/EventBottomSheet";
import RehashButton from "@/components/ui/buttons/RehashButton";
import { useState } from "react";
const Page = () => {
  const [isClicked, setIsClicked] = useState(false);

  const handleOnClick = () => {
    setIsClicked(!isClicked);
  };
  return (
    <div>
      <RehashButton text="تست کارت پیوستن به فعالیت" onClick={handleOnClick} />
      <EventBottomSheet
        isOpen={isClicked}
        onClose={handleOnClick}
        id="12345"
        title="running"
        location="Laleh Park"
        startTime="date and time"
        capacity={11}
        participantsCount={6}
      />
    </div>
  );
};

export default Page;
