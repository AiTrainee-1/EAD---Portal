import { useState, useEffect, useCallback } from 'react';
import {
  RefreshCw, Clock, AlertTriangle,
  Building2, Mail, Phone, ShoppingCart,
  CheckCircle2, Zap, AlarmClock, CalendarDays, ShoppingBag
} from 'lucide-react';
import Header from '../components/common/Header';
import Pagination from '../components/common/Pagination';
import { fetchRequests } from '../services/sheetsService';
import {
  PRIORITY_CONFIG, STATUS_CONFIG, PURCHASE_CONFIG,
  getSLAInfo, isSLADueToday, isDueTomorrow, isPlannedForToday,
  urgencyScore, formatDate, getPurchaseDueInfo
} from '../utils/helpers';

const PER_PAGE = 10;

// ── Urgency pill for SLA status ──
const URGENCY_CONFIG = {
  overdue:  { label: 'Overdue',       bg: '#FEF2F2', color: '#DC2626', border: '#FCA5A5', icon: '🔴' },
  critical: { label: 'Due Today',     bg: '#FFF7ED', color: '#EA580C', border: '#FDBA74', icon: '🟠' },
  warning:  { label: 'Due Tomorrow',  bg: '#FFFBEB', color: '#D97706', border: '#FCD34D', icon: '🟡' },
  safe:     { label: 'On Track',      bg: '#F0FDF4', color: '#16A34A', border: '#86EFAC', icon: '🟢' },
};

// ── Compact ticket row for reminder lists ──
function ReminderTicketRow({ ticket, badge }) {
  const pCfg  = PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.Medium;
  const sCfg  = STATUS_CONFIG[ticket.status]     || STATUS_CONFIG['Open'];
  const { label: slaLabel, color: slaColor, urgency } = getSLAInfo(ticket.timestamp || ticket.createdAt);
  const uCfg  = URGENCY_CONFIG[urgency] || URGENCY_CONFIG.safe;
  const pcCfg = PURCHASE_CONFIG[(ticket.purchaseRequired || 'NO').toUpperCase()] || PURCHASE_CONFIG.NO;

  return (
    <div style={{
      background: 'white',
      border: `1px solid ${urgency === 'overdue' ? '#FCA5A5' : urgency === 'critical' ? '#FDBA74' : 'var(--border)'}`,
      borderLeft: `4px solid ${pCfg.color}`,
      borderRadius: 'var(--r-md)',
      padding: '14px 18px',
      display: 'flex', flexDirection: 'column', gap: 8,
      boxShadow: urgency === 'overdue'
        ? '0 2px 10px rgba(220,38,38,0.1)'
        : urgency === 'critical'
        ? '0 2px 10px rgba(249,115,22,0.08)'
        : '0 1px 4px rgba(0,0,0,0.04)',
      transition: 'box-shadow 0.2s',
      animation: 'fadeIn 0.2s ease'
    }}>
      {/* Row 1: IDs and badges */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span className="ticket-id">{ticket.ticketId}</span>
        <span className="badge badge-dept"><Building2 size={9} />{ticket.department}</span>
        <span className={`badge badge-priority-${ticket.priority}`}>{ticket.priority}</span>
        <span className="badge" style={{ background: sCfg.bg, color: sCfg.color, border: `1px solid ${sCfg.color}40` }}>
          {ticket.status}
        </span>
        {/* SLA urgency badge */}
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          padding: '2px 8px', borderRadius: 'var(--r-full)',
          background: uCfg.bg, color: uCfg.color, border: `1px solid ${uCfg.border}`,
          fontSize: '0.6875rem', fontWeight: 700
        }}>
          {uCfg.icon} {uCfg.label}: {slaLabel}
        </span>
        {/* Optional extra badge (e.g. "Planned Today") */}
        {badge}
      </div>

      {/* Row 2: Name + Issue */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, color: 'var(--ink-1)', fontSize: '0.9375rem' }}>
            {ticket.name}
          </div>
          <div style={{ color: 'var(--ink-2)', fontSize: '0.8125rem', lineHeight: 1.4, marginTop: 2 }}>
            {ticket.issue}
          </div>
        </div>
        {/* Purchase status chip */}
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          padding: '3px 9px', borderRadius: 'var(--r-full)',
          background: pcCfg.bg, color: pcCfg.color, border: `1px solid ${pcCfg.border}`,
          fontSize: '0.6875rem', fontWeight: 700, flexShrink: 0
        }}>
          <ShoppingCart size={9} />{pcCfg.label}
        </span>
      </div>

      {/* Row 3: Meta */}
      <div className="request-meta" style={{ fontSize: '0.75rem' }}>
        <span className="meta-item"><Mail size={10} />{ticket.email}</span>
        <span className="meta-item"><Phone size={10} />{ticket.contactNumber || '—'}</span>
        <span className="meta-item"><CalendarDays size={10} />Raised: {formatDate(ticket.timestamp || ticket.createdAt)}</span>
        {ticket.plannedDate && (
          <span className="meta-item" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            <Clock size={10} />Planned: {ticket.plannedDate}
          </span>
        )}
      </div>
    </div>
  );
}

