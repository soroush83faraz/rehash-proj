// ui/activityIcons.tsx
import { ActivityId } from "@/data/activities";
import { ActivityType } from "@/types/activity";
import { JSX } from "react";

// ---------- جایی برای آیکون‌های واقعی ----------
// اینا رو بعداً می‌تونی از Lucide یا Material یا SVG خام جایگزین کنی
const FootballIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg {...props}></svg>
);
// -------------------------------------------------

type IconComponent = (props: React.SVGProps<SVGSVGElement>) => JSX.Element;

const activityIconMap: Record<ActivityId, IconComponent> = {
  football: FootballIcon,
  futsal: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  volleyball: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  basketball: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  badminton: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  tennis: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  pingpong: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  running: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  hiking: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  cycling: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  swimming: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  crossfit: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  gymnastics: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  coffee: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  cafe_hangout: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  friendly_gathering: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  park_walk: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  friendly_walk: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  cinema: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  restaurant: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  mafia: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  picnic: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  group_meal: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  reading: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  group_study: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  chess: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  puzzles: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  study_planning: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
  discussion: function (props: React.SVGProps<SVGSVGElement>) {
    throw new Error("Function not implemented.");
  },
};

type ActivityIconProps = {
  type: ActivityId;
} & React.SVGProps<SVGSVGElement>;

export function ActivityIcon({ type, ...props }: ActivityIconProps) {
  const Icon = activityIconMap[type] ?? FootballIcon;
  return <Icon {...props} />;
}
