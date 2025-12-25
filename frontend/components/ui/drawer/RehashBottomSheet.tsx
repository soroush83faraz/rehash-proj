"use client";

import type { ReactNode } from "react";
import { Drawer, DrawerContent } from "@heroui/react";

type RehashBottomSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  contentClassName?: string;
};

export default function RehashBottomSheet({
  isOpen,
  onClose,
  children,
  contentClassName,
}: RehashBottomSheetProps) {
  const mergedClassName = `
    rounded-t-2xl
    p-4
    max-h-[75vh]
    overflow-y-auto
    overflow-x-hidden
    w-full
    max-w-full
    ${contentClassName ?? ""}
  `;

  return (
    <Drawer
      isOpen={isOpen}
      placement="bottom"
      hideCloseButton
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DrawerContent className={mergedClassName}>
        {/* Prevent children from forcing extra width */}
        <div className="min-w-0 max-w-full">{children}</div>
      </DrawerContent>
    </Drawer>
  );
}
