import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function getFocusables(container) {
  return [...container.querySelectorAll(FOCUSABLE)].filter(
    (el) => !el.hasAttribute('disabled') && el.offsetParent !== null,
  );
}

/**
 * Accessible, animated modal.
 * Default: mobile bottom sheet, desktop centered.
 * Pass `centered` to always float in the middle of the screen.
 * Pass `hideHeader` when the child content provides its own close control.
 */
export function Modal({
  open,
  onClose,
  title,
  children,
  className,
  size = 'md',
  centered = false,
  hideHeader = false,
  ariaLabel,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !dialogRef.current) return;

    const dialog = dialogRef.current;
    const previouslyFocused = document.activeElement;

    const focusFirst = () => {
      const list = getFocusables(dialog);
      (list[0] || dialog).focus();
    };

    const id = requestAnimationFrame(focusFirst);

    const onKeyDown = (e) => {
      if (e.key !== 'Tab') return;
      const list = getFocusables(dialog);
      if (!list.length) {
        e.preventDefault();
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    dialog.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(id);
      dialog.removeEventListener('keydown', onKeyDown);
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [open]);

  const sizes = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  const showHeader = !hideHeader && (title || onClose);

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className={cn(
            'fixed inset-0 z-[10050] flex justify-center p-4 max-lg:pb-[calc(4.5rem+env(safe-area-inset-bottom))]',
            centered ? 'items-center' : 'items-end sm:items-center sm:p-4',
          )}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-heading/50 max-lg:bg-heading/55 lg:backdrop-blur-sm"
            aria-hidden
          />
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title && !hideHeader ? 'modal-title' : undefined}
            aria-label={ariaLabel || (title ? undefined : 'Dialog')}
            tabIndex={-1}
            initial={{ opacity: 0, y: centered ? 12 : 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: centered ? 12 : 40, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className={cn(
              'relative z-10 w-full bg-surface shadow-card-hover outline-none',
              'max-h-[min(92vh,36rem)] overflow-y-auto',
              centered ? 'mx-auto rounded-3xl' : 'rounded-t-3xl sm:rounded-3xl',
              sizes[size],
              className,
            )}
          >
            {showHeader && (
              <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-surface px-5 py-4 sm:px-6">
                {title && (
                  <h3 id="modal-title" className="text-lg font-bold text-heading">
                    {title}
                  </h3>
                )}
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className="tap-target -mr-2 ml-auto flex items-center justify-center rounded-full p-2 text-muted transition hover:bg-slate-100 hover:text-heading"
                  >
                    <X className="h-5 w-5" />
                  </button>
                )}
              </div>
            )}
            <div className={cn(hideHeader ? 'p-0' : 'px-5 py-5 sm:px-6 sm:py-6')}>{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