// ── Section wrapper with collapsible header ──
function ReminderSection({ icon, title, subtitle, count, accentColor, accentBg, accentBorder, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div style={{
      background: 'white',
      border: `1px solid ${accentBorder}`,
      borderTop: `3px solid ${accentColor}`,
      borderRadius: 'var(--r-lg)',
      overflow: 'hidden',
      boxShadow: '0 2px 10px rgba(0,0,0,0.06)'
    }}>
      {/* Section header */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '18px 24px', background: accentBg,
          border: 'none', cursor: 'pointer', gap: 12, textAlign: 'left'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: 'white', border: `1.5px solid ${accentBorder}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0
          }}>
            {icon}
          </div>
          <div>
            <div style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 700, fontSize: '1rem', color: 'var(--ink-1)' }}>
              {title}
            </div>
            <div style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginTop: 1 }}>{subtitle}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <span style={{
            background: accentColor, color: 'white',
            borderRadius: 'var(--r-full)', padding: '2px 12px',
            fontSize: '0.875rem', fontWeight: 800,
            minWidth: 32, textAlign: 'center'
          }}>
            {count}
          </span>
          <span style={{ color: 'var(--muted)', fontSize: '1.2rem', fontWeight: 300 }}>
            {open ? '▲' : '▼'}
          </span>
        </div>
      </button>

      {/* Section body */}
      {open && (
        <div style={{ padding: '0 20px 20px' }}>
          {children}
        </div>
      )}
    </div>
  );
}

// ── Paginated ticket list ──
function TicketList({ tickets, emptyMessage }) {
  const [page, setPage] = useState(1);
  const pageItems = tickets.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  if (tickets.length === 0) {
    return (
      <div style={{
        textAlign: 'center', padding: '32px 20px', color: 'var(--muted)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10
      }}>
        <CheckCircle2 size={32} color="var(--success)" style={{ opacity: 0.6 }} />
        <p style={{ fontSize: '0.9rem' }}>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
        {pageItems.map(ticket => {
          const purchaseDue = getPurchaseDueInfo(ticket);
          return (
            <ReminderTicketRow
              key={ticket.ticketId}
              ticket={ticket}
              badge={
                <>
                  {isPlannedForToday(ticket.plannedDate) && (
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      padding: '2px 8px', borderRadius: 'var(--r-full)',
                      background: '#EFF6FF', color: '#2563EB', border: '1px solid #BFDBFE',
                      fontSize: '0.6875rem', fontWeight: 700
                    }}>
                      📌 Planned Today
                    </span>
                  )}
                  {purchaseDue && purchaseDue.state !== 'scheduled' && (
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      padding: '2px 8px', borderRadius: 'var(--r-full)',
                      background: purchaseDue.bg, color: purchaseDue.color,
                      border: `1px solid ${purchaseDue.border}`,
                      fontSize: '0.6875rem', fontWeight: 700
                    }}>
                      🛒 Purchase: {purchaseDue.label}
                    </span>
                  )}
                </>
              }
            />
          );
        })}
      </div>
      <Pagination
        total={tickets.length}
        page={page}
        perPage={PER_PAGE}
        onChange={p => setPage(p)}
      />
    </>
  );
}

export default function RemindersPage() {
  const [requests, setRequests] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [lastSync, setLastSync] = useState(null);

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

  const active = requests.filter(r => r.status !== 'Resolved');

  // Purchase follow-ups: pending purchases whose planned date has arrived or passed
  const purchaseFollowUps = active
    .filter(r => {
      const due = getPurchaseDueInfo(r);
      return due && (due.state === 'overdue' || due.state === 'dueToday' || due.state === 'approaching');
    })
    .sort((a, b) => (getPurchaseDueInfo(a)?.days ?? 99) - (getPurchaseDueInfo(b)?.days ?? 99));

  // Tickets the admin planned to resolve today
  const plannedTodayTickets = active
    .filter(r => isPlannedForToday(r.plannedDate))
    .sort((a, b) => urgencyScore(a) - urgencyScore(b));

  // Overdue tickets (past 3-day SLA)
  const overdueTickets = active
    .filter(r => getSLAInfo(r.timestamp || r.createdAt).isOverdue)
    .sort((a, b) => urgencyScore(a) - urgencyScore(b));

  // Due today (0–24 h remaining)
  const dueTodayTickets = active
    .filter(r => isSLADueToday(r.timestamp || r.createdAt))
    .sort((a, b) => urgencyScore(a) - urgencyScore(b));

  // Due tomorrow (24–48 h remaining)
  const dueTomorrowTickets = active
    .filter(r => isDueTomorrow(r.timestamp || r.createdAt))
    .sort((a, b) => urgencyScore(a) - urgencyScore(b));

  return (
    <>
      <Header hideAdminButton />
      <div className="admin-page">
        <div className="admin-content">

          {/* ── Page Header ── */}
          <div className="admin-page-title" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: '#ECFEFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <AlarmClock size={18} color="#0891B2" />
                </div>
                <h2 style={{ color: 'var(--ink-1)' }}>Reminders</h2>
              </div>
              <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>
                {lastSync
                  ? `Today: ${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })} · Last synced: ${lastSync.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}`
                  : 'Loading…'}
              </p>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => load()} disabled={loading}
              style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, marginTop: 4 }}>
              <RefreshCw size={14} style={loading ? { animation: 'spin 0.8s linear infinite' } : {}} />
              {loading ? 'Syncing…' : 'Refresh'}
            </button>
          </div>

          {/* ── Summary Overview Bar ── */}
          <div className="reminder-summary-grid" style={{
            display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 28
          }}>
            {[
              { icon: <AlertTriangle size={18} />, num: overdueTickets.length,     label: 'SLA Overdue',       bg: '#FEF2F2', color: '#DC2626', border: '#FCA5A5' },
              { icon: <Zap size={18} />,           num: dueTodayTickets.length,     label: 'SLA Due Today',     bg: '#FFF7ED', color: '#EA580C', border: '#FDBA74' },
              { icon: <Clock size={18} />,         num: dueTomorrowTickets.length,  label: 'SLA Due Tomorrow',  bg: '#FFFBEB', color: '#D97706', border: '#FCD34D' },
              { icon: <ShoppingBag size={18} />,   num: purchaseFollowUps.length,   label: 'Purchase Follow-ups', bg: '#FDF2F8', color: '#BE185D', border: '#F9A8D4' },
              { icon: <CalendarDays size={18} />,  num: plannedTodayTickets.length, label: 'Planned Today',     bg: '#EFF6FF', color: '#2563EB', border: '#BFDBFE' },
            ].map(({ icon, num, label, bg, color, border }) => (
              <div key={label} style={{
                background: bg, border: `1px solid ${border}`,
                borderRadius: 'var(--r-md)', padding: '14px 18px',
                display: 'flex', alignItems: 'center', gap: 12
              }}>
                <span style={{ color }}>{icon}</span>
                <div>
                  <div style={{ fontSize: '1.75rem', fontWeight: 800, color, lineHeight: 1 }}>{num}</div>
                  <div style={{ fontSize: '0.75rem', color, opacity: 0.8, marginTop: 2 }}>{label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Error */}
          {error && (
            <div style={{
              background: '#FEF2F2', border: '1px solid #FCA5A5',
              borderRadius: 'var(--r)', padding: '12px 16px',
              marginBottom: 20, fontSize: '0.875rem', color: '#DC2626',
              display: 'flex', alignItems: 'center', gap: 10
            }}>
              <AlertTriangle size={16} style={{ flexShrink: 0 }} />{error}
            </div>
          )}

          {loading && requests.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--muted)' }}>
              <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: '#0891B2', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
              <p>Loading reminders…</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

              {/* ══════════════════════════════════════════
                  SECTION 1 — PURCHASE & PLANNED-DATE FOLLOW-UPS
              ══════════════════════════════════════════ */}

              {/* Purchase follow-ups: pending purchases whose planned date arrived */}
              <ReminderSection
                icon={<ShoppingBag size={18} color="#BE185D" />}
                title="Purchase Follow-ups"
                subtitle="Pending purchases whose planned date has arrived — verify completion"
                count={purchaseFollowUps.length}
                accentColor="#BE185D"
                accentBg="#FDF2F8"
                accentBorder="#F9A8D4"
                defaultOpen={purchaseFollowUps.length > 0}
              >
                <TicketList
                  tickets={purchaseFollowUps}
                  emptyMessage="No purchase follow-ups pending. All planned purchases are on track."
                />
              </ReminderSection>

              {/* Planned for today */}
              <ReminderSection
                icon={<CalendarDays size={18} color="#2563EB" />}
                title="Planned for Today"
                subtitle="Tickets you committed to resolve today"
                count={plannedTodayTickets.length}
                accentColor="#2563EB"
                accentBg="#EFF6FF"
                accentBorder="#BFDBFE"
                defaultOpen={plannedTodayTickets.length > 0}
              >
                <TicketList
                  tickets={plannedTodayTickets}
                  emptyMessage="Nothing planned for today."
                />
              </ReminderSection>

              {/* ══════════════════════════════════════════
                  SECTION 2 — SLA ALERTS
              ══════════════════════════════════════════ */}

              {/* Overdue */}
              <ReminderSection
                icon={<AlertTriangle size={18} color="#DC2626" />}
                title="Overdue Tickets"
                subtitle="SLA breached — immediate action required"
                count={overdueTickets.length}
                accentColor="#DC2626"
                accentBg="#FEF2F2"
                accentBorder="#FCA5A5"
                defaultOpen={overdueTickets.length > 0}
              >
                <TicketList
                  tickets={overdueTickets}
                  emptyMessage="No overdue tickets. SLA is being met for all active requests. 🎉"
                />
              </ReminderSection>

              {/* Due Today */}
              <ReminderSection
                icon={<Zap size={18} color="#EA580C" />}
                title="Due Today — SLA Expiring"
                subtitle="These tickets must be resolved before end of day"
                count={dueTodayTickets.length}
                accentColor="#EA580C"
                accentBg="#FFF7ED"
                accentBorder="#FDBA74"
                defaultOpen={dueTodayTickets.length > 0}
              >
                <TicketList
                  tickets={dueTodayTickets}
                  emptyMessage="No SLA deadlines expiring today."
                />
              </ReminderSection>

              {/* Due Tomorrow */}
              <ReminderSection
                icon={<Clock size={18} color="#D97706" />}
                title="Due Tomorrow — SLA Warning"
                subtitle="Act now to avoid SLA breach tomorrow"
                count={dueTomorrowTickets.length}
                accentColor="#D97706"
                accentBg="#FFFBEB"
                accentBorder="#FCD34D"
                defaultOpen={dueTomorrowTickets.length > 0}
              >
                <TicketList
                  tickets={dueTomorrowTickets}
                  emptyMessage="No SLA deadlines expiring tomorrow."
                />
              </ReminderSection>

            </div>
          )}

        </div>
      </div>
    </>
  );
}
