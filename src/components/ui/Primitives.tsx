import React, { useEffect, useState } from 'react';
import { Film, ImageOff, Play, X } from 'lucide-react';
import { FamilyMember } from '../../types/familyNest';

export const Avatar: React.FC<{
  member: Pick<FamilyMember, 'name' | 'initials' | 'avatarTone'>;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}> = ({ member, size = 'md', className = '' }) => {
  const sizeClass =
    size === 'xs'
      ? 'w-7 h-7 text-[10px]'
      : size === 'sm'
      ? 'w-9 h-9 text-xs'
      : size === 'md'
      ? 'w-11 h-11 text-sm'
      : size === 'lg'
      ? 'w-14 h-14 text-base'
      : 'w-20 h-20 text-xl';

  return (
    <div
      className={`${sizeClass} rounded-full flex items-center justify-center font-display font-semibold text-white shrink-0 select-none ring-2 ring-white/80 dark:ring-white/25 shadow-sm ${className}`}
      style={{
        background: `linear-gradient(155deg, ${member.avatarTone}ee 0%, ${member.avatarTone} 100%)`,
      }}
      title={member.name}
      aria-label={member.name}
    >
      {member.initials}
    </div>
  );
};

export const SafeImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}> = ({ src, alt, className = '', loading = 'lazy' }) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-[var(--fn-surface-2)] text-[var(--fn-text-muted)] ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="w-5 h-5 opacity-60" />
        <span className="text-[11px] font-medium px-3 text-center truncate max-w-full">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const SafeVideoThumb: React.FC<{
  src: string;
  alt: string;
  className?: string;
  showPlayBadge?: boolean;
}> = ({ src, alt, className = '', showPlayBadge = true }) => {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-[#0f172a] ${className}`}>
      {failed || !src ? (
        <div
          className="w-full h-full flex flex-col items-center justify-center gap-2 text-white/75"
          role="img"
          aria-label={alt}
        >
          <Film className="w-7 h-7 opacity-80" />
          <span className="text-xs font-medium px-3 text-center truncate max-w-full">Video</span>
        </div>
      ) : (
        <video
          src={`${src}#t=0.1`}
          muted
          playsInline
          preload="metadata"
          aria-label={alt}
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      )}
      {showPlayBadge && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-black/55 backdrop-blur-md border border-white/35 text-white flex items-center justify-center shadow-lg">
            <Play className="w-5 h-5 fill-white ml-0.5" />
          </div>
        </div>
      )}
    </div>
  );
};

