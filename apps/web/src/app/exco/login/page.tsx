'use client';
import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { KeyRound, Lock, MailCheck, ShieldAlert, UserPlus } from 'lucide-react';
import { FcnCrest } from '@/components/fcn-ui';
import ThemeToggle from '@/components/theme-toggle';
import { EXCO_OFFICES } from '@/lib/fcn-data';
import { supabase } from '@/lib/supabase';

type AuthMode = 'signin' | 'register';

export default function ExcoLoginPage() {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Recovery form state
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryMsg, setRecoveryMsg] = useState('');

  // EXCO self-registration state
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regOffice, setRegOffice] = useState<string>(EXCO_OFFICES[0]);
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [registrationComplete, setRegistrationComplete] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const m = new URLSearchParams(window.location.search).get('mode');
      if (m === 'register') setMode('register');
    }
  }, []);

  async function submitSignIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage('');

    const f = new FormData(e.currentTarget);
    const identifier = String(f.get('identifier') ?? '').trim();
    const password = String(f.get('password') ?? '');

    if (!identifier || !password) {
      setMessage('Enter your registered executive name, username, or email and your password.');
      setBusy(false);
      return;
    }

    if (/^\d{2}\/01\/06\/\d{4}$/i.test(identifier)) {
      setMessage(
        'EXCO Administration Portal login requires your registered full name, executive username, or email—not your student identification number.'
      );
      setBusy(false);
      return;
    }

    if (!supabase) {
      setMessage('Supabase is not configured for this build.');
      setBusy(false);
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke('fcn-exco-auth', {
        body: { action: 'login', mode: 'exco', identifier, password },
      });

      if (!error && data?.success && data.session?.access_token && data.session?.refresh_token) {
        const { error: sessErr } = await supabase.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        });
        if (sessErr) {
          setMessage(sessErr.message);
          setBusy(false);
          return;
        }
        window.location.href = '/exco';
        return;
      }

      const ctx = (error as { context?: Response } | null)?.context;
      if (ctx && ctx.status !== 404) {
        try {
          const errBody = (await ctx.clone().json()) as { error?: string };
          if (errBody?.error) {
            setMessage(errBody.error);
            setBusy(false);
            return;
          }
        } catch {
          // ignore
        }
      }
      if (data?.error) {
        setMessage(data.error);
        setBusy(false);
        return;
      }

      // Direct Supabase Auth fallback when email is provided (or edge function isn't deployed yet)
      if (identifier.includes('@')) {
        const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
          email: identifier,
          password,
        });
        if (authErr || !authData.user) {
          setMessage(authErr?.message ?? 'Invalid credentials.');
          setBusy(false);
          return;
        }
        const primary = await supabase
          .from('profiles')
          .select('role,exco_approved')
          .eq('id', authData.user.id)
          .single();
        let prof = primary.data as { role?: string; exco_approved?: boolean } | null;
        if (primary.error && /column/i.test(primary.error.message)) {
          const fallback = await supabase.from('profiles').select('role').eq('id', authData.user.id).single();
          prof = fallback.data as { role?: string; exco_approved?: boolean } | null;
        }
        if (prof?.role === 'executive' && prof.exco_approved === false) {
          await supabase.auth.signOut();
          setMessage(
            'Your EXCO account is pending Central Administrator approval. Ask an administrator to approve your request from the Admin Dashboard.'
          );
          setBusy(false);
          return;
        }
        if (!prof || !['executive', 'admin', 'super_admin'].includes(prof.role ?? '')) {
          await supabase.auth.signOut();
          setMessage('Access denied. This account is not authorized for the EXCO Administration Portal.');
          setBusy(false);
          return;
        }
        window.location.href = '/exco';
        return;
      }

      setMessage('Sign in with your registered EXCO email address, or deploy the fcn-exco-auth Edge Function for name/username lookup.');
    } catch {
      setMessage('Could not verify executive credentials. Please try again.');
    }
    setBusy(false);
  }

  async function submitRegisterExco(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) {
      setMessage('Supabase is not configured for this build.');
      return;
    }
    const cleanName = regName.trim();
    const cleanEmail = regEmail.trim().toLowerCase();
    if (cleanName.length < 3) {
      setMessage('Enter your full name (at least 3 characters).');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setMessage('Enter a valid Gmail/email address to verify your EXCO account.');
      return;
    }
    if (regPassword.length < 8) {
      setMessage('Executive password must be at least 8 characters.');
      return;
    }

    setBusy(true);
    setMessage('');

    try {
      const { data, error } = await supabase.functions.invoke('fcn-exco-auth', {
        body: {
          action: 'register_exco_account',
          display_name: cleanName,
          exco_username: (regUsername || cleanName).trim(),
          exco_office: regOffice,
          email: cleanEmail,
          phone: regPhone.trim() || undefined,
          registration_number: regNumber.trim() || undefined,
          password: regPassword,
          redirect_to: `${window.location.origin}/exco/login`,
        },
      });

      if (!error && data?.success) {
        setRegisteredEmail(cleanEmail);
        setRegistrationComplete(true);
        setBusy(false);
        return;
      }

      const ctx = (error as { context?: Response } | null)?.context;
      if (ctx && ctx.status !== 404) {
        try {
          const errBody = (await ctx.clone().json()) as { error?: string };
          if (errBody?.error) {
            setMessage(errBody.error);
            setBusy(false);
            return;
          }
        } catch {
          // ignore
        }
      }
      if (data?.error) {
        setMessage(data.error);
        setBusy(false);
        return;
      }

      // Direct Supabase Auth signup fallback when edge function isn't deployed
      const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
        email: cleanEmail,
        password: regPassword,
        options: {
          emailRedirectTo: `${window.location.origin}/exco/login`,
          data: {
            display_name: cleanName,
            exco_office: regOffice,
            exco_username: (regUsername || cleanName).trim(),
            registration_number: regNumber.trim().toUpperCase() || undefined,
          },
        },
      });
      if (signUpErr || !signUpData.user) {
        setMessage(signUpErr?.message ?? 'Could not create EXCO account.');
        setBusy(false);
        return;
      }

      if (signUpData.session) {
        const regValue = regNumber.trim().toUpperCase() || `EX/${new Date().getFullYear().toString().slice(-2)}/${Math.floor(1000 + Math.random() * 9000)}`;
        await supabase.from('profiles').upsert(
          {
            id: signUpData.user.id,
            display_name: cleanName,
            registration_number: regValue,
            phone: regPhone.trim() || null,
            email: cleanEmail,
            current_level: '500',
            browsing_level: '500',
            role: 'executive',
            exco_office: regOffice,
            exco_username: (regUsername || cleanName).trim(),
            exco_approved: false,
            exco_permissions: ['view_reports', 'upload_reports'],
          },
          { onConflict: 'id' }
        );
      }

      setRegisteredEmail(cleanEmail);
      setRegistrationComplete(true);
    } catch {
      setMessage('Could not create your EXCO account. Please try again.');
    }
    setBusy(false);
  }

  async function sendRecovery(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !recoveryEmail.trim()) return;
    setRecoveryMsg('Sending password recovery link…');
    const { error } = await supabase.auth.resetPasswordForEmail(recoveryEmail.trim(), {
      redirectTo: `${window.location.origin}/exco/login`,
    });
    if (error) setRecoveryMsg(error.message);
    else setRecoveryMsg('If an executive email matches, a password reset link has been sent.');
  }

  return (
    <main className="auth-page">
      <div style={{ width: 'min(100%,480px)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Link href="/" className="auth-brand">
          <FcnCrest size={44} />
          <b>FCN Unimaid</b>
        </Link>
        <ThemeToggle />
      </div>

      {registrationComplete ? (
        <section className="auth-card" style={{ textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <FcnCrest size={60} hd />
          </div>
          <h1 style={{ marginTop: 18 }}>Check your Gmail inbox.</h1>
          <p style={{ lineHeight: 1.68, margin: '14px 0 18px' }}>
            A confirmation message has been sent by Supabase to <strong>{registeredEmail}</strong>. Please open your Gmail inbox (check Spam or
            Promotions if needed), click the verification link, and then return here to continue.
          </p>
          <div className="fcn-security-note" style={{ textAlign: 'left', marginBottom: 18 }}>
            <MailCheck size={16} />
            <span>
              Once verified, a Central Administrator can approve your EXCO account from the Admin Dashboard so you can enter the EXCO
              Administration Portal.
            </span>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            <button
              type="button"
              className="primary-btn full"
              onClick={() => {
                setRegistrationComplete(false);
                setMode('signin');
                setMessage('');
              }}
            >
              Proceed to Executive Sign In →
            </button>
            <Link href="/" className="text-link" style={{ justifyContent: 'center' }}>
              Return to Home
            </Link>
          </div>
        </section>
      ) : (
        <div className="auth-card">
          <span className="eyebrow">
            <Lock size={13} style={{ marginRight: 5 }} /> EXCO Administration Portal
          </span>
          <h1>{mode === 'signin' ? 'Executive sign in.' : 'Create EXCO account.'}</h1>
          <p>
            {mode === 'signin'
              ? 'Sign in with your registered full name, executive username, or email and your individual password.'
              : 'Register a new Executive Council account. Verify your Gmail link and await Central Administrator approval.'}
          </p>

          <div className="fcn-auth-tabs" role="tablist" aria-label="EXCO authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              className={mode === 'signin' ? 'active' : ''}
              onClick={() => {
                setMode('signin');
                setMessage('');
              }}
            >
              Executive Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={mode === 'register' ? 'active' : ''}
              onClick={() => {
                setMode('register');
                setShowRecovery(false);
                setMessage('');
              }}
            >
              Create EXCO Account
            </button>
          </div>

          {mode === 'signin' ? (
            <form onSubmit={submitSignIn}>
              <div className="fcn-security-note">
                <ShieldAlert size={16} />
                <span>Student identification numbers are not accepted here. Access is verified against approved executive accounts.</span>
              </div>

              <label>
                Registered full name, username, or email
                <input
                  name="identifier"
                  required
                  placeholder="Your full name, EXCO username, or email"
                  autoComplete="username"
                />
              </label>

              <label>
                Executive password
                <input name="password" required type="password" placeholder="Your individual password" autoComplete="current-password" />
              </label>

              <button className="primary-btn full" disabled={busy}>
                {busy ? 'Verifying executive access…' : 'Enter EXCO Administration Portal'} <span>→</span>
              </button>

              {message && <p className="form-notice">{message}</p>}

              <div style={{ marginTop: 14, textAlign: 'center' }}>
                <button
                  type="button"
                  className="text-link"
                  style={{ border: 0, cursor: 'pointer', fontSize: 12, fontWeight: 700 }}
                  onClick={() => setShowRecovery((v) => !v)}
                >
                  <KeyRound size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  Forgot executive password?
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={submitRegisterExco}>
              <label>
                Full name
                <input
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  required
                  minLength={3}
                  maxLength={100}
                  placeholder="e.g. Comfort Yohanna"
                />
              </label>

              <label>
                Executive login username (optional, defaults to full name)
                <input
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  maxLength={60}
                  placeholder="e.g. Comfort Yohanna"
                />
              </label>

              <label>
                EXCO Office / Portfolio
                <select value={regOffice} onChange={(e) => setRegOffice(e.target.value)}>
                  {EXCO_OFFICES.map((office) => (
                    <option key={office} value={office}>
                      {office}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Email address (Gmail for verification link)
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  required
                  placeholder="name@gmail.com"
                />
              </label>

              <label>
                Phone / WhatsApp number (optional)
                <input type="tel" value={regPhone} onChange={(e) => setRegPhone(e.target.value)} placeholder="+234 801 234 5678" />
              </label>

              <label>
                Registration number (optional)
                <input value={regNumber} onChange={(e) => setRegNumber(e.target.value)} placeholder="NN/01/06/NNNN" />
              </label>

              <label>
                Create executive password (8+ characters)
                <input
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                />
              </label>

              <button className="primary-btn full" disabled={busy}>
                <UserPlus size={16} /> {busy ? 'Creating EXCO account…' : 'Create EXCO Account →'}
              </button>

              {message && <p className="form-notice">{message}</p>}
            </form>
          )}

          <p className="modal-foot">
            Not an executive? <Link href="/login">Members&apos; Portal Login</Link> · <Link href="/">Public Home</Link>
          </p>
        </div>
      )}

      {showRecovery && mode === 'signin' && !registrationComplete && (
        <form className="auth-card" onSubmit={sendRecovery} style={{ marginTop: -8 }}>
          <span className="eyebrow">Password Recovery</span>
          <h2 style={{ fontSize: 20, margin: '8px 0' }}>Recover executive access</h2>
          <p style={{ fontSize: 12, color: 'var(--fcn-muted)' }}>
            Enter the email linked to your executive account to request a reset link, or ask the FCN Central Administrator to reset your
            password from Executive Accounts Management.
          </p>
          <label>
            Registered executive email
            <input type="email" value={recoveryEmail} onChange={(e) => setRecoveryEmail(e.target.value)} required placeholder="exco@example.com" />
          </label>
          <button className="primary-btn full" type="submit">
            Send recovery email →
          </button>
          {recoveryMsg && <p className="form-notice">{recoveryMsg}</p>}
        </form>
      )}
    </main>
  );
}
