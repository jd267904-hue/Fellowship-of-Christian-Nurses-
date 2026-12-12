'use client';
import Link from 'next/link';
import { ReactNode, useState } from 'react';
import { supabase } from '@/lib/supabase';
import ThemeToggle from '@/components/theme-toggle';
import {
  Home,
  BookOpen,
  MessageCircle,
  UserRound,
  ChevronLeft,
  Info,
  ArrowRight,
  MapPin,
  CalendarDays,
} from 'lucide-react';

export const fcnRoutes = {
  home: '/',
  docs: '/learning',
  chat: '/community',
  profile: '/dashboard',
  events: '/events',
  cbt: '/cbt',
  announcements: '/announcements',
  files: '/files',
  gallery: '/gallery',
};

export function FcnCrest({
  size = 44,
  className = '',
  hd: _hd = false,
}: {
  size?: number;
  className?: string;
  hd?: boolean;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      width={size}
      height={size}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="FCN Unimaid official crest"
      className={className ? `fcn-crest-img ${className}` : 'fcn-crest-img'}
      style={{
        width: size,
        height: size,
        minWidth: size,
        minHeight: size,
        aspectRatio: '1 / 1',
        flexShrink: 0,
        display: 'block',
      }}
    >
      <defs>
        <linearGradient id="fcnCrestFill" x1="0.15" y1="0.05" x2="0.85" y2="0.95">
          <stop offset="0%" stopColor="#0d6e3e" />
          <stop offset="55%" stopColor="#085530" />
          <stop offset="100%" stopColor="#04381f" />
        </linearGradient>
        <linearGradient id="fcnCrestRim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#52b97e" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#0b4628" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <path
        d="M46 24H210Q222 24 222 36V118C222 180 176 218 128 238C80 218 34 180 34 118V36Q34 24 46 24Z"
        fill="url(#fcnCrestFill)"
        stroke="url(#fcnCrestRim)"
        strokeWidth="3"
      />
      <path
        d="M54 36H202Q210 36 210 44V118C210 172 169 206 128 225C87 206 46 172 46 118V44Q46 36 54 36Z"
        fill="none"
        stroke="#dff5e6"
        strokeOpacity="0.92"
        strokeWidth="3.6"
      />
      <text
        x="128"
        y="84"
        textAnchor="middle"
        fontFamily="Georgia, 'Liberation Serif', 'DejaVu Serif', 'Times New Roman', serif"
        fontSize="40"
        fontWeight="700"
        letterSpacing="2.5"
        fill="#ffffff"
      >
        FCN
      </text>
      <g stroke="#dcf4e4" strokeWidth="2.6" strokeLinecap="round" opacity="0.92">
        <line x1="114" y1="125" x2="96" y2="107" />
        <line x1="116" y1="121" x2="104" y2="104" />
        <line x1="110" y1="127" x2="93" y2="115" />
        <line x1="142" y1="125" x2="160" y2="107" />
        <line x1="140" y1="121" x2="152" y2="104" />
        <line x1="146" y1="127" x2="163" y2="115" />
        <line x1="114" y1="155" x2="96" y2="173" />
        <line x1="110" y1="153" x2="93" y2="165" />
        <line x1="116" y1="159" x2="104" y2="176" />
        <line x1="142" y1="155" x2="160" y2="173" />
        <line x1="146" y1="153" x2="163" y2="165" />
        <line x1="140" y1="159" x2="152" y2="176" />
      </g>
      <rect x="119" y="99" width="18" height="106" rx="1.5" fill="#e1251b" />
      <rect x="80" y="131" width="96" height="18" rx="1.5" fill="#e1251b" />
    </svg>
  );
}

export function IconButton({ href, label, children }: { href?: string; label: string; children: ReactNode }) {
  const content = (
    <span className="fcn-icon-button" aria-label={label} title={label}>
      {children}
    </span>
  );
  return href ? (
    <Link href={href} aria-label={label}>
      {content}
    </Link>
  ) : (
    <button type="button" aria-label={label}>
      {content}
    </button>
  );
}

export function GlassCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={'fcn-glass-card ' + className}>{children}</section>;
}

export function PillButton({
  href,
  children,
  secondary = false,
}: {
  href: string;
  children: ReactNode;
  secondary?: boolean;
}) {
  return (
    <Link className={'fcn-pill-button' + (secondary ? ' secondary' : '')} href={href}>
      {children}
    </Link>
  );
}

