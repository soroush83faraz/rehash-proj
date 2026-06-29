"use client";

import React from "react";
import { ScrollShadow } from "@heroui/react";
import { MapPin } from "lucide-react";
import ActivityCard from "./cards/RehashEventCard";
import type { Event as Activity } from "@/components/map/MapClient";
interface NearActivitiesListProps {
  activities: Activity[];
}

const NearActivitiesList: React.FC<NearActivitiesListProps> = ({
  activities,
}) => {
  const [activeId, setActiveId] = React.useState<string | null>(
    activities[0]?.id ?? null,
  );

  const cardRefs = React.useRef<Record<string, HTMLDivElement | null>>({});

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.getAttribute("data-id");
          if (entry.isIntersecting && id) {
            setActiveId(id);
          }
        });
      },
      { threshold: 0.65 },
    );

    Object.values(cardRefs.current).forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  if (activities.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center py-10">
        <div className="w-14 h-14 rounded-2xl bg-content/5 flex items-center justify-center">
          <MapPin className="w-7 h-7 text-content-muted" />
        </div>
        <p className="text-content-muted text-sm">
          فعالیتی در نزدیکی تو پیدا نشد.
        </p>
      </div>
    );
  }

  return (
    <ScrollShadow hideScrollBar className="flex-1 space-y-4">
      {activities.map((activity) => (
        <div
          key={activity.id}
          ref={(el) => {
            cardRefs.current[activity.id] = el;
          }}
          data-id={activity.id}
        >
          <ActivityCard
            activity={activity}
            // onPress={(a) => console.log("selected activity:", a.id)}
          />
        </div>
      ))}
    </ScrollShadow>
  );
};

export default NearActivitiesList;
