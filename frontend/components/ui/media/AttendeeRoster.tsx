"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@heroui/react";
import { ChevronLeft, Users } from "lucide-react";

import RehashBottomSheet from "@/components/ui/drawer/RehashBottomSheet";
import RehashText from "@/components/ui/typography/RehashText";

export type RosterMember = {
  memberId: string;
  name: string;
  avatarUrl?: string;
};

const fa = (n: number) => n.toLocaleString("fa-IR");
const firstNameOf = (name: string) => name.trim().split(/\s+/)[0] || name;

/**
 * Attendee roster — a scrollable rail of tappable avatar+name chips linking to
 * each member's profile. Host is expected to be excluded by the caller (they are
 * featured separately). "نمایش همه" opens a full bottom-sheet list when long.
 */
export default function AttendeeRoster({
  members,
  maxVisible = 8,
}: {
  members: RosterMember[];
  maxVisible?: number;
}) {
  const [open, setOpen] = useState(false);

  if (members.length === 0) {
    return (
      <RehashText className="text-caption text-content-muted">
        هنوز کسی نپیوسته است.
      </RehashText>
    );
  }

  const visible = members.slice(0, maxVisible);
  const hasMore = members.length > maxVisible;

  return (
    <>
      <div className="-mx-1 flex items-stretch gap-2 overflow-x-auto px-1 pb-1 no-scrollbar">
        {visible.map((m) => (
          <Link
            key={m.memberId}
            href={`/profile/${m.memberId}`}
            className="flex w-[84px] shrink-0 flex-col items-center gap-2 rounded-[var(--radius-md)] bg-haze px-2 py-3 text-center transition-colors hover:bg-content/5"
          >
            <Avatar
              src={m.avatarUrl}
              name={m.name}
              className="h-16 w-16 text-large ring-2 ring-[var(--bg-surface)]"
            />
            <span className="w-full truncate text-caption font-medium text-content">
              {firstNameOf(m.name)}
            </span>
          </Link>
        ))}

        {hasMore && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex w-[84px] shrink-0 flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] bg-haze px-2 py-3 text-center transition-colors hover:bg-content/5"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/15 text-accent ring-1 ring-accent/30">
              <Users className="h-7 w-7" />
            </span>
            <span className="w-full truncate text-caption font-semibold text-content">
              همه ({fa(members.length)})
            </span>
          </button>
        )}
      </div>

      <RehashBottomSheet isOpen={open} onClose={() => setOpen(false)}>
        <div className="mb-3 flex items-center gap-2">
          <Users className="h-5 w-5 text-accent" />
          <h3 className="text-heading font-bold text-content">
            شرکت‌کننده‌ها ({fa(members.length)})
          </h3>
        </div>
        <div className="space-y-1.5">
          {members.map((m) => (
            <Link
              key={m.memberId}
              href={`/profile/${m.memberId}`}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-[var(--radius-md)] bg-haze px-3 py-2.5 transition-colors hover:bg-content/5"
            >
              <Avatar src={m.avatarUrl} name={m.name} size="md" />
              <span className="min-w-0 flex-1 truncate text-body text-content">
                {m.name}
              </span>
              <ChevronLeft className="h-4 w-4 shrink-0 text-content-muted" />
            </Link>
          ))}
        </div>
      </RehashBottomSheet>
    </>
  );
}
