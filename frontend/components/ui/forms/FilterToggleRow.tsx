"use client";

/**
 * Label + description + pill switch. Shared between the map filter sheet and the
 * My-Events filter sheet so both toggles look and behave identically.
 */
export default function FilterToggleRow({
  label,
  desc,
  on,
  onToggle,
}: {
  label: string;
  desc?: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex flex-col">
        <span className="text-label font-semibold text-content">{label}</span>
        {desc && <span className="text-micro text-content-muted">{desc}</span>}
      </div>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={on}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-accent" : "bg-line"}`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
            on ? "left-0.5" : "right-0.5"
          }`}
        />
      </button>
    </div>
  );
}
