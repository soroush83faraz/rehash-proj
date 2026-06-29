"use client";

import React from "react";
import { Drawer, DrawerContent, DrawerBody, DrawerHeader } from "@heroui/react";

export type SheetAction = {
  key?: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  tone?: "default" | "danger";
  onClick?: () => void;
};

/**
 * Bottom action sheet — a list of contextual actions (reply/report/delete,
 * host moderation, etc.). RTL-aware, token-styled, dismisses on selection.
 */
export default function ActionSheet({
  isOpen,
  onOpenChange,
  title,
  actions,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  actions: SheetAction[];
}) {
  const handle = (a: SheetAction) => {
    a.onClick?.();
    onOpenChange(false);
  };

  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="bottom"
      backdrop="opaque"
      hideCloseButton
      classNames={{
        base: "bg-elevated rounded-t-[var(--radius-xl)] shadow-elev-3 max-h-[80dvh]",
      }}
    >
      <DrawerContent>
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-line" />
        {title && (
          <DrawerHeader className="text-subhead font-semibold text-content-muted">
            {title}
          </DrawerHeader>
        )}
        <DrawerBody className="pb-[calc(env(safe-area-inset-bottom)+16px)] pt-2">
          <div className="space-y-1">
            {actions.map((a) => (
              <button
                key={a.key ?? a.label}
                onClick={() => handle(a)}
                className={`flex w-full items-center gap-3 rounded-[var(--radius-md)] px-4 py-3 text-right transition-colors ${
                  a.tone === "danger"
                    ? "text-danger hover:bg-danger/10"
                    : "text-content hover:bg-content/5"
                }`}
              >
                <span className="flex min-w-[24px] items-center justify-center">
                  {a.icon}
                </span>
                <span className="flex flex-col items-start">
                  <span className="text-subhead">{a.label}</span>
                  {a.description && (
                    <span className="text-micro text-content-muted">
                      {a.description}
                    </span>
                  )}
                </span>
              </button>
            ))}
          </div>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
