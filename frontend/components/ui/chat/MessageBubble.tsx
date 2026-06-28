// app/components/chat/MessageBubble.tsx
import React from "react";

export type BubbleVariant = "sent" | "received" | "system";
export type BubbleTone = "default" | "info" | "success" | "warning" | "danger";
export type BubbleShape = "single" | "first" | "middle" | "last";

export interface MessageBubbleProps {
  variant: BubbleVariant;
  tone?: BubbleTone;
  shape?: BubbleShape;
  children: React.ReactNode;
  meta?: React.ReactNode;
  showTail?: boolean;
  selected?: boolean;
  dimmed?: boolean;
  className?: string;
  onContextMenu?: React.MouseEventHandler<HTMLDivElement>;
  "data-testid"?: string;
}

export function MessageBubble({
  variant,
  tone = "default",
  shape = "single",
  children,
  meta,
  showTail,
  selected = false,
  dimmed = false,
  className,
  onContextMenu,
  "data-testid": dataTestId,
}: MessageBubbleProps) {
  const isSystem = variant === "system";
  const isSent = variant === "sent";

  // Force stable physical left/right alignment even on RTL pages
  const rowClass = cx(
    "flex w-full",
    isSystem ? "justify-center py-1" : isSent ? "justify-end" : "justify-start"
  );

  const bubbleClass = cx(
    "relative max-w-[75%] break-words px-3 py-2 text-sm leading-snug",
    "shadow-sm border",
    paletteClass(variant, tone),
    radiusClass(variant, shape),
    selected ? "ring-2 ring-gold-400/50" : "",
    dimmed ? "opacity-60" : "",
    isSystem ? "text-center px-3 py-1.5 text-xs" : "",
    className
  );

  const shouldShowTail =
    !isSystem && (showTail ?? (shape === "single" || shape === "last"));

  return (
    <div
      data-testid={dataTestId}
      className={rowClass}
      onContextMenu={onContextMenu}
      dir="ltr"
    >
      <div className={bubbleClass} dir="rtl">
        <div>{children}</div>

        {meta ? (
          <div
            className={cx(
              "mt-1 flex items-center gap-1 text-[11px] opacity-80 select-none",
              isSystem
                ? "justify-center"
                : isSent
                ? "justify-end"
                : "justify-start"
            )}
          >
            {meta}
          </div>
        ) : null}

        {shouldShowTail ? (
          <BubbleTail sent={isSent} variant={variant} tone={tone} />
        ) : null}
      </div>
    </div>
  );
}

function BubbleTail({
  sent,
  variant,
  tone,
}: {
  sent: boolean;
  variant: BubbleVariant;
  tone: BubbleTone;
}) {
  const palette = paletteClass(variant, tone);
  return (
    <span
      aria-hidden="true"
      className={cx(
        "absolute bottom-2 h-2.5 w-2.5 rotate-45 border",
        palette,
        sent ? "-right-1.5 rounded-[2px]" : "-left-1.5 rounded-[2px]"
      )}
    />
  );
}

function paletteClass(variant: BubbleVariant, tone: BubbleTone) {
  if (variant === "system")
    return "bg-elevated border-line text-content-muted";

  // ✅ Received (other people): surface bubble with line border
  const baseReceived = "bg-surface border-line text-content";

  // ✅ Sent (current user): gold accent bubble with navy text
  const baseSent = "bg-accent border-accent text-on-accent";

  const toneMapReceived: Record<BubbleTone, string> = {
    default: baseReceived,
    info: "bg-surface border-info/40 text-content",
    success: "bg-surface border-success/40 text-content",
    warning: "bg-surface border-warning/40 text-content",
    danger: "bg-surface border-danger/40 text-content",
  };

  const toneMapSent: Record<BubbleTone, string> = {
    default: baseSent,
    info: "bg-info border-info text-white",
    success: "bg-success border-success text-white",
    warning: "bg-warning border-warning text-white",
    danger: "bg-danger border-danger text-white",
  };

  return variant === "sent" ? toneMapSent[tone] : toneMapReceived[tone];
}

function radiusClass(variant: BubbleVariant, shape: BubbleShape) {
  if (variant === "system") return "rounded-full";
  const sent = variant === "sent";
  const base = "rounded-2xl";

  if (shape === "single") return base;
  if (shape === "first") return cx(base, sent ? "rounded-tr-md" : "rounded-tl-md");
  if (shape === "middle")
    return cx(
      base,
      sent ? "rounded-tr-md rounded-br-md" : "rounded-tl-md rounded-bl-md"
    );
  return cx(base, sent ? "rounded-br-md" : "rounded-bl-md");
}

function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}
