"use client";

import React from "react";

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

// اسنپ‌پوینت‌ها
const SNAP_POINTS = [0.35, 0.8]; // ۳۵٪ و ۸۰٪ ارتفاع صفحه
const MIN_HEIGHT = 0.35;         // از این کمتر نشه
const MAX_HEIGHT = 0.95;         // از این بیشتر نشه
const CLOSE_THRESHOLD = 0.3;     // اگر پایین‌تر از این رها شد → ببند
const SNAP_THRESHOLD = 0.08;     // اگر این‌قدر به اسنپ‌پوینت نزدیک بود → اسنپ کن

const BottomSheet: React.FC<BottomSheetProps> = ({
  isOpen,
  onClose,
  children,
}) => {
  const [height, setHeight] = React.useState<number>(SNAP_POINTS[0]); // fraction of vh

  const dragState = React.useRef({
    dragging: false,
    startY: 0,
    startHeight: SNAP_POINTS[0],
  });

  const startDrag = (clientY: number) => {
    dragState.current = {
      dragging: true,
      startY: clientY,
      startHeight: height,
    };
  };

  const updateDrag = (clientY: number) => {
    if (!dragState.current.dragging) return;

    const deltaY = dragState.current.startY - clientY; // بالا = مثبت
    const newHeight =
      dragState.current.startHeight + deltaY / window.innerHeight;

    // محدود بین MIN_HEIGHT و MAX_HEIGHT
    const clamped = Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, newHeight));
    setHeight(clamped);
  };

  const endDrag = () => {
    if (!dragState.current.dragging) return;
    dragState.current.dragging = false;

    // اگر خیلی پایین کشید، ببند
    if (height <= CLOSE_THRESHOLD) {
      onClose();
      return;
    }

    // نزدیک‌ترین اسنپ‌پوینت
    const nearest = SNAP_POINTS.reduce((prev, curr) =>
      Math.abs(curr - height) < Math.abs(prev - height) ? curr : prev
    );

    // فقط اگر به اندازه SNAP_THRESHOLD نزدیک بود، اسنپ کن
    if (Math.abs(nearest - height) <= SNAP_THRESHOLD) {
      setHeight(nearest);
    } else {
      // وگرنه همون‌جایی که هست بمونه
      setHeight(height);
    }
  };

  React.useEffect(() => {
    if (!isOpen) return;

    const handleMouseMove = (e: MouseEvent) => updateDrag(e.clientY);
    const handleMouseUp = () => endDrag();
    const handleTouchMove = (e: TouchEvent) =>
      updateDrag(e.touches[0].clientY);
    const handleTouchEnd = () => endDrag();

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("touchmove", handleTouchMove);
    window.addEventListener("touchend", handleTouchEnd);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [height, isOpen]);

  // وقتی دوباره باز می‌کنی، از اسنپ پایین شروع کن
  React.useEffect(() => {
    if (isOpen) {
      setHeight(SNAP_POINTS[0]);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    // بک‌گراند: کلیک روی این → onClose
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end bg-black/30"
      onClick={onClose}
    >
      <div
        style={{ height: `${height * 100}vh` }}
        className="bg-elevated border-t border-line rounded-t-3xl shadow-[0_-8px_30px_rgba(8,17,40,0.16)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()} // کلیک داخل شیت، به بک‌گراند نرسه
      >
        {/* handle + close */}
        <div
          className="relative flex flex-col items-center pt-2 pb-3 cursor-grab active:cursor-grabbing select-none"
          onMouseDown={(e) => startDrag(e.clientY)}
          onTouchStart={(e) => startDrag(e.touches[0].clientY)}
        >
        <div className="w-11 h-1.5 rounded-full bg-line mb-2" />
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export default BottomSheet;
