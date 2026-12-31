import { useEffect, useRef } from "react";

/** Slides up from the bottom. Stays mounted while closed, so work inside it can finish. */
export default function BottomSheet({ open, onClose, label, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className="sheet m-0 mx-auto mt-auto w-full max-w-md bg-transparent p-0"
    >
      <div className="max-h-[92dvh] overflow-y-auto rounded-t-[28px] bg-white px-1 pb-[max(env(safe-area-inset-bottom),12px)] pt-1">{children}</div>
    </dialog>
  );
}
