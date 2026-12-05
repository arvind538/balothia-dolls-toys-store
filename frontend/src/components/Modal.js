'use client';
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

// Responsive popup: a bottom sheet on phones, a centred dialog on tablets and desktops.
// Animates in and out. Closes on Escape, a backdrop click, or the X button.
export default function Modal({ open, onClose, title, subtitle, children, footer, size = 'md', icon: Icon }) {
    const [mounted, setMounted] = useState(open);
    const [show, setShow] = useState(false);

    useEffect(() => {
        if (open) {
            setMounted(true);
            const raf = requestAnimationFrame(() => setShow(true));
            return () => cancelAnimationFrame(raf);
        }
        setShow(false);
        const t = setTimeout(() => setMounted(false), 220);
        return () => clearTimeout(t);
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e) => e.key === 'Escape' && onClose();
        const prevOverflow = document.body.style.overflow;
        document.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prevOverflow;
        };
    }, [open, onClose]);

    if (!mounted) return null;

    const widths = {
        sm: 'sm:max-w-md',
        md: 'sm:max-w-lg',
        lg: 'sm:max-w-2xl',
        xl: 'sm:max-w-4xl',
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
            className={`fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/55 backdrop-blur-[2px] transition-opacity duration-200 sm:items-center sm:p-5 ${show ? 'opacity-100' : 'opacity-0'
                }`}
        >
            <div
                className={`flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl ring-1 ring-black/5 transition-all duration-200 ease-out sm:h-auto sm:max-h-[90vh] sm:rounded-2xl ${widths[size] || widths.md
                    } ${show ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-8 scale-[0.98] opacity-0 sm:translate-y-0'}`}
            >
                <div className="flex justify-center pt-2 sm:hidden">
                    <span className="h-1.5 w-10 rounded-full bg-slate-300" />
                </div>

                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-5 py-3.5 sm:py-4">
                    <div className="flex min-w-0 items-start gap-3">
                        {Icon && (
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
                                <Icon size={18} />
                            </span>
                        )}
                        <div className="min-w-0">
                            <h2 className="truncate text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">{title}</h2>
                            {subtitle && <p className="mt-0.5 truncate text-xs text-slate-500">{subtitle}</p>}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 active:scale-95"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>

                {footer && <div className="shrink-0 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5">{footer}</div>}
            </div>
        </div>
    );
}