'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ShieldCheck, UserCheck, UserPlus, XCircle } from 'lucide-react';
import { FloatingTabBar } from '@/components/fcn-ui';
import { SkeletonBox, SkeletonCardGrid } from '@/components/fcn-skeleton';
import { notifyFCN } from '@/components/fcn-toast';
import ThemeToggle from '@/components/theme-toggle';
import { logExcoAudit } from '@/lib/exco-auth';
import { EXCO_OFFICES, EXCO_PERMISSION_LABELS } from '@/lib/fcn-data';
import { supabase } from '@/lib/supabase';

type Metric = { label: string; value: string; hint: string };

type RoleCandidate = {
  id: string;
  display_name: string;
  registration_number: string;
  current_level: string;
  role: string;
  exco_office?: string | null;
  exco_approved?: boolean | null;
  exco_username?: string | null;
  exco_permissions?: string[] | null;
};

const ALL_ADMIN_PERMISSIONS = EXCO_PERMISSION_LABELS.map((p) => p.key);
const DEFAULT_EXCO_PERMISSIONS = ['view_reports', 'upload_reports'];

export default function AdminPage() {
  const [ok, setOk] = useState(false);
  const [loading, setLoading] = useState(true);
  const [metricsLoading, setMetricsLoading] = useState(Boolean(supabase));
  const [notice, setNotice] = useState('');
  const [metrics, setMetrics] = useState<Metric[]>([]);

  const [actorId, setActorId] = useState('');
  const [actorName, setActorName] = useState('Administrator');
  const [canAssignExco, setCanAssignExco] = useState(false);
  const [canAssignAdmin, setCanAssignAdmin] = useState(false);
  const [directory, setDirectory] = useState<RoleCandidate[]>([]);

  // Quick dashboard assignment selectors
  const [selectedExcoCandidateId, setSelectedExcoCandidateId] = useState('');
  const [selectedExcoOffice, setSelectedExcoOffice] = useState<string>(EXCO_OFFICES[0]);
  const [selectedAdminCandidateId, setSelectedAdminCandidateId] = useState('');
  const [roleBusy, setRoleBusy] = useState(false);

  const loadDirectory = useCallback(async () => {
    if (!supabase) return;
    const full = await supabase
      .from('profiles')
      .select('id,display_name,registration_number,current_level,role,exco_office,exco_approved,exco_username,exco_permissions')
      .order('display_name');
    let rows = (full.data ?? []) as RoleCandidate[];
    if (full.error && /column/i.test(full.error.message)) {
      const basic = await supabase
        .from('profiles')
        .select('id,display_name,registration_number,current_level,role')
        .order('display_name');
      rows = (basic.data ?? []) as RoleCandidate[];
    }
    setDirectory(rows);
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        if (!supabase) {
          setNotice('Supabase is not configured.');
          setMetricsLoading(false);
          return;
        }
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();
        if (authError || !user) {
          window.location.href = '/login';
          return;
        }

        const primaryMe = await supabase
          .from('profiles')
          .select('role,display_name,exco_permissions')
          .eq('id', user.id)
          .single();
        let meData = primaryMe.data as { role: string; display_name?: string; exco_permissions?: string[] } | null;
        let meError = primaryMe.error;
        if (meError && /column/i.test(meError.message)) {
          const fallbackMe = await supabase.from('profiles').select('role,display_name').eq('id', user.id).single();
          meData = fallbackMe.data as { role: string; display_name?: string } | null;
          meError = fallbackMe.error;
        }

        if (meError || !meData || !['executive', 'admin', 'super_admin'].includes(meData.role)) {
          setNotice('This page is for authorised administrators only.');
          setMetricsLoading(false);
          return;
        }
        if (!active) return;

        const perms = Array.isArray(meData.exco_permissions) ? meData.exco_permissions : [];
        const isCentral = ['admin', 'super_admin'].includes(meData.role);
        const canExco = isCentral || perms.includes('manage_executive_accounts');

        setActorId(user.id);
        setActorName(meData.display_name ?? 'Administrator');
        setCanAssignAdmin(isCentral);
        setCanAssignExco(canExco);
        setOk(true);
        setLoading(false);

        const [members, courses, materials, announcements, unitReqs] = await Promise.all([
          supabase.from('profiles').select('id', { count: 'exact', head: true }),
          supabase.from('courses').select('id', { count: 'exact', head: true }),
          supabase.from('study_materials').select('id', { count: 'exact', head: true }),
          supabase.from('announcements').select('id', { count: 'exact', head: true }),
          supabase.from('unit_members').select('id', { count: 'exact', head: true }).eq('membership_status', 'pending'),
        ]);

        if (canExco) {
          await loadDirectory();
        }

        if (!active) return;
        const errors = [members.error, courses.error, materials.error, announcements.error].filter(Boolean);
        setMetrics([
          { label: 'Members', value: members.count == null ? '—' : String(members.count), hint: 'Registered profiles' },
          {
            label: 'Unit requests',
            value: unitReqs.error || unitReqs.count == null ? '—' : String(unitReqs.count),
            hint: 'Pending unit approvals',
          },
          { label: 'Courses', value: courses.count == null ? '—' : String(courses.count), hint: 'Academic course records' },
          { label: 'Resources', value: materials.count == null ? '—' : String(materials.count), hint: 'Study & publications' },
          { label: 'Announcements', value: announcements.count == null ? '—' : String(announcements.count), hint: 'Fellowship notices' },
        ]);
        if (errors.length) setNotice('Admin access verified. Some counts are unavailable; inspect the modules below.');
      } finally {
        if (active) {
          setLoading(false);
          setMetricsLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [loadDirectory]);

  const pendingExcos = useMemo(
    () => directory.filter((m) => m.role === 'executive' && m.exco_approved === false),
    [directory]
  );

  const regularMembers = useMemo(
    () => directory.filter((m) => m.role === 'student'),
    [directory]
  );

  const adminEligibleMembers = useMemo(() => {
    const nonAdmins = directory.filter((m) => !['admin', 'super_admin'].includes(m.role));
    return [...nonAdmins].sort((a, b) => {
      const aExco = a.role === 'executive' ? 0 : 1;
      const bExco = b.role === 'executive' ? 0 : 1;
      if (aExco !== bExco) return aExco - bExco;
      return a.display_name.localeCompare(b.display_name);
    });
  }, [directory]);

  useEffect(() => {
    if (!selectedExcoCandidateId && regularMembers.length > 0) {
      setSelectedExcoCandidateId(regularMembers[0].id);
    }
  }, [regularMembers, selectedExcoCandidateId]);

  useEffect(() => {
    if (!selectedAdminCandidateId && adminEligibleMembers.length > 0) {
      setSelectedAdminCandidateId(adminEligibleMembers[0].id);
    }
  }, [adminEligibleMembers, selectedAdminCandidateId]);

  async function assignRole(
    target: RoleCandidate,
    nextRole: 'executive' | 'admin' | 'student',
    office?: string | null
  ) {
    if (!supabase || !canAssignExco) return;
    if (nextRole === 'admin' && !canAssignAdmin) {
      notifyFCN('Only Central Administrators can assign another user or EXCO as Admin.', 'error', 'Permission required');
      return;
    }

    setRoleBusy(true);
    const isRevoking = nextRole === 'student';
    const nextOffice = isRevoking ? null : office || target.exco_office || EXCO_OFFICES[0];
    const nextApproved = !isRevoking;
    const nextPerms = isRevoking
      ? []
      : nextRole === 'admin'
        ? ALL_ADMIN_PERMISSIONS
        : Array.isArray(target.exco_permissions) && target.exco_permissions.length > 0
          ? target.exco_permissions
          : DEFAULT_EXCO_PERMISSIONS;
    const nextUsername = isRevoking ? null : target.exco_username || target.display_name;

    try {
      const { data, error } = await supabase.functions.invoke('fcn-exco-auth', {
        body: {
          action: 'update_exco_access',
          target_user_id: target.id,
          role: nextRole,
          exco_office: nextOffice,
          exco_username: nextUsername,
          exco_approved: nextApproved,
          exco_permissions: nextPerms,
        },
      });

      if (error || !data?.success) {
        let dbErr = (
          await supabase
            .from('profiles')
            .update({
              role: nextRole,
              exco_office: nextOffice,
              exco_username: nextUsername,
              exco_approved: nextApproved,
              exco_permissions: nextPerms,
            })
            .eq('id', target.id)
        ).error;

        if (dbErr && /column/i.test(dbErr.message)) {
          dbErr = (await supabase.from('profiles').update({ role: nextRole }).eq('id', target.id)).error;
        }
        if (dbErr) throw dbErr;

        await logExcoAudit({ id: actorId, display_name: actorName }, 'assigned_role_from_admin_home', 'profile', target.id, {
          role: nextRole,
          office: nextOffice,
        });
      }

      if (nextRole === 'admin') {
        notifyFCN(`${target.display_name} is now a Central Administrator.`, 'success', 'Admin assigned');
      } else if (nextRole === 'executive') {
        notifyFCN(`${target.display_name} assigned as EXCO (${nextOffice}).`, 'success', 'EXCO assigned');
      } else {
        notifyFCN(`${target.display_name}'s EXCO request was declined.`, 'info', 'Status updated');
      }

      setSelectedExcoCandidateId('');
      setSelectedAdminCandidateId('');
      await loadDirectory();
    } catch (err) {
      notifyFCN(err instanceof Error ? err.message : 'Could not update user role.', 'error', 'Role update failed');
    } finally {
      setRoleBusy(false);
    }
  }

  const modules = [
    ['EXCO Administration Portal', 'Executive reports, semester archives, permissions, handovers & backups', '/exco'],
    ['Units & departments', 'Approve unit join requests, manage coordinators, and post unit media', '/admin/units'],
    ['Digital archives', 'Browse academic session and semester folders', '/archives'],
    ['Content studio', 'Create, publish and remove courses, announcements and events', '/admin/content'],
    ['Members & levels', 'Review profiles, assign EXCO offices and promote nursing levels', '/admin/members'],
    ['Resources & publications', 'Publish Bible studies, Christian articles and study files', '/admin/materials'],
    ['CBT question bank', 'Create questions, answer keys and explanations', '/admin/cbt'],
    ['File archive', 'Upload, publish and secure fellowship documents', '/admin/files'],
    ['Gallery', 'Arrange fellowship photos and videos by session & category', '/admin/gallery'],
    ['Community moderation', 'Review posts and comments', '/admin/community'],
    ['Event management', 'Create and publish fellowship events', '/admin/events'],
  ];

  return (
    <main className="member-page">
      <header className="topbar">
        <Link href="/dashboard" className="brand">
          <span className="brand-mark">FCN</span>
          <span>
            <b>FCN Unimaid</b>
            <small>Admin dashboard</small>
          </span>
        </Link>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <ThemeToggle />
          <Link href="/dashboard" className="text-link">
            ← Member view
          </Link>
        </div>
      </header>
      <section className="member-heading">
        <span className="eyebrow">Authorised access</span>
        <h1>
          Fellowship <em>admin.</em>
        </h1>
        <p>Live overview and tools for organising the fellowship, units, publications, and institutional records.</p>
      </section>
      {loading ? (
        <SkeletonCardGrid count={6} columns={2} />
      ) : (
        ok && (
          <>
            <section
              aria-label="Administration summary"
              style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(145px,1fr))', gap: 12, marginBottom: 24 }}
            >
              {metricsLoading
                ? ['Members', 'Unit requests', 'Courses', 'Resources', 'Announcements'].map((label) => (
                    <article key={label} className="fcn-metric-card">
                      <small>{label}</small>
                      <SkeletonBox width={54} height={32} radius={8} style={{ margin: '10px 0' }} />
                      <SkeletonBox width="75%" height={12} radius={6} />
                    </article>
                  ))
                : metrics.map((m) => (
                    <article key={m.label} className="fcn-metric-card">
                      <small>{m.label}</small>
                      <h2>{m.value}</h2>
                      <p>{m.hint}</p>
                    </article>
                  ))}
            </section>

            {canAssignExco && (
              <section className="fcn-role-manager-card" aria-label="Role and EXCO Assignment">
                <div className="fcn-role-manager-head">
                  <div>
                    <span className="eyebrow">Quick Leadership Assignment</span>
                    <h2>Assign EXCO &amp; Admin Roles</h2>
                    <p>
                      Promote registered members to the Executive Council, approve pending EXCO accounts, or assign an EXCO member as a
                      Central Administrator.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <Link href="/admin/members" className="text-link">
                      All Members ↗
                    </Link>
                    <Link href="/exco/accounts" className="text-link">
                      EXCO Directory ↗
                    </Link>
                  </div>
                </div>

                {pendingExcos.length > 0 && (
                  <div className="fcn-pending-exco-list" aria-label="Pending EXCO requests">
                    <span className="eyebrow">Pending EXCO Account Requests ({pendingExcos.length})</span>
                    {pendingExcos.map((pending) => (
                      <div key={pending.id} className="fcn-pending-exco-row">
                        <div>
                          <b>{pending.display_name}</b>
                          <small>
                            {pending.exco_office ?? 'Executive'} · {pending.registration_number || 'Self-registered EXCO'}
                          </small>
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="fcn-quick-role-btn"
                            disabled={roleBusy}
                            onClick={() => void assignRole(pending, 'executive', pending.exco_office)}
                          >
                            <CheckCircle2 size={14} /> Approve as EXCO
                          </button>
                          {canAssignAdmin && (
                            <button
                              type="button"
                              className="fcn-quick-role-btn admin"
                              disabled={roleBusy}
                              onClick={() => void assignRole(pending, 'admin', pending.exco_office)}
                            >
                              <ShieldCheck size={14} /> Assign as Admin
                            </button>
                          )}
                          <button
                            type="button"
                            className="fcn-quick-role-btn"
                            disabled={roleBusy}
                            onClick={() => void assignRole(pending, 'student', null)}
                          >
                            <XCircle size={14} /> Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="fcn-role-action-grid">
                  <div className="fcn-role-action-box">
                    <h3>
                      <UserPlus size={17} /> Assign User as EXCO
                    </h3>
                    <p>Choose a registered fellowship member and assign them an Executive Council office and EXCO Portal access.</p>
                    <label>
                      Select member
                      <select
                        value={selectedExcoCandidateId}
                        onChange={(e) => setSelectedExcoCandidateId(e.target.value)}
                        disabled={roleBusy || regularMembers.length === 0}
                      >
                        {regularMembers.length === 0 ? (
                          <option value="">All members are currently EXCO or Admin</option>
                        ) : (
                          regularMembers.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.display_name} · {m.current_level}L ({m.registration_number})
                            </option>
                          ))
                        )}
                      </select>
                    </label>
                    <label>
                      EXCO office
                      <select value={selectedExcoOffice} onChange={(e) => setSelectedExcoOffice(e.target.value)} disabled={roleBusy}>
                        {EXCO_OFFICES.map((office) => (
                          <option key={office} value={office}>
                            {office}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      className="primary-btn"
                      disabled={roleBusy || !selectedExcoCandidateId || regularMembers.length === 0}
                      onClick={() => {
                        const target = regularMembers.find((m) => m.id === selectedExcoCandidateId);
                        if (target) void assignRole(target, 'executive', selectedExcoOffice);
                      }}
                    >
                      <UserCheck size={16} /> {roleBusy ? 'Assigning…' : 'Assign User as EXCO →'}
                    </button>
                  </div>

                  {canAssignAdmin && (
                    <div className="fcn-role-action-box">
                      <h3>
                        <ShieldCheck size={17} /> Assign EXCO as Admin
                      </h3>
                      <p>Promote an existing EXCO member (or fellowship member) to full Central Administrator access.</p>
                      <label>
                        Select EXCO or member
                        <select
                          value={selectedAdminCandidateId}
                          onChange={(e) => setSelectedAdminCandidateId(e.target.value)}
                          disabled={roleBusy || adminEligibleMembers.length === 0}
                        >
                          {adminEligibleMembers.length === 0 ? (
                            <option value="">No additional EXCO or members available</option>
                          ) : (
                            adminEligibleMembers.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.display_name} · {m.role === 'executive' ? `EXCO (${m.exco_office ?? 'Officer'})` : 'Member'}
                              </option>
                            ))
                          )}
                        </select>
                      </label>
                      <button
                        type="button"
                        className="primary-btn"
                        disabled={roleBusy || !selectedAdminCandidateId || adminEligibleMembers.length === 0}
                        onClick={() => {
                          const target = adminEligibleMembers.find((m) => m.id === selectedAdminCandidateId);
                          if (target) void assignRole(target, 'admin', target.exco_office || 'Central Administrator');
                        }}
                      >
                        <ShieldCheck size={16} /> {roleBusy ? 'Updating…' : 'Assign EXCO as Admin →'}
                      </button>
                    </div>
                  )}
                </div>
              </section>
            )}

            <div className="admin-module-grid">
              {modules.map(([title, desc, url]) => (
                <Link key={title} href={url}>
                  <article>
                    <h2>{title}</h2>
                    <p>{desc}</p>
                    <span>Open module ↗</span>
                  </article>
                </Link>
              ))}
            </div>
          </>
        )
      )}
      {!loading && notice && <p className="dash-status">{notice}</p>}
      <FloatingTabBar active="profile" />
    </main>
  );
}
