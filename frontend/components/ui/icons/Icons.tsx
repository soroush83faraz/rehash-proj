// ui/activityIcons.tsx
import { ActivityType } from "@/types/activity";
// اینا می‌تونن svgهای خودت باشن یا آیکون‌های یه لایبرری مثل Lucide/Material
import { PhoneIcon, CalendarIcon, CheckIcon, MailIcon, HelpCircleIcon } from "some-icon-lib";

type IconComponent = (props: React.SVGProps<SVGSVGElement>) => JSX.Element;

const activityIconMap: Record<ActivityType, IconComponent> = {
  CALL: PhoneIcon,
  MEETING: CalendarIcon,
  TASK: CheckIcon,
  EMAIL: MailIcon,
};

type ActivityIconProps = {
  type: ActivityType;
} & React.SVGProps<SVGSVGElement>;

export function ActivityIcon({ type, ...props }: ActivityIconProps) {
  const Icon = activityIconMap[type] ?? HelpCircleIcon; // fallback
  return <Icon {...props} />;
}
