import { useEffect, useRef } from "react";
import "./ConfirmDialog.css";

/**
 * Accessible modal: Escape to close, initial focus on [data-dialog-initial-focus] or confirm button, aria-modal.
 */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "primary",
  onCancel,
  onConfirm,
  confirmDisabled = false,
  children,
}) {
  const confirmRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const t = requestAnimationFrame(() => {
      const initial = panelRef.current?.querySelector(
        "[data-dialog-initial-focus]",
      );
      if (initial && typeof initial.focus === "function") initial.focus();
      else confirmRef.current?.focus?.();
    });
    return () => cancelAnimationFrame(t);
  }, [open]);

  useEffect(() => {
    if (!open || !onCancel) return;
    const onKey = (e) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="adm-dialog-backdrop"
      role="presentation"
      onClick={onCancel}
    >
      <div
        ref={panelRef}
        className="adm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="adm-dialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="adm-dialog-title" className="adm-dialog-title">
          {title}
        </h2>
        {message ? <p className="adm-dialog-message">{message}</p> : null}
        {children}
        <div className="adm-dialog-actions">
          <button
            type="button"
            className="adm-dialog-btn adm-dialog-btn--ghost"
            onClick={onCancel}
          >
            {cancelText}
          </button>
          <button
            ref={confirmRef}
            type="button"
            className={`adm-dialog-btn adm-dialog-btn--${variant}`}
            onClick={onConfirm}
            disabled={confirmDisabled}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