export const SectionHeading: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, action, className = '' }) => (
  <div className={`flex items-end justify-between gap-4 px-1 ${className}`}>
    <div className="min-w-0">
      <h2 className="font-display text-[21px] md:text-[23px] font-bold tracking-tight text-[var(--fn-text)]">
        {title}
      </h2>
      {subtitle && (
        <p className="text-sm text-[var(--fn-text-muted)] mt-0.5">{subtitle}</p>
      )}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className = '',
}: {
  options: { id: T; label: string; count?: number }[];
  value: T;
  onChange: (val: T) => void;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex items-center gap-1 p-1 rounded-full fn-glass-control overflow-x-auto max-w-full no-scrollbar ${className}`}
      role="tablist"
    >
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={`min-h-[36px] px-4 py-1.5 rounded-full text-xs md:text-[13px] font-medium whitespace-nowrap shrink-0 fn-tap ${
              active
                ? 'fn-glass-lens text-[var(--fn-text)] font-semibold'
                : 'text-[var(--fn-text-secondary)] hover:text-[var(--fn-text)]'
            }`}
          >
            {opt.label}
            {typeof opt.count === 'number' && (
              <span className="ml-1.5 text-[11px] opacity-60 tabular-nums">{opt.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export const BottomSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ open, onClose, title, subtitle, children, maxWidthClass = 'max-w-xl' }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/40 backdrop-blur-md animate-fade-in p-2 md:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[88vh] flex flex-col fn-glass-sheet rounded-[32px] animate-sheet-in overflow-hidden`}
      >
        <div className="md:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[var(--fn-text-muted)]/35" />
        </div>
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--fn-border)]">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-semibold tracking-tight text-[var(--fn-text)] truncate">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-[var(--fn-text-muted)] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[44px] min-w-[44px] -mr-1 rounded-full fn-glass-control flex items-center justify-center text-[var(--fn-text)] hover:opacity-90 fn-tap"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))] overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, description, confirmLabel = 'Confirm', destructive, onConfirm, onCancel }) => (
  <BottomSheet open={open} onClose={onCancel} title={title} maxWidthClass="max-w-md">
    <p className="text-sm text-[var(--fn-text-secondary)] leading-relaxed">{description}</p>
    <div className="mt-6 flex items-center justify-end gap-2.5">
      <button
        type="button"
        onClick={onCancel}
        className="min-h-[44px] px-5 py-2 rounded-full text-sm font-medium text-[var(--fn-text)] fn-glass-control fn-tap whitespace-nowrap"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={() => {
          onConfirm();
          onCancel();
        }}
        className={`min-h-[44px] px-5 py-2 rounded-full text-sm font-medium whitespace-nowrap fn-tap ${
          destructive
            ? 'bg-gradient-to-b from-[#d14836] to-[#b33a2b] text-white shadow-md'
            : 'fn-btn-accent'
        }`}
      >
        {confirmLabel}
      </button>
    </div>
  </BottomSheet>
);

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="fn-card flex flex-col items-center justify-center text-center py-12 px-6 rounded-[28px]">
    <div className="w-14 h-14 rounded-[20px] bg-[var(--fn-accent-soft)] text-[var(--fn-accent)] flex items-center justify-center mb-4 shadow-inner">
      {icon}
    </div>
    <h3 className="font-display text-base font-semibold text-[var(--fn-text)]">{title}</h3>
    <p className="text-sm text-[var(--fn-text-muted)] max-w-sm mt-1.5 leading-relaxed">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (val: boolean) => void;
  label: string;
  description?: string;
}> = ({ checked, onChange, label, description }) => (
  <div className="flex items-center justify-between gap-4 py-3.5">
    <div className="min-w-0">
      <div className="text-[15px] font-semibold text-[var(--fn-text)]">{label}</div>
      {description && <div className="text-sm text-[var(--fn-text-muted)] mt-0.5 leading-snug">{description}</div>}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-[52px] h-[31px] rounded-full shrink-0 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fn-accent)] ${
        checked
          ? 'bg-[var(--fn-accent)] shadow-inner'
          : 'bg-[var(--fn-text-muted)]/25 shadow-inner'
      }`}
    >
      <span
        className={`block w-[27px] h-[27px] rounded-full bg-white shadow-md transform transition-transform duration-200 ${
          checked ? 'translate-x-[23px]' : 'translate-x-[2px]'
        }`}
      />
    </button>
  </div>
);

export const DemoNote: React.FC<{ text: string; className?: string }> = ({ text, className = '' }) => (
  <p className={`text-xs text-[var(--fn-text-muted)] leading-relaxed px-1 ${className}`}>
    {text}
  </p>
);

export const PrimaryButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' }
> = ({ variant = 'primary', className = '', children, ...props }) => {
  const styles =
    variant === 'primary'
      ? 'fn-btn-accent'
      : variant === 'secondary'
      ? 'fn-glass-control text-[var(--fn-text)]'
      : 'text-[var(--fn-text-secondary)] hover:text-[var(--fn-text)] hover:bg-[var(--fn-surface-2)]/70';

  return (
    <button
      type="button"
      {...props}
      className={`min-h-[48px] px-5 py-2.5 rounded-full text-[15px] font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 fn-tap disabled:opacity-50 ${styles} ${className}`}
    >
      {children}
    </button>
  );
};
