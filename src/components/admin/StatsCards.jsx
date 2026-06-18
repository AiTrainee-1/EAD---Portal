import { Layers, Clock, Flame, Siren, ShoppingCart, AlertTriangle } from 'lucide-react';

const CARDS = [
  { key: 'total',          label: 'Total Requests',    icon: Layers,        cls: 'total'    },
  { key: 'pending',        label: 'Pending / Open',    icon: Clock,         cls: 'pending'  },
  { key: 'high',           label: 'High Priority',     icon: Flame,         cls: 'high'     },
  { key: 'critical',       label: 'Critical',          icon: Siren,         cls: 'critical' },
  { key: 'purchaseNeeded', label: 'Purchase Required', icon: ShoppingCart,  cls: 'resolved' },
];

export default function StatsCards({ stats }) {
  return (
    <div className="stats-grid">
      {CARDS.map(({ key, label, icon: Icon, cls }) => (
        <div key={key} className={`stat-card ${cls}`}>
          <div className="stat-icon"><Icon size={18} /></div>
          <div className="stat-value">{stats[key] ?? 0}</div>
          <div className="stat-label">{label}</div>
          {key === 'purchaseNeeded' && stats[key] > 0 && (
            <div style={{ fontSize: '0.6875rem', color: 'var(--gold)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 3 }}>
              <AlertTriangle size={10} /> Needs attention
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
