import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ShoppingBag, RefreshCw, CheckCircle2, Clock,
  Building2, Mail, Phone, CalendarDays, BellRing,
  ShoppingCart, PackageCheck, AlertCircle, Search, X, XCircle, AlarmClock
} from 'lucide-react';
import Header from '../components/common/Header';
import Pagination from '../components/common/Pagination';
import { fetchRequests, updatePurchaseStatus } from '../services/sheetsService';
import {
  PRIORITY_CONFIG, STATUS_CONFIG, PURCHASE_CONFIG, PURCHASE_OPTIONS,
  urgencyScore, formatDate, getPurchaseDueInfo
} from '../utils/helpers';

const PER_PAGE = 10;

// Normalise legacy values (e.g. old "RECEIVED") into the 3-state model
function normPurchase(v) {
  const raw = String(v || 'NO').toUpperCase();
  if (raw === 'RECEIVED') return 'YES';
  return PURCHASE_OPTIONS.includes(raw) ? raw : 'NO';
}

// ── The three purchase tabs required by the workflow ──
const TABS = [
  { key: 'YES',  label: 'Purchase Required',     short: 'Yes',  icon: ShoppingCart, color: '#D97706', bg: '#FFFBEB', border: '#FCD34D' },
  { key: 'NO',   label: 'Purchase Not Required', short: 'No',   icon: XCircle,      color: '#DC2626', bg: '#FEF2F2', border: '#FCA5A5' },
  { key: 'DONE', label: 'Purchase Completed',    short: 'Done', icon: PackageCheck, color: '#059669', bg: '#ECFDF5', border: '#6EE7B7' },
];

