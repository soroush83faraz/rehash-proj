"use client";

import React from "react";
import { ScrollShadow } from "@heroui/react";
import ActivityCard from "../../../../components/ui/cards/RehashEventCard";
import type {Event as Activity} from "@/components/map/MapClient"
interface NearActivitiesListProps {
  activities: Activity[];
}

const NearActivitiesList: React.FC<NearActivitiesListProps> = ({
  activities,
}) => {
  const [activeId, setActiveId] = React.useState<string | null>(
    activities[0]?.id ?? null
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
      { threshold: 0.65 }
    );

    Object.values(cardRefs.current).forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  if (activities.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 text-center">
        <div className="text-5xl opacity-30">📍</div>
        <p className="text-gray-600 text-sm">
          فعالیـتی در نزدیکی شما پیدا نشد.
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
          className="border shadow-2xs border-gray-200 rounded-xl"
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
