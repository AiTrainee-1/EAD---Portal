import { Layers, Clock, Flame, Siren, ShoppingCart, AlertTriangle, CalendarCheck, ChevronRight } from 'lucide-react';

// Every card is interactive: clicking it opens the corresponding filtered view.
// `filter` cards toggle a quick-filter on the dashboard list;
// `href` cards navigate to another admin page (deep-linked).
const CARDS = [
  { key: 'total',          label: 'Total Requests',    icon: Layers,        cls: 'total',    filter: 'all',          hint: 'Show everything' },
  { key: 'pending',        label: 'Pending / Open',    icon: Clock,         cls: 'pending',  filter: 'pending',      hint: 'Unresolved tickets' },
  { key: 'high',           label: 'High Priority',     icon: Flame,         cls: 'high',     filter: 'high',         hint: 'Priority = High' },
  { key: 'critical',       label: 'Critical',          icon: Siren,         cls: 'critical', filter: 'critical',     hint: 'Priority = Critical' },
  { key: 'overdue',        label: 'SLA Breached',      icon: AlertTriangle, cls: 'critical', filter: 'overdue',      hint: 'Past the 3-day SLA' },
  { key: 'plannedToday',   label: 'Planned Today',     icon: CalendarCheck, cls: 'pending',  filter: 'plannedToday', hint: 'Planned date = today' },
  { key: 'purchaseNeeded', label: 'Pending Purchases', icon: ShoppingCart,  cls: 'resolved', href: '/admin/purchases?tab=YES', hint: 'Open Purchase Required tab' },
];

export default function StatsCards({ stats, activeFilter, onFilter, onNavigate }) {
  return (
    <div className="stats-grid bento-stats">
      {CARDS.map(({ key, label, icon: Icon, cls, filter, href, hint }) => {
        const isActive = filter && activeFilter === filter && filter !== 'all';
        return (
          <button
            key={key}
            className={`stat-card stat-card-btn ${cls}${isActive ? ' stat-active' : ''}`}
            title={hint}
            onClick={() => (href ? onNavigate(href) : onFilter(filter))}
          >
            <div className="stat-icon"><Icon size={18} /></div>
            <div className="stat-value">{stats[key] ?? 0}</div>
            <div className="stat-label">{label}</div>
            <div className="stat-cta">
              {href ? <>Open <ChevronRight size={10} /></> : isActive ? 'Filtering ✓' : <>Filter <ChevronRight size={10} /></>}
            </div>
            {key === 'purchaseNeeded' && stats.purchaseOverdue > 0 && (
              <div style={{ fontSize: '0.6875rem', color: '#DC2626', marginTop: 4, display: 'flex', alignItems: 'center', gap: 3, fontWeight: 700 }}>
                <AlertTriangle size={10} /> {stats.purchaseOverdue} due / overdue
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
