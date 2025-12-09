// components/ui/icons/Icons.tsx
import { ActivityId } from "@/data/activities";
import { JSX } from "react";

type IconComponent = (props: React.SVGProps<SVGSVGElement>) => JSX.Element;

// یک آیکون ساده تر و تمیز برای همه‌ی اکتیویتی‌ها (فعلاً)
const GenericActivityIcon: IconComponent = (props) => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    {...props}
  >
    <circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.12" />
    <circle
      cx="12"
      cy="12"
      r="6.5"
      stroke="currentColor"
      strokeWidth="1.6"
      fill="none"
    />
    <path
      d="M9 10.2C9.7 10.7 10.8 11 12 11c1.2 0 2.3-.3 3-0.8M9 13.8c.7-.5 1.8-.8 3-.8 1.2 0 2.3.3 3 .8"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// اگر خواستی بعداً برای مثال فوتبال آیکون اختصاصی بزاری، اینجا عوضش کن
const FootballIcon: IconComponent = (props) => <GenericActivityIcon {...props} />;

// فعلاً همه رو به همین آیکون متصل می‌کنیم
const activityIconMap: Record<ActivityId, IconComponent> = {
  football: FootballIcon,
  futsal: FootballIcon,
  volleyball: FootballIcon,
  basketball: FootballIcon,
  badminton: FootballIcon,
  tennis: FootballIcon,
  pingpong: FootballIcon,
  running: FootballIcon,
  hiking: FootballIcon,
  cycling: FootballIcon,
  swimming: FootballIcon,
  crossfit: FootballIcon,
  gymnastics: FootballIcon,
  coffee: FootballIcon,
  cafe_hangout: FootballIcon,
  friendly_gathering: FootballIcon,
  park_walk: FootballIcon,
  friendly_walk: FootballIcon,
  cinema: FootballIcon,
  restaurant: FootballIcon,
  mafia: FootballIcon,
  picnic: FootballIcon,
  group_meal: FootballIcon,
  reading: FootballIcon,
  group_study: FootballIcon,
  chess: FootballIcon,
  puzzles: FootballIcon,
  study_planning: FootballIcon,
  discussion: FootballIcon,
};

type ActivityIconProps = {
  type: ActivityId;
} & React.SVGProps<SVGSVGElement>;

export function ActivityIcon({ type, ...props }: ActivityIconProps) {
  const Icon = activityIconMap[type] ?? GenericActivityIcon;
  return <Icon {...props} />;
}
