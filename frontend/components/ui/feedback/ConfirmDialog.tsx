"use client";

import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
} from "@heroui/react";

/**
 * One destructive/confirm primitive reused by end-event, leave, remove-member,
 * delete-event, logout, and delete-account. Controlled via isOpen/onClose.
 */
export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "تایید",
  cancelLabel = "انصراف",
  tone = "danger",
  isLoading = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  isLoading?: boolean;
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      placement="center"
      backdrop="blur"
      dir="rtl"
      classNames={{
        base: "bg-elevated rounded-[var(--radius-xl)] shadow-elev-3 mx-4",
      }}
    >
      <ModalContent>
        <ModalHeader className="font-display text-heading text-content">
          {title}
        </ModalHeader>
        {description && (
          <ModalBody>
            <p className="text-body leading-relaxed text-content-muted">
              {description}
            </p>
          </ModalBody>
        )}
        <ModalFooter className="gap-2">
          <Button
            variant="light"
            onPress={onClose}
            isDisabled={isLoading}
            className="text-content"
          >
            {cancelLabel}
          </Button>
          <Button
            color={tone === "danger" ? "danger" : "primary"}
            onPress={onConfirm}
            isLoading={isLoading}
          >
            {confirmLabel}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
