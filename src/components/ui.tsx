import { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export const Spinner = ({ label = 'लोड हो रहा है…' }: { label?: string }) => (
  <div className="flex items-center justify-center gap-2 py-16 text-slate-500 text-sm">
    <Loader2 className="w-5 h-5 animate-spin" /> {label}
  </div>
);

export const Empty = ({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) => (
  <div className="card px-6 py-12 text-center">
    {icon && <div className="mx-auto mb-3 w-12 h-12 rounded-2xl bg-slate-100 dark:bg-white/5 grid place-items-center text-slate-400">{icon}</div>}
    <p className="font-display text-lg font-semibold">{title}</p>
    {text && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{text}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const PageTitle = ({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) => (
  <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
    <div>
      <h1 className="text-2xl sm:text-[28px] font-bold leading-tight">{title}</h1>
      {sub && <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{sub}</p>}
    </div>
    {right}
  </div>
);

export const Field = ({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) => (
  <label className="block">
    <span className="label">{label}</span>
    {children}
    {hint && <span className="block text-xs text-slate-400 mt-1">{hint}</span>}
  </label>
);

export const Toggle = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button type="button" onClick={() => onChange(!checked)} className="flex items-center gap-3 text-sm font-medium text-left">
    <span className={`relative w-10 h-6 rounded-full transition shrink-0 ${checked ? 'bg-brand-600' : 'bg-slate-300 dark:bg-white/20'}`}>
      <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[18px]' : 'left-0.5'}`} />
    </span>
    {label}
  </button>
);

export const Modal = ({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) =>
  !open ? null : (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink-950/60 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div
        className={`card w-full ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'} max-h-[92vh] overflow-y-auto rounded-b-none sm:rounded-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white/95 dark:bg-ink-900/95 backdrop-blur px-5 py-4 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="btn-ghost !px-2 !py-1 text-lg leading-none">×</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );

export const Logo = ({ light = false }: { light?: boolean }) => (
  <span className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${light ? 'bg-white/10' : 'bg-ink-900 dark:bg-white/10'}`}>
    <svg viewBox="0 0 64 64" className="w-6 h-6">
      <path d="M40 20a14 14 0 1 0 0 24" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      <circle cx="45" cy="32" r="5" fill="#f5821f" />
    </svg>
  </span>
);
