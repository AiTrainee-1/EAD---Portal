import { useState, useEffect, useCallback } from 'react';
import {
  AlertCircle, RefreshCw, Clock, Flame, Siren,
  Building2, CalendarDays, Mail, Phone, ShoppingCart,
  CheckCircle2, ChevronDown, ChevronUp, Filter, X
} from 'lucide-react';
import Header from '../components/common/Header';
import Pagination from '../components/common/Pagination';
import { fetchRequests, updatePurchaseStatus } from '../services/sheetsService';
import {
  PRIORITY_CONFIG, STATUS_CONFIG, PURCHASE_CONFIG, PURCHASE_OPTIONS,
  isDueTomorrow, isSLADueToday, getSLAInfo, urgencyScore,
  formatDate, isPlannedForToday
} from '../utils/helpers';

const PER_PAGE = 10;

// ── Inline purchase badge with quick-update dropdown ──
function PurchaseBadge({ ticket, onUpdated }) {
  const [value,  setValue]  = useState((ticket.purchaseRequired || 'NO').toUpperCase());
  const [saving, setSaving] = useState(false);
  const [flash,  setFlash]  = useState(false);
  const [open,   setOpen]   = useState(false);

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

  const cfg = PURCHASE_CONFIG[value] || PURCHASE_CONFIG.NO;

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setOpen(o => !o)}
        disabled={saving}
        title="Click to update purchase status"
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 5,
          padding: '4px 10px', borderRadius: 'var(--r-full)',
          border: `1.5px solid ${cfg.border}`,
          background: cfg.bg, color: cfg.color,
          fontSize: '0.75rem', fontWeight: 700,
          cursor: saving ? 'not-allowed' : 'pointer',
          transition: 'all 0.15s', opacity: saving ? 0.6 : 1
        }}
      >
        <ShoppingCart size={11} />
        {saving ? 'Saving…' : cfg.label}
        {!saving && <span style={{ fontSize: 9, marginLeft: 2 }}>▾</span>}
        {flash && !saving && <CheckCircle2 size={11} style={{ color: 'var(--success)', marginLeft: 2 }} />}
      </button>

      {open && (
        <div style={{
          position: 'absolute', top: '110%', left: 0, zIndex: 300,
          background: 'white', border: '1px solid var(--border)',
          borderRadius: 'var(--r)', boxShadow: '0 8px 24px rgba(0,0,0,0.14)',
          overflow: 'hidden', minWidth: 140
        }}>
          {PURCHASE_OPTIONS.map(opt => {
            const c = PURCHASE_CONFIG[opt];
            return (
              <button key={opt} onClick={() => choose(opt)} style={{
                display: 'flex', alignItems: 'center', gap: 8,
                width: '100%', padding: '9px 14px',
                background: opt === value ? c.bg : 'white',
                border: 'none', cursor: 'pointer',
                color: c.color, fontSize: '0.8125rem',
                fontWeight: opt === value ? 700 : 500,
                borderBottom: '1px solid var(--border)',
                transition: 'background 0.1s'
              }}
              onMouseEnter={e => { if (opt !== value) e.currentTarget.style.background = '#F8FAFC'; }}
              onMouseLeave={e => { if (opt !== value) e.currentTarget.style.background = 'white'; }}
              >
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: c.color, flexShrink: 0 }} />
                {c.label}
                {opt === value && <CheckCircle2 size={12} style={{ marginLeft: 'auto' }} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Single notification ticket card ──
function NotifTicketCard({ ticket, onPurchaseUpdated }) {
  const pCfg = PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.Medium;
  const sCfg = STATUS_CONFIG[ticket.status]     || STATUS_CONFIG['Open'];
  const { label: slaLabel, color: slaColor, urgency } = getSLAInfo(ticket.timestamp || ticket.createdAt);

  return (
    <div style={{
      background: 'white',
      border: '1px solid var(--border)',
      borderLeft: `4px solid ${pCfg.color}`,
      borderRadius: 'var(--r-md)', padding: '16px 20px',
      display: 'flex', flexDirection: 'column', gap: 10,
      boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
      transition: 'box-shadow 0.18s',
      animation: 'fadeIn 0.2s ease'
    }}
    onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.1)'}
    onMouseLeave={e => e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)'}
    >
      {/* Badges row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span className="ticket-id">{ticket.ticketId}</span>
        <span className="badge badge-dept"><Building2 size={9} />{ticket.department}</span>
        <span className={`badge badge-priority-${ticket.priority}`}>{ticket.priority}</span>
        <span className="badge" style={{ background: sCfg.bg, color: sCfg.color, border: `1px solid ${sCfg.color}40` }}>
          {ticket.status}
        </span>
        {/* SLA remaining */}
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          padding: '2px 8px', borderRadius: 'var(--r-full)',
          background: urgency === 'overdue' ? '#FEF2F2' : urgency === 'critical' ? '#FFF7ED' : '#FFFBEB',
          color: slaColor, border: `1px solid ${slaColor}40`,
          fontSize: '0.6875rem', fontWeight: 700
        }}>
          <Clock size={10} /> {slaLabel}
        </span>
        <PurchaseBadge ticket={ticket} onUpdated={onPurchaseUpdated} />
      </div>

      {/* Name + Issue */}
      <div>
        <div style={{ fontWeight: 700, color: 'var(--ink-1)', fontSize: '0.9375rem', marginBottom: 3 }}>{ticket.name}</div>
        <div style={{ color: 'var(--ink-2)', fontSize: '0.875rem', lineHeight: 1.4 }}>{ticket.issue}</div>
      </div>

      {/* Meta */}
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

// ── Filter card that expands a ticket list on click ──
function FilterCard({ icon, num, label, sublabel, bg, color, border, isActive, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: 14,
        padding: '18px 20px',
        background: isActive ? color : bg,
        border: `2px solid ${isActive ? color : border}`,
        borderRadius: 'var(--r-lg)',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        boxShadow: isActive ? `0 4px 16px ${color}40` : '0 1px 4px rgba(0,0,0,0.06)',
        transform: isActive ? 'translateY(-2px)' : 'none',
        textAlign: 'left', width: '100%'
      }}
    >
      <span style={{ color: isActive ? 'white' : color, flexShrink: 0 }}>{icon}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: '2rem', fontWeight: 800, lineHeight: 1,
          color: isActive ? 'white' : color
        }}>
          {num}
        </div>
        <div style={{ fontSize: '0.875rem', fontWeight: 700, color: isActive ? 'rgba(255,255,255,0.9)' : color, marginTop: 2 }}>
          {label}
        </div>
        {sublabel && (
          <div style={{ fontSize: '0.75rem', color: isActive ? 'rgba(255,255,255,0.7)' : `${color}99`, marginTop: 2 }}>
            {sublabel}
          </div>
        )}
      </div>
      <div style={{ color: isActive ? 'rgba(255,255,255,0.8)' : color, flexShrink: 0 }}>
        {isActive ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </div>
    </button>
  );
}

// ── Ticket list panel that appears below an active filter card ──
function FilteredTicketList({ tickets, onPurchaseUpdated, emptyMsg }) {
  const [page, setPage] = useState(1);
  const pageItems = tickets.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  if (tickets.length === 0) {
    return (
      <div style={{
        background: 'white', border: '1px solid var(--border)',
        borderRadius: 'var(--r-md)', padding: '32px 20px',
        textAlign: 'center', color: 'var(--muted)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8
      }}>
        <CheckCircle2 size={28} color="var(--success)" style={{ opacity: 0.5 }} />
        <p>{emptyMsg}</p>
      </div>
    );
  }

  return (
    <div style={{ animation: 'fadeIn 0.2s ease' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
        {pageItems.map(t => (
          <NotifTicketCard key={t.ticketId} ticket={t} onPurchaseUpdated={onPurchaseUpdated} />
        ))}
      </div>
      <Pagination
        total={tickets.length}
        page={page}
        perPage={PER_PAGE}
        onChange={p => setPage(p)}
      />
    </div>
  );
}

export default function NotificationsPage() {
  const [requests, setRequests] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [lastSync, setLastSync] = useState(null);

  // Which filter card is currently active/expanded
  // null = none, 'dueTomorrow' | 'high' | 'critical' | 'all'
  const [activeFilter, setActiveFilter] = useState(null);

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

  function handlePurchaseUpdated(ticketId, newValue) {
    setRequests(prev => prev.map(r =>
      r.ticketId === ticketId ? { ...r, purchaseRequired: newValue } : r
    ));
  }

  function toggleFilter(name) {
    setActiveFilter(prev => prev === name ? null : name);
  }

  const active = requests.filter(r => r.status !== 'Resolved');

  // Filter groups
  const dueTomorrowList = active
    .filter(r => isDueTomorrow(r.timestamp || r.createdAt))
    .sort((a, b) => urgencyScore(a) - urgencyScore(b));

  const dueTodayList = active
    .filter(r => isSLADueToday(r.timestamp || r.createdAt))
    .sort((a, b) => urgencyScore(a) - urgencyScore(b));

  const highList = active
    .filter(r => r.priority === 'High')
    .sort((a, b) => urgencyScore(a) - urgencyScore(b));

  const criticalList = active
    .filter(r => r.priority === 'Critical')
    .sort((a, b) => urgencyScore(a) - urgencyScore(b));

  // The list shown when a filter card is active
  const filteredMap = {
    dueTomorrow: { list: dueTomorrowList, emptyMsg: 'No tickets are due tomorrow. All SLAs are healthy.' },
    dueToday:    { list: dueTodayList,    emptyMsg: 'No SLA deadlines expiring today.' },
    high:        { list: highList,        emptyMsg: 'No High priority tickets in the active queue.' },
    critical:    { list: criticalList,    emptyMsg: 'No Critical tickets in the active queue. 🎉' },
  };

  const activeData = activeFilter ? filteredMap[activeFilter] : null;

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
                  <AlertCircle size={18} color="#F97316" />
                </div>
                <h2 style={{ color: 'var(--ink-1)' }}>Notifications</h2>
              </div>
              <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>
                {lastSync
                  ? `Click a card below to view those tickets · Last synced: ${lastSync.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}`
                  : 'Loading…'}
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, marginTop: 4 }}>
              {activeFilter && (
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => setActiveFilter(null)}
                  style={{ display: 'flex', alignItems: 'center', gap: 5 }}
                >
                  <X size={12} /> Clear Filter
                </button>
              )}
              <button className="btn btn-outline btn-sm" onClick={() => load()} disabled={loading}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <RefreshCw size={14} style={loading ? { animation: 'spin 0.8s linear infinite' } : {}} />
                {loading ? 'Syncing…' : 'Refresh'}
              </button>
            </div>
          </div>

          {/* ── Error ── */}
          {error && (
            <div style={{
              background: '#FEF2F2', border: '1px solid #FCA5A5',
              borderRadius: 'var(--r)', padding: '12px 16px',
              marginBottom: 20, fontSize: '0.875rem', color: '#DC2626',
              display: 'flex', alignItems: 'center', gap: 10
            }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />{error}
            </div>
          )}

          {loading && requests.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--muted)' }}>
              <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: '#F97316', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
              <p>Loading notifications…</p>
            </div>
          ) : (
            <>
              {/* ── Instruction banner ── */}
              <div style={{
                background: 'linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 100%)',
                border: '1px solid #BAE6FD', borderLeft: '4px solid #0284C7',
                borderRadius: 'var(--r-md)', padding: '12px 18px',
                marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12
              }}>
                <Filter size={16} color="#0284C7" style={{ flexShrink: 0 }} />
                <p style={{ fontSize: '0.875rem', color: '#0369A1', margin: 0 }}>
                  <strong>Click any card below</strong> to expand the list of tickets in that category. Update Purchase Status directly from the ticket cards.
                </p>
              </div>

              {/* ── 4 Filter Cards ── */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14, marginBottom: 24 }}>

                {/* Due Today */}
                <FilterCard
                  icon={<Siren size={22} />}
                  num={dueTodayList.length}
                  label="SLA Due Today"
                  sublabel="Expiring within 24 hours"
                  bg="#FEF2F2" color="#DC2626" border="#FCA5A5"
                  isActive={activeFilter === 'dueToday'}
                  onClick={() => toggleFilter('dueToday')}
                />

                {/* Critical */}
                <FilterCard
                  icon={<AlertCircle size={22} />}
                  num={criticalList.length}
                  label="Critical Priority"
                  sublabel="Immediate action required"
                  bg="#FEF2F2" color="#DC2626" border="#FCA5A5"
                  isActive={activeFilter === 'critical'}
                  onClick={() => toggleFilter('critical')}
                />

                {/* Due Tomorrow */}
                <FilterCard
                  icon={<Clock size={22} />}
                  num={dueTomorrowList.length}
                  label="Due Tomorrow"
                  sublabel="SLA expires in 24–48 hours"
                  bg="#FFF7ED" color="#C2410C" border="#FDBA74"
                  isActive={activeFilter === 'dueTomorrow'}
                  onClick={() => toggleFilter('dueTomorrow')}
                />

                {/* High Priority */}
                <FilterCard
                  icon={<Flame size={22} />}
                  num={highList.length}
                  label="High Priority"
                  sublabel="Needs attention soon"
                  bg="#FFF7ED" color="#C2410C" border="#FDBA74"
                  isActive={activeFilter === 'high'}
                  onClick={() => toggleFilter('high')}
                />
              </div>

              {/* ── Expanded Ticket List ── */}
              {activeFilter && activeData && (
                <div style={{ animation: 'fadeIn 0.2s ease' }}>
                  {/* Section label */}
                  <div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    marginBottom: 14, padding: '10px 16px',
                    background: 'var(--surface-2)', borderRadius: 'var(--r)',
                    border: '1px solid var(--border)'
                  }}>
                    <span style={{ fontWeight: 700, color: 'var(--ink-1)', fontSize: '0.9rem' }}>
                      {activeFilter === 'dueToday'    && `🔴 SLA Due Today — ${dueTodayList.length} ticket${dueTodayList.length !== 1 ? 's' : ''}`}
                      {activeFilter === 'critical'    && `🚨 Critical Priority — ${criticalList.length} ticket${criticalList.length !== 1 ? 's' : ''}`}
                      {activeFilter === 'dueTomorrow' && `🟠 Due Tomorrow — ${dueTomorrowList.length} ticket${dueTomorrowList.length !== 1 ? 's' : ''}`}
                      {activeFilter === 'high'        && `🔥 High Priority — ${highList.length} ticket${highList.length !== 1 ? 's' : ''}`}
                    </span>
                    <button
                      onClick={() => setActiveFilter(null)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.8125rem' }}
                    >
                      <X size={13} /> Close
                    </button>
                  </div>

                  <FilteredTicketList
                    tickets={activeData.list}
                    onPurchaseUpdated={handlePurchaseUpdated}
                    emptyMsg={activeData.emptyMsg}
                  />
                </div>
              )}
            </>
          )}

        </div>
      </div>
    </>
  );
}
