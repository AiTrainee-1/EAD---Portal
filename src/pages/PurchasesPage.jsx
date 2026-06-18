import { useState, useEffect, useCallback } from 'react';
import {
  ShoppingBag, RefreshCw, CheckCircle2, Clock,
  Building2, Mail, Phone, CalendarDays,
  ShoppingCart, Package, PackageCheck, AlertCircle, Search, X
} from 'lucide-react';
import Header from '../components/common/Header';
import Pagination from '../components/common/Pagination';
import { fetchRequests, updatePurchaseStatus } from '../services/sheetsService';
import { PRIORITY_CONFIG, STATUS_CONFIG, urgencyScore, formatDate } from '../utils/helpers';

const PER_PAGE = 10;

// ─────────────────────────────────────────────────────
//  Purchase lifecycle states (separate from YES/NO/DONE)
// ─────────────────────────────────────────────────────
const PURCHASE_STATES = {
  YES:      { label: 'Pending',  icon: <Clock size={11} />,        bg: '#FFF7ED', color: '#C2410C', border: '#FDBA74', next: 'RECEIVED' },
  RECEIVED: { label: 'Received', icon: <Package size={11} />,      bg: '#EFF6FF', color: '#2563EB', border: '#BFDBFE', next: 'DONE'     },
  DONE:     { label: 'Done',     icon: <PackageCheck size={11} />, bg: '#ECFDF5', color: '#059669', border: '#6EE7B7', next: null       },
};

// Tickets shown in Purchases page = where purchaseRequired is YES, RECEIVED, or DONE (active purchase items)
const PURCHASE_FILTER = new Set(['YES', 'RECEIVED', 'DONE']);

