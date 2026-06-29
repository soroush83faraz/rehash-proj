"use client";

import { Avatar, AvatarGroup } from "@heroui/react";

export type StackMember = {
  id?: string;
  name?: string;
  src?: string;
};

/**
 * Overlapping member avatars — the "fills with people" half of the Living-Pin story.
 * Built on HeroUI AvatarGroup; shows a "+N" overflow chip.
 */
export default function AvatarStack({
  members,
  max = 5,
  size = "sm",
  className,
}: {
  members: StackMember[];
  max?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <AvatarGroup
      max={max}
      total={members.length}
      size={size}
      className={className}
      renderCount={(count) => (
        <span className="ms-1 text-caption font-semibold text-content-muted">
          +{count.toLocaleString("fa-IR")}
        </span>
      )}
    >
      {members.map((m, i) => (
        <Avatar
          key={m.id ?? i}
          src={m.src}
          name={m.name}
          className="ring-2 ring-[var(--bg-surface)]"
        />
      ))}
    </AvatarGroup>
  );
}