// ── Quick purchase status selector with instant-save ──
function PurchaseStatusToggle({ ticket, onUpdated }) {
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const value = normPurchase(ticket.purchaseRequired);

  async function choose(opt) {
    if (opt === value || saving) return;
    setSaving(true);
    setFailed(false);
    try {
      await updatePurchaseStatus(ticket.ticketId, opt);
      onUpdated && onUpdated(ticket.ticketId, opt);
    } catch (err) {
      console.error(err);
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      {failed && (
        <span style={{ fontSize: '0.6875rem', color: '#DC2626', display: 'flex', alignItems: 'center', gap: 3 }}>
          <AlertCircle size={11} /> Failed
        </span>
      )}
      <div style={{ display: 'flex', gap: 4 }}>
        {PURCHASE_OPTIONS.map(opt => {
          const pc  = PURCHASE_CONFIG[opt];
          const sel = value === opt;
          return (
            <button
              key={opt}
              onClick={() => choose(opt)}
              disabled={saving}
              title={`Set purchase status: ${pc.label}`}
              style={{
                padding: '5px 12px', borderRadius: 'var(--r-full)',
                border: `1.5px solid ${sel ? pc.border : 'var(--border)'}`,
                background: sel ? pc.bg : 'white',
                color: sel ? pc.color : 'var(--muted)',
                fontSize: '0.75rem', fontWeight: sel ? 700 : 500,
                cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.6 : 1, transition: 'all 0.15s'
              }}
            >
              {saving && sel ? '…' : pc.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Single purchase ticket card ──
function PurchaseCard({ ticket, onUpdated }) {
  const pCfg = PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.Medium;
  const sCfg = STATUS_CONFIG[ticket.status]     || STATUS_CONFIG['Open'];
  const raw  = normPurchase(ticket.purchaseRequired);
  const due  = getPurchaseDueInfo(ticket);
  const alert = due && due.state !== 'scheduled';

  return (
    <div style={{
      background: 'white',
      border: `1px solid ${alert ? due.border : raw === 'DONE' ? '#6EE7B7' : 'var(--border)'}`,
      borderLeft: `4px solid ${alert ? due.color : pCfg.color}`,
      borderRadius: 'var(--r-md)',
      padding: '18px 20px',
      display: 'flex', flexDirection: 'column', gap: 12,
      boxShadow: alert && due.state === 'overdue'
        ? '0 2px 14px rgba(220,38,38,0.14)'
        : '0 2px 8px rgba(0,0,0,0.04)',
      transition: 'box-shadow 0.18s',
      animation: 'fadeIn 0.2s ease',
      opacity: raw === 'DONE' ? 0.8 : 1
    }}
    onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.1)'}
    onMouseLeave={e => e.currentTarget.style.boxShadow = alert && due.state === 'overdue' ? '0 2px 14px rgba(220,38,38,0.14)' : '0 2px 8px rgba(0,0,0,0.04)'}
    >
      {/* Due alert strip */}
      {alert && (
        <div style={{
          margin: '-18px -20px 0', padding: '8px 20px',
          background: due.bg, borderBottom: `1px solid ${due.border}`,
          borderRadius: 'var(--r-md) var(--r-md) 0 0',
          display: 'flex', alignItems: 'center', gap: 8,
          fontSize: '0.8125rem', fontWeight: 700, color: due.color
        }}>
          <BellRing size={14} />
          {due.state === 'overdue'
            ? `Planned date passed — ${due.label}. Verify whether the purchase was completed.`
            : due.state === 'dueToday'
            ? 'Planned date is TODAY — check if the purchase is complete.'
            : `Purchase follow-up ${due.label.toLowerCase()}.`}
        </div>
      )}

      {/* Row 1: Badges + Purchase toggle */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span className="ticket-id">{ticket.ticketId}</span>
        <span className="badge badge-dept"><Building2 size={9} />{ticket.department}</span>
        <span className={`badge badge-priority-${ticket.priority}`}>{ticket.priority}</span>
        <span className="badge" style={{ background: sCfg.bg, color: sCfg.color, border: `1px solid ${sCfg.color}40` }}>
          {ticket.status}
        </span>
        <span style={{ marginLeft: 'auto' }}>
          <PurchaseStatusToggle ticket={ticket} onUpdated={onUpdated} />
        </span>
      </div>

      {/* Row 2: Name + Issue */}
      <div>
        <div style={{ fontWeight: 700, color: 'var(--ink-1)', fontSize: '0.9375rem', marginBottom: 3 }}>
          {ticket.name}
        </div>
        <div style={{ color: 'var(--ink-2)', fontSize: '0.875rem', lineHeight: 1.5 }}>
          {ticket.issue}
        </div>
        {ticket.remarks && (
          <div style={{
            marginTop: 8, padding: '8px 12px',
            background: 'var(--surface)', borderRadius: 'var(--r-sm)',
            borderLeft: '3px solid var(--primary)',
            fontSize: '0.8125rem', color: 'var(--ink-3)'
          }}>
            <strong style={{ color: 'var(--primary)' }}>Admin Note:</strong> {ticket.remarks}
          </div>
        )}
      </div>

      {/* Row 3: Meta */}
      <div className="request-meta">
        <span className="meta-item"><Mail size={11} />{ticket.email}</span>
        <span className="meta-item"><Phone size={11} />{ticket.contactNumber || '—'}</span>
        <span className="meta-item"><CalendarDays size={11} />Raised: {formatDate(ticket.timestamp || ticket.createdAt)}</span>
        {ticket.plannedDate && (
          <span className="meta-item" style={{ color: alert ? due.color : 'var(--primary)', fontWeight: 600 }}>
            <Clock size={11} />Planned: {ticket.plannedDate}{due ? ` (${due.label})` : ''}
          </span>
        )}
      </div>
    </div>
  );
}

export default function PurchasesPage() {
  const [requests, setRequests] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [lastSync, setLastSync] = useState(null);
  const [search,   setSearch]   = useState('');
  const [page,     setPage]     = useState(1);

  // Tab is URL-driven so dashboard cards can deep-link (e.g. /admin/purchases?tab=YES)
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = String(searchParams.get('tab') || 'YES').toUpperCase();
  const tab = TABS.some(t => t.key === tabParam) ? tabParam : 'YES';

  function setTab(key) {
    setSearchParams({ tab: key }, { replace: true });
    setPage(1);
  }

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = await fetchRequests();
      setRequests(data);
      setLastSync(new Date());
    } catch (err) {
      setError('Failed to load. Check your connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const iv = setInterval(() => load(true), 90000);
    return () => clearInterval(iv);
  }, [load]);

  function handleUpdated(ticketId, newValue) {
    setRequests(prev => prev.map(r =>
      r.ticketId === ticketId ? { ...r, purchaseRequired: newValue } : r
    ));
  }

  // ── Group tickets by purchase status ──
  const groups = useMemo(() => {
    const g = { YES: [], NO: [], DONE: [] };
    for (const r of requests) g[normPurchase(r.purchaseRequired)].push(r);
    for (const k of Object.keys(g)) g[k].sort((a, b) => urgencyScore(a) - urgencyScore(b));
    return g;
  }, [requests]);

  // ── Purchase follow-up notifications (pending purchases with planned dates) ──
  const followUps = useMemo(() => {
    const withDue = groups.YES
      .map(t => ({ ticket: t, due: getPurchaseDueInfo(t) }))
      .filter(x => x.due);
    return {
      overdue:     withDue.filter(x => x.due.state === 'overdue'),
      dueToday:    withDue.filter(x => x.due.state === 'dueToday'),
      approaching: withDue.filter(x => x.due.state === 'approaching'),
      noDate:      groups.YES.filter(t => !t.plannedDate),
    };
  }, [groups]);

  const alertCount = followUps.overdue.length + followUps.dueToday.length + followUps.approaching.length;

  // Active tab list + search
  const filtered = groups[tab].filter(r => {
    if (search) {
      const q = search.toLowerCase();
      const hay = `${r.ticketId} ${r.name} ${r.email} ${r.department} ${r.issue}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const pageItems = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const activeTab = TABS.find(t => t.key === tab);

  return (
    <>
      <Header hideAdminButton />
      <div className="admin-page">
        <div className="admin-content">

          {/* ── Page Header ── */}
          <div className="admin-page-title" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: '#FFF7ED', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ShoppingBag size={18} color="#C2410C" />
                </div>
                <h2 style={{ color: 'var(--ink-1)' }}>Purchase Tracker</h2>
              </div>
              <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>
                {lastSync
                  ? `Pending purchases reappear automatically when their planned date arrives · Last synced: ${lastSync.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}`
                  : 'Loading…'}
              </p>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => load()} disabled={loading}
              style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, marginTop: 4 }}>
              <RefreshCw size={14} style={loading ? { animation: 'spin 0.8s linear infinite' } : {}} />
              {loading ? 'Syncing…' : 'Refresh'}
            </button>
          </div>

          {/* ── Error ── */}
          {error && (
            <div style={{
              background: '#FEF2F2', border: '1px solid #FCA5A5',
              borderRadius: 'var(--r)', padding: '12px 16px',
              marginBottom: 16, fontSize: '0.875rem', color: '#DC2626',
              display: 'flex', alignItems: 'center', gap: 10
            }}>
              <AlertCircle size={15} style={{ flexShrink: 0 }} />{error}
            </div>
          )}

          {loading && requests.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--muted)' }}>
              <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: '#C2410C', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
              <p>Loading purchase requests…</p>
            </div>
          ) : (
            <>
              {/* ── Purchase notifications panel ── */}
              {alertCount > 0 && (
                <div style={{
                  background: 'white', border: '1px solid #FCA5A5', borderTop: '3px solid #DC2626',
                  borderRadius: 'var(--r-lg)', padding: '16px 20px', marginBottom: 20,
                  boxShadow: '0 2px 10px rgba(220,38,38,0.08)', animation: 'fadeIn 0.25s ease'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <AlarmClock size={18} color="#DC2626" />
                    <strong style={{ fontSize: '0.9375rem', color: 'var(--ink-1)' }}>
                      Purchase Follow-ups — {alertCount} need{alertCount === 1 ? 's' : ''} attention
                    </strong>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {followUps.overdue.map(({ ticket, due }) => (
                      <button key={ticket.ticketId} onClick={() => { setTab('YES'); setSearch(ticket.ticketId); }}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 8, width: '100%',
                          background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: 'var(--r)',
                          padding: '8px 12px', fontSize: '0.8125rem', color: '#991B1B',
                          cursor: 'pointer', textAlign: 'left'
                        }}>
                        <span style={{ fontWeight: 800, flexShrink: 0 }}>🔴 OVERDUE</span>
                        <span className="ticket-id" style={{ flexShrink: 0 }}>{ticket.ticketId}</span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {ticket.name} — planned {ticket.plannedDate} ({due.label}). Still marked as pending purchase.
                        </span>
                      </button>
                    ))}
                    {followUps.dueToday.map(({ ticket }) => (
                      <button key={ticket.ticketId} onClick={() => { setTab('YES'); setSearch(ticket.ticketId); }}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 8, width: '100%',
                          background: '#FFF7ED', border: '1px solid #FDBA74', borderRadius: 'var(--r)',
                          padding: '8px 12px', fontSize: '0.8125rem', color: '#9A3412',
                          cursor: 'pointer', textAlign: 'left'
                        }}>
                        <span style={{ fontWeight: 800, flexShrink: 0 }}>🟠 DUE TODAY</span>
                        <span className="ticket-id" style={{ flexShrink: 0 }}>{ticket.ticketId}</span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {ticket.name} — planned date is today. Verify purchase completion.
                        </span>
                      </button>
                    ))}
                    {followUps.approaching.map(({ ticket, due }) => (
                      <button key={ticket.ticketId} onClick={() => { setTab('YES'); setSearch(ticket.ticketId); }}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 8, width: '100%',
                          background: '#FFFBEB', border: '1px solid #FCD34D', borderRadius: 'var(--r)',
                          padding: '8px 12px', fontSize: '0.8125rem', color: '#92400E',
                          cursor: 'pointer', textAlign: 'left'
                        }}>
                        <span style={{ fontWeight: 800, flexShrink: 0 }}>🟡 UPCOMING</span>
                        <span className="ticket-id" style={{ flexShrink: 0 }}>{ticket.ticketId}</span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {ticket.name} — {due.label.toLowerCase()} ({ticket.plannedDate}).
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ── The three workflow tabs ── */}
              <div className="purchase-tabs" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
                {TABS.map(({ key, label, icon: Icon, color, bg, border }) => {
                  const sel = tab === key;
                  const alerts = key === 'YES' ? followUps.overdue.length + followUps.dueToday.length : 0;
                  return (
                    <button key={key}
                      onClick={() => setTab(key)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 12,
                        padding: '16px 18px', background: sel ? color : bg,
                        border: `2px solid ${sel ? color : border}`,
                        borderRadius: 'var(--r-md)', cursor: 'pointer', textAlign: 'left',
                        transition: 'all 0.18s', boxShadow: sel ? `0 4px 14px ${color}40` : 'none',
                        transform: sel ? 'translateY(-2px)' : 'none', position: 'relative'
                      }}>
                      <span style={{ color: sel ? 'white' : color }}><Icon size={20} /></span>
                      <div>
                        <div style={{ fontSize: '1.625rem', fontWeight: 800, lineHeight: 1, color: sel ? 'white' : color }}>
                          {groups[key].length}
                        </div>
                        <div style={{ fontSize: '0.75rem', marginTop: 2, color: sel ? 'rgba(255,255,255,0.9)' : color }}>
                          {label}
                        </div>
                      </div>
                      {alerts > 0 && (
                        <span style={{
                          position: 'absolute', top: -8, right: -6,
                          background: '#DC2626', color: 'white',
                          borderRadius: 'var(--r-full)', minWidth: 20, height: 20,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '0.6875rem', fontWeight: 800, padding: '0 5px',
                          boxShadow: '0 2px 6px rgba(220,38,38,0.4)'
                        }}>
                          {alerts}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* ── Search + count row ── */}
              <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{
                    position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
                    color: 'var(--muted)', pointerEvents: 'none'
                  }} />
                  <input
                    type="text"
                    placeholder="Search tickets…"
                    value={search}
                    onChange={e => { setSearch(e.target.value); setPage(1); }}
                    style={{
                      paddingLeft: 34, paddingRight: search ? 32 : 14, paddingTop: 10, paddingBottom: 10,
                      border: '1.5px solid var(--border)', borderRadius: 'var(--r)',
                      fontSize: '0.875rem', width: 240, outline: 'none',
                      transition: 'border-color 0.15s', fontFamily: 'inherit',
                      background: 'white'
                    }}
                    onFocus={e => e.target.style.borderColor = 'var(--primary)'}
                    onBlur={e => e.target.style.borderColor = 'var(--border)'}
                  />
                  {search && (
                    <button onClick={() => { setSearch(''); setPage(1); }} style={{
                      position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                      background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)',
                      display: 'flex', alignItems: 'center'
                    }}>
                      <X size={13} />
                    </button>
                  )}
                </div>
                <span style={{ fontSize: '0.8125rem', color: 'var(--muted)' }}>
                  Showing <strong style={{ color: 'var(--ink-1)' }}>{filtered.length}</strong> in{' '}
                  <strong style={{ color: activeTab.color }}>{activeTab.label}</strong>
                  {search && <> · Search: "<strong style={{ color: 'var(--ink-1)' }}>{search}</strong>"</>}
                </span>
              </div>

              {/* ── List ── */}
              {filtered.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon"><ShoppingBag size={28} /></div>
                  <h3>{groups[tab].length === 0 ? `No tickets in "${activeTab.label}"` : 'No matching records'}</h3>
                  <p>{groups[tab].length === 0
                    ? tab === 'YES'
                      ? 'Tickets marked Purchase = Yes will appear here for tracking.'
                      : tab === 'DONE'
                      ? 'Purchases marked Done will move here automatically.'
                      : 'Tickets with no purchase requirement appear here.'
                    : 'Try clearing the search.'}</p>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {pageItems.map(ticket => (
                      <PurchaseCard key={ticket.ticketId} ticket={ticket} onUpdated={handleUpdated} />
                    ))}
                  </div>
                  <Pagination
                    total={filtered.length}
                    page={page}
                    perPage={PER_PAGE}
                    onChange={p => { setPage(p); window.scrollTo(0, 0); }}
                  />
                </>
              )}
            </>
          )}

        </div>
      </div>
    </>
  );
}