// ── Status cycle button with instant-save ──
function PurchaseStatusToggle({ ticket, onUpdated }) {
  const raw      = (ticket.purchaseRequired || 'YES').toUpperCase();
  const initVal  = PURCHASE_STATES[raw] ? raw : 'YES';
  const [value,  setValue]  = useState(initVal);
  const [saving, setSaving] = useState(false);
  const [flash,  setFlash]  = useState(false);
  const [open,   setOpen]   = useState(false);

  const cfg = PURCHASE_STATES[value] || PURCHASE_STATES.YES;

  async function choose(opt) {
    setOpen(false);
    if (opt === value) return;
    setSaving(true);
    try {
      await updatePurchaseStatus(ticket.ticketId, opt);
      setValue(opt);
      setFlash(true);
      setTimeout(() => setFlash(false), 2500);
      onUpdated && onUpdated(ticket.ticketId, opt);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setOpen(o => !o)}
        disabled={saving}
        title="Click to update purchase status"
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          padding: '6px 14px', borderRadius: 'var(--r-full)',
          border: `2px solid ${cfg.border}`,
          background: cfg.bg, color: cfg.color,
          fontSize: '0.8125rem', fontWeight: 700,
          cursor: saving ? 'not-allowed' : 'pointer',
          transition: 'all 0.15s', opacity: saving ? 0.6 : 1,
          boxShadow: `0 1px 4px ${cfg.border}80`
        }}
      >
        {cfg.icon}
        {saving ? 'Saving…' : cfg.label}
        {!saving && <span style={{ fontSize: 10, opacity: 0.7 }}>▾</span>}
        {flash && !saving && <CheckCircle2 size={12} style={{ color: '#059669', marginLeft: 2 }} />}
      </button>

      {open && (
        <div style={{
          position: 'absolute', top: '110%', left: 0, zIndex: 300,
          background: 'white', border: '1px solid var(--border)',
          borderRadius: 'var(--r-md)', boxShadow: '0 8px 28px rgba(0,0,0,0.15)',
          overflow: 'hidden', minWidth: 180
        }}>
          <div style={{ padding: '8px 14px', fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted)', borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
            UPDATE PURCHASE STATUS
          </div>
          {Object.entries(PURCHASE_STATES).map(([opt, c]) => (
            <button key={opt} onClick={() => choose(opt)} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              width: '100%', padding: '11px 14px',
              background: opt === value ? c.bg : 'white',
              border: 'none', cursor: 'pointer',
              color: c.color, fontSize: '0.875rem',
              fontWeight: opt === value ? 700 : 500,
              borderBottom: '1px solid var(--border)',
              transition: 'background 0.1s'
            }}
            onMouseEnter={e => { if (opt !== value) e.currentTarget.style.background = '#F8FAFC'; }}
            onMouseLeave={e => { if (opt !== value) e.currentTarget.style.background = 'white'; }}
            >
              <span style={{ display: 'flex', alignItems: 'center', width: 20 }}>{c.icon}</span>
              {c.label}
              {opt === value && <CheckCircle2 size={13} style={{ marginLeft: 'auto', color: c.color }} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Single purchase ticket card ──
function PurchaseCard({ ticket, onUpdated }) {
  const pCfg = PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.Medium;
  const sCfg = STATUS_CONFIG[ticket.status]     || STATUS_CONFIG['Open'];
  const raw  = (ticket.purchaseRequired || 'YES').toUpperCase();
  const pState = PURCHASE_STATES[raw] || PURCHASE_STATES.YES;

  return (
    <div style={{
      background: 'white',
      border: `1px solid ${raw === 'DONE' ? '#6EE7B7' : raw === 'RECEIVED' ? '#BFDBFE' : 'var(--border)'}`,
      borderLeft: `4px solid ${pCfg.color}`,
      borderRadius: 'var(--r-md)',
      padding: '18px 20px',
      display: 'flex', flexDirection: 'column', gap: 12,
      boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
      transition: 'box-shadow 0.18s',
      animation: 'fadeIn 0.2s ease',
      opacity: raw === 'DONE' ? 0.75 : 1
    }}
    onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.1)'}
    onMouseLeave={e => e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)'}
    >
      {/* Row 1: Badges + Purchase toggle */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span className="ticket-id">{ticket.ticketId}</span>
        <span className="badge badge-dept"><Building2 size={9} />{ticket.department}</span>
        <span className={`badge badge-priority-${ticket.priority}`}>{ticket.priority}</span>
        <span className="badge" style={{ background: sCfg.bg, color: sCfg.color, border: `1px solid ${sCfg.color}40` }}>
          {ticket.status}
        </span>
        {/* Purchase status — right-aligned */}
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
          <span className="meta-item" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            <Clock size={11} />Planned: {ticket.plannedDate}
          </span>
        )}
      </div>
    </div>
  );
}

// ── Filter tabs ──
const TABS = [
  { key: 'all',      label: 'All',      color: '#0D1B2A' },
  { key: 'YES',      label: 'Pending',  color: '#C2410C' },
  { key: 'RECEIVED', label: 'Received', color: '#2563EB' },
  { key: 'DONE',     label: 'Done',     color: '#059669' },
];

export default function PurchasesPage() {
  const [requests, setRequests] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [lastSync, setLastSync] = useState(null);
  const [tab,      setTab]      = useState('all');
  const [search,   setSearch]   = useState('');
  const [page,     setPage]     = useState(1);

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

  // ── Only tickets where purchase was requested ──
  const purchaseItems = requests
    .filter(r => PURCHASE_FILTER.has((r.purchaseRequired || '').toUpperCase()))
    .sort((a, b) => urgencyScore(a) - urgencyScore(b));

  // Counts per state
  const counts = {
    all:      purchaseItems.length,
    YES:      purchaseItems.filter(r => r.purchaseRequired?.toUpperCase() === 'YES').length,
    RECEIVED: purchaseItems.filter(r => r.purchaseRequired?.toUpperCase() === 'RECEIVED').length,
    DONE:     purchaseItems.filter(r => r.purchaseRequired?.toUpperCase() === 'DONE').length,
  };

  // Active filter + search
  const filtered = purchaseItems.filter(r => {
    if (tab !== 'all' && r.purchaseRequired?.toUpperCase() !== tab) return false;
    if (search) {
      const q = search.toLowerCase();
      const hay = `${r.ticketId} ${r.name} ${r.email} ${r.department} ${r.issue}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const pageItems = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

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
                  ? `Manage purchase requests for all active tickets · Last synced: ${lastSync.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}`
                  : 'Loading…'}
              </p>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => load()} disabled={loading}
              style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, marginTop: 4 }}>
              <RefreshCw size={14} style={loading ? { animation: 'spin 0.8s linear infinite' } : {}} />
              {loading ? 'Syncing…' : 'Refresh'}
            </button>
          </div>

          {/* ── Summary cards ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
            {[
              { key: 'all',      label: 'Total Purchase Requests', icon: <ShoppingBag size={20} />,     bg: '#F0F9FF', color: '#0369A1', border: '#BAE6FD' },
              { key: 'YES',      label: 'Pending',                 icon: <Clock size={20} />,           bg: '#FFF7ED', color: '#C2410C', border: '#FDBA74' },
              { key: 'RECEIVED', label: 'Received',                icon: <Package size={20} />,         bg: '#EFF6FF', color: '#2563EB', border: '#BFDBFE' },
              { key: 'DONE',     label: 'Done / Completed',        icon: <PackageCheck size={20} />,    bg: '#ECFDF5', color: '#059669', border: '#6EE7B7' },
            ].map(({ key, label, icon, bg, color, border }) => (
              <button key={key}
                onClick={() => { setTab(key); setPage(1); }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '14px 18px', background: tab === key ? color : bg,
                  border: `2px solid ${tab === key ? color : border}`,
                  borderRadius: 'var(--r-md)', cursor: 'pointer', textAlign: 'left',
                  transition: 'all 0.18s', boxShadow: tab === key ? `0 4px 14px ${color}40` : 'none',
                  transform: tab === key ? 'translateY(-2px)' : 'none'
                }}>
                <span style={{ color: tab === key ? 'white' : color }}>{icon}</span>
                <div>
                  <div style={{ fontSize: '1.625rem', fontWeight: 800, lineHeight: 1, color: tab === key ? 'white' : color }}>
                    {counts[key]}
                  </div>
                  <div style={{ fontSize: '0.75rem', marginTop: 2, color: tab === key ? 'rgba(255,255,255,0.85)' : color, opacity: 0.9 }}>
                    {label}
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* ── Info banner + Search bar ── */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 20, alignItems: 'stretch' }}>
            <div style={{
              flex: 1,
              background: 'linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 100%)',
              border: '1px solid #FDBA74', borderLeft: '4px solid #F97316',
              borderRadius: 'var(--r-md)', padding: '12px 16px',
              display: 'flex', alignItems: 'center', gap: 10
            }}>
              <ShoppingCart size={16} color="#F97316" style={{ flexShrink: 0 }} />
              <p style={{ fontSize: '0.8125rem', color: '#9A3412', margin: 0 }}>
                Click the <strong>status badge</strong> on any ticket to update its purchase status.
                Changes sync instantly to Google Sheets.
              </p>
            </div>
            {/* Search */}
            <div style={{ position: 'relative', flexShrink: 0 }}>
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
                  fontSize: '0.875rem', width: 220, outline: 'none',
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

          {/* ── Results count ── */}
          {!loading && (
            <div style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginBottom: 12 }}>
              Showing <strong style={{ color: 'var(--ink-1)' }}>{filtered.length}</strong> of {purchaseItems.length} purchase records
              {tab !== 'all' && <> · Filter: <strong style={{ color: 'var(--ink-1)' }}>{TABS.find(t => t.key === tab)?.label}</strong></>}
              {search && <> · Search: "<strong style={{ color: 'var(--ink-1)' }}>{search}</strong>"</>}
            </div>
          )}

          {/* ── Loading / Empty / List ── */}
          {loading && requests.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--muted)' }}>
              <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: '#C2410C', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
              <p>Loading purchase requests…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><ShoppingBag size={28} /></div>
              <h3>{purchaseItems.length === 0 ? 'No purchase requests yet' : 'No matching records'}</h3>
              <p>{purchaseItems.length === 0
                ? 'Tickets marked with Purchase = YES will appear here.'
                : 'Try clearing the search or switching to a different tab.'}</p>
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

        </div>
      </div>
    </>
  );
}