export function Chip({ children, active = false }: { children: ReactNode; active?: boolean }) {
  return <span className={'fcn-chip' + (active ? ' active' : '')}>{children}</span>;
}

export function SectionHeader({ title, href }: { title: string; href?: string }) {
  return (
    <div className="fcn-section-heading">
      <h2>{title}</h2>
      {href && (
        <Link href={href} aria-label={'See ' + title}>
          <ArrowRight size={17} />
        </Link>
      )}
    </div>
  );
}

export function FloatingTabBar({ active = 'home' }: { active?: string }) {
  const items = [
    ['home', 'Home', fcnRoutes.home, Home],
    ['docs', 'Study', fcnRoutes.docs, BookOpen],
    ['chat', 'Community', fcnRoutes.chat, MessageCircle],
    ['profile', 'Portal', fcnRoutes.profile, UserRound],
  ] as const;

  return (
    <nav className="fcn-floating-nav" aria-label="Main navigation">
      {items.map(([key, label, url, Icon]) => {
        const isActive = active === key;
        return (
          <Link
            href={url}
            key={key}
            className={isActive ? 'selected' : ''}
            aria-label={label}
            aria-current={isActive ? 'page' : undefined}
            title={label}
          >
            <span className="fcn-nav-ico">
              <Icon size={18} strokeWidth={2.15} />
            </span>
            <small>{label}</small>
          </Link>
        );
      })}
    </nav>
  );
}

export function ScreenHeader({ title, back = '/dashboard' }: { title: string; back?: string }) {
  return (
    <header className="fcn-screen-header">
      <IconButton href={back} label="Go back">
        <ChevronLeft size={20} />
      </IconButton>
      <strong>{title}</strong>
      <div className="fcn-screen-actions">
        <ThemeToggle />
        <IconButton href="/announcements" label="Information">
          <Info size={18} />
        </IconButton>
      </div>
    </header>
  );
}

export function StatusBadge({ children }: { children: ReactNode }) {
  return <span className="fcn-status-badge">{children}</span>;
}

export function AvatarStack() {
  return (
    <div className="fcn-avatar-stack">
      <span>F</span>
      <span>C</span>
      <span>N</span>
      <b>50+</b>
    </div>
  );
}

export function FeatureHero({
  eyebrow,
  title,
  subtitle,
  href,
  label,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  href: string;
  label: string;
}) {
  return (
    <GlassCard className="fcn-feature-hero">
      <div className="fcn-hero-orbit" />
      <StatusBadge>{eyebrow}</StatusBadge>
      <h1>{title}</h1>
      <p>{subtitle}</p>
      <PillButton href={href}>
        {label}
        <ArrowRight size={17} />
      </PillButton>
    </GlassCard>
  );
}

export function ImmersivePostFrame({ children }: { children: ReactNode }) {
  return (
    <div className="fcn-immersive-frame">
      <div className="fcn-immersive-gradient" />
      <div className="fcn-immersive-content">{children}</div>
    </div>
  );
}

export function EventMeta({ date, location }: { date: string; location?: string | null }) {
  return (
    <div className="fcn-event-meta">
      <Chip>
        <CalendarDays size={13} />
        {date}
      </Chip>
      {location && (
        <Chip>
          <MapPin size={13} />
          {location}
        </Chip>
      )}
    </div>
  );
}

export function SecureFileButton({
  table,
  id,
  label,
}: {
  table: 'file_records' | 'study_materials';
  id: string;
  label: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function open() {
    if (!supabase) {
      setError('File access is not configured.');
      return;
    }
    setBusy(true);
    setError('');
    const { data, error: invokeError } = await supabase.functions.invoke('fcn-private-file-link', {
      body: { table, id },
    });
    if (invokeError || !data?.url) {
      setError(data?.error ?? invokeError?.message ?? 'Could not open this file.');
      setBusy(false);
      return;
    }
    window.location.assign(data.url);
    setBusy(false);
  }

  return (
    <span className="fcn-secure-file">
      <button type="button" onClick={() => void open()} disabled={busy}>
        {busy ? 'Preparing secure link…' : label}
      </button>
      {error && <small role="status">{error}</small>}
    </span>
  );
}
