// components/ui/icons/Icons.tsx
import type { ActivityId } from "@/data/activities";
import type { CSSProperties, JSX, SVGProps } from "react";

type IconComponent = (props: SVGProps<SVGSVGElement>) => JSX.Element;

// Neutral fallback for an unknown / unseeded activity id.
const GenericActivityIcon: IconComponent = (props) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.9}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...props}
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M9 10.5c.9.6 2 .9 3 .9s2.1-.3 3-.9M9 13.8c.9-.5 2-.8 3-.8s2.1.3 3 .8" />
  </svg>
);

// Activity ids that have a bundled icon in /public/activity-icons (kept in sync
// with the Activity seed / DB). Unknown ids fall back to GenericActivityIcon.
const KNOWN_ACTIVITY_IDS = new Set<string>([
  // SPORTS
  "football", "futsal", "volleyball", "basketball", "badminton", "tennis", "pingpong",
  "running", "hiking", "cycling", "swimming", "crossfit", "gymnastics",
  // FUN
  "cafe_hangout", "camping", "cinema", "gathering", "mafia", "picnic", "stroll",
  // INTELLECTUAL
  "board_game", "chess", "discussion", "group_study", "reading",
]);

type ActivityIconProps = {
  type: ActivityId;
  className?: string;
};

/**
 * Activity glyph. Renders the icon from /public/activity-icons via a CSS mask
 * tinted with `currentColor`, so it inherits the surrounding text colour (gold
 * inside the LivingPin, navy on a map pin, etc.). Sizing comes from `className`
 * (e.g. `h-7 w-7`). Unknown ids fall back to a neutral glyph.
 */
export function ActivityIcon({ type, className }: ActivityIconProps) {
  if (!KNOWN_ACTIVITY_IDS.has(type as string)) {
    return <GenericActivityIcon className={className} />;
  }

  const url = `/activity-icons/${type}.svg`;
  const style: CSSProperties = {
    WebkitMaskImage: `url("${url}")`,
    maskImage: `url("${url}")`,
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
    WebkitMaskPosition: "center",
    maskPosition: "center",
    WebkitMaskSize: "contain",
    maskSize: "contain",
  };

  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 bg-current ${className ?? ""}`}
      style={style}
    />
  );
}
