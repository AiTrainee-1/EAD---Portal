import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { RefreshCw, Inbox, AlertTriangle, X } from 'lucide-react';
import Header from '../components/common/Header';
import StatsCards from '../components/admin/StatsCards';
import FilterBar from '../components/admin/FilterBar';
import RequestCard from '../components/admin/RequestCard';
import Pagination from '../components/common/Pagination';
import { fetchRequests } from '../services/sheetsService';
import { computeStats, getSLAInfo, isPlannedForToday } from '../utils/helpers';

const PRIORITY_ORDER = { Critical: 0, High: 1, Medium: 2, Low: 3 };
const INIT_FILTERS   = { search: '', department: '', priority: '', status: '', purchaseRequired: '', sort: 'newest' };
const PER_PAGE       = 10;

// Quick-filter predicates driven by the dashboard stat cards
const QUICK_FILTERS = {
  pending:      { label: 'Pending / Open',  test: r => r.status !== 'Resolved' },
  high:         { label: 'High Priority',   test: r => r.priority === 'High' },
  critical:     { label: 'Critical',        test: r => r.priority === 'Critical' },
  overdue:      { label: 'SLA Breached',    test: r => getSLAInfo(r.timestamp || r.createdAt).isOverdue && r.status !== 'Resolved' },
  plannedToday: { label: 'Planned Today',   test: r => isPlannedForToday(r.plannedDate) },
};

export default function AdminPage() {
  const [requests, setRequests] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [filters,  setFilters]  = useState(INIT_FILTERS);
  const [lastSync, setLastSync] = useState(null);
  const [page,     setPage]     = useState(1);
  const navigate = useNavigate();

  // Quick filter is URL-driven (?view=critical) so cards & links can deep-link
  const [searchParams, setSearchParams] = useSearchParams();
  const quickParam = searchParams.get('view') || '';
  const quick = QUICK_FILTERS[quickParam] ? quickParam : '';

  function setQuick(key) {
    if (!key || key === 'all' || key === quick) {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ view: key }, { replace: true });
    }
    setPage(1);
  }

  const loadRequests = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = await fetchRequests();
      setRequests(data);
      setLastSync(new Date());
    } catch (err) {
      console.error(err);
      setError('Failed to load requests. Check VITE_SHEETS_WEB_APP_URL in your .env file.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadRequests(); }, [loadRequests]);

  // Auto-refresh every 90 seconds
  useEffect(() => {
    const interval = setInterval(() => loadRequests(true), 90000);
    return () => clearInterval(interval);
  }, [loadRequests]);

  function handleComplete(ticketId) {
    setRequests(prev => prev.filter(r => r.ticketId !== ticketId));
  }

  // ── Filter + Sort ──
  const filtered = requests.filter(r => {
    if (quick && !QUICK_FILTERS[quick].test(r)) return false;
    const q = filters.search.toLowerCase();
    if (q) {
      const hay = `${r.ticketId} ${r.name} ${r.email} ${r.department} ${r.issue}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (filters.department       && r.department       !== filters.department)     return false;
    if (filters.priority         && r.priority         !== filters.priority)       return false;
    if (filters.status           && r.status           !== filters.status)         return false;
    if (filters.purchaseRequired && (r.purchaseRequired || 'NO') !== filters.purchaseRequired) return false;
    return true;
  }).sort((a, b) => {
    switch (filters.sort) {
      case 'oldest':   return new Date(a.timestamp || a.createdAt) - new Date(b.timestamp || b.createdAt);
      case 'priority': return (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9);
      case 'sla': {
        const { progress: pa } = getSLAInfo(a.timestamp || a.createdAt);
        const { progress: pb } = getSLAInfo(b.timestamp || b.createdAt);
        return pb - pa;
      }
      default: return new Date(b.timestamp || b.createdAt) - new Date(a.timestamp || a.createdAt);
    }
  });

  const stats     = computeStats(requests);
  const pageItems = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <>
      <Header hideAdminButton />
      <div className="admin-page">
        <div className="admin-content">

          {/* Title + Refresh */}
          <div className="admin-page-title" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div>
              <h2>Admin Dashboard</h2>
              <p>
                {lastSync
                  ? `Last synced: ${lastSync.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}`
                  : 'Loading helpdesk data…'}
              </p>
            </div>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => loadRequests()}
              disabled={loading}
              style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, marginTop: 4 }}
            >
              <RefreshCw size={14} style={loading ? { animation: 'spin 0.8s linear infinite' } : {}} />
              {loading ? 'Syncing…' : 'Refresh'}
            </button>
          </div>

          {/* Error */}
          {error && (
            <div style={{
              background: '#FEF2F2', border: '1px solid rgba(220,38,38,0.25)',
              borderRadius: 'var(--r)', padding: '12px 16px',
              display: 'flex', alignItems: 'center', gap: 10,
              marginBottom: 20, fontSize: '0.875rem', color: 'var(--critical)'
            }}>
              <AlertTriangle size={16} style={{ flexShrink: 0 }} />
              {error}
            </div>
          )}

          {/* Interactive bento stats — every card opens its filtered view */}
          <StatsCards
            stats={stats}
            activeFilter={quick}
            onFilter={setQuick}
            onNavigate={href => navigate(href)}
          />

          {/* Active quick-filter chip */}
          {quick && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14,
              animation: 'fadeIn 0.2s ease'
            }}>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                background: 'var(--primary-xlight)', color: 'var(--primary-dark)',
                border: '1px solid var(--primary-light)', borderRadius: 'var(--r-full)',
                padding: '5px 12px', fontSize: '0.8125rem', fontWeight: 700
              }}>
                Viewing: {QUICK_FILTERS[quick].label}
                <button onClick={() => setQuick('')} style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: 'var(--primary-dark)', display: 'flex', alignItems: 'center'
                }}>
                  <X size={13} />
                </button>
              </span>
            </div>
          )}

          <FilterBar filters={filters} onChange={f => { setFilters(f); setPage(1); }} count={filtered.length} total={requests.length} />

          {/* ── Ticket List ── */}
          {loading && requests.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--muted)' }}>
              <div style={{
                width: 40, height: 40, border: '3px solid var(--border)',
                borderTopColor: 'var(--primary)', borderRadius: '50%',
                animation: 'spin 0.8s linear infinite', margin: '0 auto 16px'
              }} />
              <p>Loading requests from Google Sheets…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><Inbox size={28} /></div>
              <h3>{requests.length === 0 ? 'No requests yet' : 'No matching requests'}</h3>
              <p>{requests.length === 0
                ? 'Requests submitted by employees will appear here.'
                : 'Try adjusting your search or filter criteria.'}</p>
              {quick && (
                <button className="btn btn-outline btn-sm" onClick={() => setQuick('')} style={{ marginTop: 12 }}>
                  Clear quick filter
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="requests-list">
                {pageItems.map(ticket => (
                  <RequestCard key={ticket.ticketId} ticket={ticket} onComplete={handleComplete} />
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
