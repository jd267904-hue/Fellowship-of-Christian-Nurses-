'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Compass,
  HeartHandshake,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { FcnCrest } from '@/components/fcn-ui';
import ThemeToggle from '@/components/theme-toggle';

const slides = [
  {
    stepLabel: 'Welcome on Board',
    eyebrow: 'FCN Unimaid · Official Platform',
    title: 'Welcome on board, nurse.',
    body: 'Your digital home for the Fellowship of Christian Nurses, University of Maiduguri Chapter — built to nurture faith, learning, and compassionate service.',
    tag: 'Faith · Knowledge · Service',
    previewTitle: 'UNIMAID Chapter Hub',
    previewSubtitle: 'Fellowship, learning & member connections in one calm space.',
    highlights: [
      { icon: HeartHandshake, label: 'Christ-centred nursing fellowship & support' },
      { icon: ShieldCheck, label: 'Private member portal with full ID controls' },
      { icon: Sparkles, label: 'Clean light and dark modes built for daily reading' },
    ],
    chips: ['100–500 Level', 'Verified Chapter', 'Alumni Network'],
  },
  {
    stepLabel: 'Study & Practice',
    eyebrow: 'Academic Excellence',
    title: 'Your nursing journey, organized.',
    body: 'Browse curated nursing handouts and Bible study resources by level, then sharpen your clinical knowledge with untimed Practice CBT and instant explanations.',
    tag: 'Study · Practice · Excel',
    previewTitle: 'Resources & Practice CBT',
    previewSubtitle: 'Structured folders for every nursing level with worked solutions.',
    highlights: [
      { icon: BookOpen, label: 'Level-organized lecture notes & study guides' },
      { icon: CheckCircle2, label: 'Untimed CBT drills with step-by-step explanations' },
      { icon: Compass, label: 'Quick filtering by course code and academic level' },
    ],
    chips: ['Bible Study', 'Nursing Notes', 'Untimed CBT'],
  },
  {
    stepLabel: 'Fellowship & Units',
    eyebrow: 'Ministry & Community',
    title: 'Connect, encourage, and serve.',
    body: 'Serve alongside brethren in ministry units, receive official notices and programme alerts, and connect safely with fellow nursing students and alumni.',
    tag: 'Connect · Encourage · Serve',
    previewTitle: 'Units, Events & Directory',
    previewSubtitle: 'Stay in sync with Evangelism, Prayer, Holistic Voices & Academics.',
    highlights: [
      { icon: Layers, label: 'Join active ministry units and follow unit posts' },
      { icon: CalendarDays, label: 'Never miss fellowship meetings, retreats or outreaches' },
      { icon: Users, label: 'Friend requests & WhatsApp links controlled by your privacy' },
    ],
    chips: ['Ministry Units', 'Community Feed', 'Events Calendar'],
  },
  {
    stepLabel: 'Ready to Begin',
    eyebrow: 'Next Steps',
    title: 'Step inside your portal.',
    body: 'Create your member profile with your photo and nursing level, sign in to an existing account, or explore public fellowship spaces straight away.',
    tag: 'Grow · Serve · Belong',
    previewTitle: 'Your Member Identity',
    previewSubtitle: 'Upload your DP, customize privacy, and enter the Members’ Portal.',
    highlights: [
      { icon: Users, label: 'Full member profile with DP, cover photo & level badge' },
      { icon: ShieldCheck, label: 'Decide who sees your phone number and reg. number' },
      { icon: ArrowRight, label: 'Seamless access to Portal, CBT, Units & EXCO spaces' },
    ],
    chips: ['Create Account', 'Sign In', 'Explore Home'],
  },
];

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const current = slides[step];
  const isFirst = step === 0;
  const isLast = step === slides.length - 1;

  function markCompleteAndGo(destination = '/') {
    try {
      window.localStorage.setItem('fcn-onboarding-complete', '1');
    } catch {
      // ignore storage failure
    }
    window.location.href = destination;
  }

  return (
    <main className="fcn-onboarding">
      <div className="fcn-onboarding-frame">
        <header className="fcn-onboarding-topbar">
          <Link href="/" className="fcn-top-brand">
            <FcnCrest size={36} />
            <span className="fcn-top-wordmark">FCN Unimaid</span>
          </Link>
          <div className="fcn-onboarding-top-actions">
            <span className="fcn-onboarding-step-pill">
              Step {step + 1} of {slides.length}
            </span>
            <ThemeToggle />
            <button type="button" className="fcn-onboarding-skip-top" onClick={() => markCompleteAndGo('/')}>
              Skip
            </button>
          </div>
        </header>

        <section className="fcn-onboarding-shell" aria-live="polite">
          <div className="fcn-onboarding-art">
            <div className="fcn-onboarding-art-head">
              <span className="fcn-onboarding-art-badge">
                0{step + 1} / 0{slides.length} · {current.stepLabel}
              </span>
            </div>

            <div className="fcn-onboarding-emblem-wrap">
              <div className="fcn-onboarding-emblem">
                <FcnCrest size={88} hd />
              </div>
              <div className="fcn-onboarding-preview-card">
                <b>{current.previewTitle}</b>
                <p>{current.previewSubtitle}</p>
                <div className="fcn-onboarding-preview-chips">
                  {current.chips.map((chip) => (
                    <span key={chip}>{chip}</span>
                  ))}
                </div>
              </div>
            </div>

            <small className="fcn-onboarding-art-tag">{current.tag}</small>
          </div>

          <div className="fcn-onboarding-copy">
            <span className="fcn-status-badge">{current.eyebrow}</span>
            <h1>{current.title}</h1>
            <p className="fcn-onboarding-lead">{current.body}</p>

            <ul className="fcn-onboarding-highlights">
              {current.highlights.map(({ icon: Icon, label }) => (
                <li key={label}>
                  <span>
                    <Icon size={16} />
                  </span>
                  <span>{label}</span>
                </li>
              ))}
            </ul>

            <div className="fcn-onboarding-progress" role="tablist" aria-label="Onboarding steps">
              {slides.map((s, i) => (
                <button
                  key={s.stepLabel}
                  type="button"
                  role="tab"
                  aria-selected={i === step}
                  aria-label={`Go to step ${i + 1}: ${s.stepLabel}`}
                  className={i === step ? 'active' : i < step ? 'completed' : ''}
                  onClick={() => setStep(i)}
                />
              ))}
            </div>

            <div className="fcn-onboarding-actions">
              <button
                type="button"
                className="fcn-onboarding-back"
                disabled={isFirst}
                onClick={() => setStep((prev) => Math.max(0, prev - 1))}
              >
                <ArrowLeft size={16} /> Back
              </button>

              <button
                type="button"
                className="fcn-pill-button"
                onClick={() => (isLast ? markCompleteAndGo('/register') : setStep((prev) => prev + 1))}
              >
                {isLast ? 'Create account' : 'Next'} <ArrowRight size={16} />
              </button>
            </div>

            <div className="fcn-onboarding-footer-links">
              <span>Already a member?</span>
              <Link href="/login" onClick={() => markCompleteAndGo('/login')}>
                Sign in
              </Link>
              <span aria-hidden="true">·</span>
              <button type="button" onClick={() => markCompleteAndGo('/')}>
                Explore FCN Home
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
