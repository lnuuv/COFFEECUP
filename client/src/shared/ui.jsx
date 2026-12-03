import { useEffect, useRef } from 'react';

export const cn = (...parts) => parts.filter(Boolean).join(' ');

let openDialogs = 0;
const lockScroll = (on) => {
  openDialogs += on ? 1 : -1;
  document.documentElement.style.overflow = openDialogs > 0 ? 'hidden' : '';
};

// A modal built on the native <dialog>: focus is trapped, Esc closes it, and focus returns to the button that opened it.
// "drawer" slides in from the end side (right in English, left in Arabic).
export function Dialog({ open, onClose, title, drawer = false, wide = false, labelClose = 'Close', children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return undefined;
    if (open && !d.open) { d.showModal(); lockScroll(true); }
    if (!open && d.open) { d.close(); lockScroll(false); }
    return () => { if (d.open) { d.close(); lockScroll(false); } };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={title ? 'dlg-title' : undefined}
      onClose={() => onClose && onClose()}
      onClick={(e) => { if (e.target === e.currentTarget) onClose && onClose(); }}
      className={cn(drawer && 'm-0 ms-auto h-full max-h-full w-[min(420px,100%)] rounded-none', wide && 'w-[min(720px,calc(100%-24px))]')}
    >
      {open && (
        <div className="grid content-start gap-3.5 p-5">
          <div className="flex items-center justify-between gap-2.5">
            {title ? <h2 id="dlg-title" className="m-0 text-3xl">{title}</h2> : <span />}
            <button type="button" className="btn btn-ghost px-3 py-1" onClick={onClose} aria-label={labelClose}>×</button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

export const Field = ({ label, children, className }) => (
  <label className={cn('field', className)}><span>{label}</span>{children}</label>
);

export const Check = ({ children, ...props }) => (
  <label className="flex items-center gap-2 font-medium"><input type="checkbox" className="h-4 w-4 accent-cb" {...props} />{children}</label>
);
