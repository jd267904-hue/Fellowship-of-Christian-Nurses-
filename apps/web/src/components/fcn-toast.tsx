'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type FcnToastDetail = {
  title?: string;
  message: string;
  kind?: 'success' | 'error' | 'info';
};

type ToastState = FcnToastDetail & { id: number };

export function notifyFCN(message: string, kind: FcnToastDetail['kind'] = 'success', title?: string) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<FcnToastDetail>('fcn:toast', { detail: { message, kind, title } }));
  }
}

export default function FcnToastHost() {
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    const listener = (event: Event) => {
      const e = event as CustomEvent<FcnToastDetail>;
      if (!e.detail) return;
      setToast({ ...e.detail, id: Date.now() + Math.random() });
    };
    window.addEventListener('fcn:toast', listener);
    return () => window.removeEventListener('fcn:toast', listener);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const duration = toast.kind === 'error' ? 5000 : 3500;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, duration);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;

  const Icon = toast.kind === 'error' ? AlertCircle : toast.kind === 'info' ? Info : CheckCircle2;

  return (
    <div
      className={'fcn-toast ' + (toast.kind ?? 'success')}
      role={toast.kind === 'error' ? 'alert' : 'status'}
      aria-live="polite"
    >
      <span className="fcn-toast-icon">
        <Icon size={22} />
      </span>
      <div className="fcn-toast-copy">
        <strong>
          {toast.title ??
            (toast.kind === 'error'
              ? 'Action needs attention'
              : toast.kind === 'info'
                ? 'Notice'
                : 'Successfully completed')}
        </strong>
        <p>{toast.message}</p>
      </div>
      <button type="button" aria-label="Dismiss notification" onClick={() => setToast(null)}>
        <X size={18} />
      </button>
    </div>
  );
}
