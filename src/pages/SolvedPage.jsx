import { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle2, RefreshCw, Inbox, Search, X,
  Building2, CalendarDays, ShoppingCart, AlertCircle, Tag
} from 'lucide-react';
import Header from '../components/common/Header';
import Pagination from '../components/common/Pagination';
import { fetchCompleted } from '../services/sheetsService';
import { PRIORITY_CONFIG, PURCHASE_CONFIG, formatDate, formatDateShort } from '../utils/helpers';

const PER_PAGE = 10;

const PRIORITY_ORDER = { Critical: 0, High: 1, Medium: 2, Low: 3 };

// ── Priority badge ──
function PriorityBadge({ priority }) {
  const cfg = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.Medium;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 9px',
      borderRadius: 'var(--r-full)',
      background: cfg.bg, color: cfg.color,
      border: `1px solid ${cfg.border}`,
      fontSize: '0.6875rem', fontWeight: 700, letterSpacing: '0.02em'
    }}>
      {priority}
    </span>
  );
}

// ── Purchase status badge (read-only) ──
function PurchaseBadge({ value }) {
  const cfg = PURCHASE_CONFIG[String(value).toUpperCase()] || PURCHASE_CONFIG.NO;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 9px',
      borderRadius: 'var(--r-full)',
      background: cfg.bg, color: cfg.color,
      border: `1px solid ${cfg.border}`,
      fontSize: '0.6875rem', fontWeight: 700
    }}>
      <ShoppingCart size={10} />
      {cfg.label}
    </span>
  );
}

