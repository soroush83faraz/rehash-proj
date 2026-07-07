"use client";

import type { ReactNode } from "react";
import { Modal, ModalContent } from "@heroui/react";

type RehashBottomSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  contentClassName?: string;
};

/**
 * Responsive sheet primitive: a bottom sheet on phones (thumb-reachable) that
 * becomes a centered, width-constrained modal on tablets/desktops — so it never
 * stretches into the awkward full-width, full-height panel it used to be on
 * large screens. Built on HeroUI Modal with `placement="auto"` (bottom on
 * mobile, center on ≥sm). Children are self-contained (they bring their own
 * scroll region / footer), matching the old Drawer contract.
 */
export default function RehashBottomSheet({
  isOpen,
  onClose,
  children,
  contentClassName,
}: RehashBottomSheetProps) {
  // When a caller opts into its own layout (`!p-0 !overflow-hidden` + an inner
  // scroll container) we drop the default padding/scroll; otherwise we provide
  // the same comfortable defaults the Drawer used to.
  const contentDefaults = contentClassName
    ? contentClassName
    : "p-4 overflow-y-auto overflow-x-hidden";

  return (
    <Modal
      isOpen={isOpen}
      placement="auto"
      hideCloseButton
      scrollBehavior="inside"
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      classNames={{
        wrapper: "items-end sm:items-center",
        base: [
          // phone: full-width sheet pinned to the bottom edge
          "m-0 w-full max-w-full rounded-b-none rounded-t-2xl bg-elevated text-content",
          "max-h-[90dvh]",
          // ≥sm: detach into a centered, constrained modal
          "sm:m-4 sm:w-full sm:max-w-lg sm:rounded-2xl sm:max-h-[85vh]",
          contentDefaults,
        ].join(" "),
      }}
    >
      <ModalContent className="min-w-0 max-w-full">{children}</ModalContent>
    </Modal>
  );
}