// ── Single solved ticket row ──
function SolvedRow({ ticket }) {
  const pCfg = PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.Medium;

  return (
    <div style={{
      background: 'white', border: '1px solid var(--border)',
      borderLeft: `4px solid ${pCfg.color}`,
      borderRadius: 'var(--r-md)', padding: '16px 20px',
      display: 'grid',
      gridTemplateColumns: '160px 1fr auto',
      gap: 16, alignItems: 'start',
      boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
      transition: 'box-shadow 0.2s',
      animation: 'fadeIn 0.2s ease'
    }}
    onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 14px rgba(0,0,0,0.09)'}
    onMouseLeave={e => e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.04)'}
    >
      {/* Column 1: Ticket ID + dates */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span className="ticket-id" style={{ fontSize: '0.75rem' }}>{ticket.ticketId}</span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {ticket.timestamp && (
            <span style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <CalendarDays size={10} />Created: {formatDateShort(ticket.timestamp)}
            </span>
          )}
          {ticket.actualDate && (
            <span style={{ fontSize: '0.75rem', color: 'var(--success)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
              <CheckCircle2 size={10} />Resolved: {ticket.actualDate}
            </span>
          )}
        </div>
      </div>

      {/* Column 2: Main info */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {/* Badges row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="badge badge-dept">
            <Building2 size={9} />{ticket.department}
          </span>
          <PriorityBadge priority={ticket.priority} />
          <PurchaseBadge value={ticket.purchaseRequired || 'NO'} />
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            padding: '3px 9px', borderRadius: 'var(--r-full)',
            background: '#ECFDF5', color: '#059669',
            border: '1px solid #6EE7B7',
            fontSize: '0.6875rem', fontWeight: 700
          }}>
            <CheckCircle2 size={10} /> Resolved
          </span>
        </div>

        {/* Name */}
        <div style={{ fontWeight: 700, color: 'var(--ink-1)', fontSize: '0.9375rem' }}>
          {ticket.name}
        </div>

        {/* Issue */}
        <div style={{ color: 'var(--ink-2)', fontSize: '0.875rem', lineHeight: 1.4 }}>
          {ticket.issue}
        </div>

        {/* Remarks */}
        {ticket.remarks && (
          <div style={{
            background: 'var(--primary-xlight)', border: '1px solid var(--primary-light)',
            borderRadius: 'var(--r)', padding: '8px 12px',
            fontSize: '0.8125rem', color: 'var(--ink-2)', fontStyle: 'italic'
          }}>
            <strong style={{ color: 'var(--primary-dark)', fontStyle: 'normal' }}>Note: </strong>
            {ticket.remarks}
          </div>
        )}
      </div>

      {/* Column 3: Planned date */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-end', minWidth: 100 }}>
        {ticket.plannedDate && (
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.6875rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Planned</div>
            <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--primary)' }}>{ticket.plannedDate}</div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SolvedPage() {
  const [requests, setRequests] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [lastSync, setLastSync] = useState(null);
  const [page,     setPage]     = useState(1);
  const [search,   setSearch]   = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterPurchase, setFilterPurchase] = useState('');
  const [sortBy,   setSortBy]   = useState('newest');

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = await fetchCompleted();
      setRequests(data);
      setLastSync(new Date());
    } catch (err) {
      setError('Failed to load solved data. Check your connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const iv = setInterval(() => load(true), 90000);
    return () => clearInterval(iv);
  }, [load]);

  // Filter + sort
  const filtered = requests.filter(r => {
    if (search) {
      const q = search.toLowerCase();
      const hay = `${r.ticketId} ${r.name} ${r.department} ${r.issue} ${r.remarks}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (filterPriority && r.priority !== filterPriority) return false;
    if (filterPurchase && (r.purchaseRequired || 'NO').toUpperCase() !== filterPurchase) return false;
    return true;
  }).sort((a, b) => {
    switch (sortBy) {
      case 'oldest':
        return new Date(a.timestamp || a.createdAt) - new Date(b.timestamp || b.createdAt);
      case 'priority':
        return (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9);
      case 'resolved':
        return new Date(b.actualDate || 0) - new Date(a.actualDate || 0);
      default:
        return new Date(b.timestamp || b.createdAt) - new Date(a.timestamp || a.createdAt);
    }
  });

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const pageItems  = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  function clearFilters() {
    setSearch('');
    setFilterPriority('');
    setFilterPurchase('');
    setSortBy('newest');
    setPage(1);
  }

  const hasFilters = search || filterPriority || filterPurchase || sortBy !== 'newest';

  return (
    <>
      <Header hideAdminButton />
      <div className="admin-page">
        <div className="admin-content">

          {/* Page title */}
          <div className="admin-page-title" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CheckCircle2 size={18} color="#059669" />
                </div>
                <h2 style={{ color: 'var(--ink-1)' }}>Solved Data</h2>
              </div>
              <p>{lastSync ? `Last synced: ${lastSync.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}` : 'Loading…'}</p>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => load()} disabled={loading}
              style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, marginTop: 4 }}>
              <RefreshCw size={14} style={loading ? { animation: 'spin 0.8s linear infinite' } : {}} />
              {loading ? 'Syncing…' : 'Refresh'}
            </button>
          </div>

          {/* Summary banner */}
          <div style={{
            background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
            border: '1px solid #6EE7B7', borderLeft: '4px solid #059669',
            borderRadius: 'var(--r-md)', padding: '14px 20px',
            marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12
          }}>
            <CheckCircle2 size={18} color="#059669" />
            <div>
              <strong style={{ color: '#065F46', fontSize: '0.9375rem' }}>
                Completed Tickets Archive
              </strong>
              <p style={{ fontSize: '0.8125rem', color: '#059669', marginTop: 2 }}>
                {requests.length > 0
                  ? `${requests.length} ticket${requests.length > 1 ? 's' : ''} successfully resolved. Showing ${filtered.length} after filters.`
                  : 'No resolved tickets yet. Completed tickets will appear here.'}
              </p>
            </div>
          </div>

          {/* Filters row */}
          <div style={{
            background: 'white', border: '1px solid var(--border)',
            borderRadius: 'var(--r-md)', padding: '14px 18px',
            display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center',
            marginBottom: 16, boxShadow: '0 1px 4px rgba(0,0,0,0.04)'
          }}>
            {/* Search */}
            <div style={{ position: 'relative', flex: '1 1 220px', minWidth: 180 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
              <input
                type="text"
                placeholder="Search by name, ticket ID, department, issue…"
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                style={{
                  width: '100%', paddingLeft: 32, paddingRight: 10,
                  paddingTop: 8, paddingBottom: 8,
                  border: '1.5px solid var(--border)', borderRadius: 'var(--r)',
                  fontSize: '0.875rem', color: 'var(--ink-1)', outline: 'none'
                }}
                onFocus={e => { e.target.style.borderColor = 'var(--primary)'; }}
                onBlur={e => { e.target.style.borderColor = 'var(--border)'; }}
              />
              {search && (
                <button onClick={() => setSearch('')} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}>
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Priority filter */}
            <select
              value={filterPriority}
              onChange={e => { setFilterPriority(e.target.value); setPage(1); }}
              style={{
                padding: '8px 12px', border: '1.5px solid var(--border)',
                borderRadius: 'var(--r)', fontSize: '0.875rem', color: 'var(--ink-1)',
                background: 'white', cursor: 'pointer', outline: 'none'
              }}
            >
              <option value="">All Priorities</option>
              {['Critical', 'High', 'Medium', 'Low'].map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>

            {/* Purchase filter */}
            <select
              value={filterPurchase}
              onChange={e => { setFilterPurchase(e.target.value); setPage(1); }}
              style={{
                padding: '8px 12px', border: '1.5px solid var(--border)',
                borderRadius: 'var(--r)', fontSize: '0.875rem', color: 'var(--ink-1)',
                background: 'white', cursor: 'pointer', outline: 'none'
              }}
            >
              <option value="">All Purchase Status</option>
              <option value="NO">No Purchase</option>
              <option value="YES">Purchase (Yes)</option>
              <option value="DONE">Delivered (Done)</option>
            </select>

            {/* Sort */}
            <select
              value={sortBy}
              onChange={e => { setSortBy(e.target.value); setPage(1); }}
              style={{
                padding: '8px 12px', border: '1.5px solid var(--border)',
                borderRadius: 'var(--r)', fontSize: '0.875rem', color: 'var(--ink-1)',
                background: 'white', cursor: 'pointer', outline: 'none'
              }}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="priority">By Priority</option>
              <option value="resolved">By Resolution Date</option>
            </select>

            {/* Clear */}
            {hasFilters && (
              <button
                onClick={clearFilters}
                className="btn btn-outline btn-sm"
                style={{ display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}
              >
                <X size={12} /> Clear Filters
              </button>
            )}

            {/* Count */}
            <span style={{ marginLeft: 'auto', fontSize: '0.8125rem', color: 'var(--muted)', whiteSpace: 'nowrap' }}>
              {filtered.length} of {requests.length} records
            </span>
          </div>

          {/* Error */}
          {error && (
            <div style={{
              background: '#FEF2F2', border: '1px solid rgba(220,38,38,0.25)',
              borderRadius: 'var(--r)', padding: '12px 16px',
              marginBottom: 20, fontSize: '0.875rem', color: 'var(--critical)',
              display: 'flex', alignItems: 'center', gap: 10
            }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />{error}
            </div>
          )}

          {/* Loading / Empty / List */}
          {loading && requests.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--muted)' }}>
              <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: '#059669', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
              <p>Loading solved data from Google Sheets…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon" style={{ background: '#ECFDF5', borderColor: '#6EE7B7' }}>
                {requests.length === 0
                  ? <CheckCircle2 size={28} color="#059669" />
                  : <Search size={28} color="#059669" />}
              </div>
              <h3>{requests.length === 0 ? 'No resolved tickets yet' : 'No matching tickets'}</h3>
              <p>{requests.length === 0
                ? 'When tickets are marked as solved they will be archived here.'
                : 'Try adjusting your search or filter criteria.'}
              </p>
              {hasFilters && (
                <button className="btn btn-outline btn-sm" onClick={clearFilters} style={{ marginTop: 12 }}>
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {pageItems.map(ticket => (
                  <SolvedRow key={ticket.ticketId} ticket={ticket} />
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
