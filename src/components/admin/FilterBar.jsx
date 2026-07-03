import { Search, RotateCcw } from 'lucide-react';
import { DEPARTMENTS, PRIORITIES, STATUSES } from '../../utils/helpers';

export default function FilterBar({ filters, onChange, count, total }) {
  function set(key, value) { onChange({ ...filters, [key]: value }); }

  function reset() {
    onChange({ search: '', department: '', priority: '', status: '', purchaseRequired: '', sort: 'newest' });
  }

  const hasActiveFilters =
    filters.search || filters.department || filters.priority ||
    filters.status || filters.purchaseRequired || filters.sort !== 'newest';

  return (
    <div className="filter-bar">
      {/* Search */}
      <div className="search-wrap">
        <Search size={15} />
        <input
          type="search"
          className="search-input"
          placeholder="Search name, ticket ID, issue, department…"
          value={filters.search}
          onChange={e => set('search', e.target.value)}
        />
      </div>

      <div className="filter-divider" />

      {/* Department */}
      <select className="filter-select" value={filters.department} onChange={e => set('department', e.target.value)} title="Filter by department">
        <option value="">All Departments</option>
        {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
      </select>

      {/* Priority */}
      <select className="filter-select" value={filters.priority} onChange={e => set('priority', e.target.value)} title="Filter by priority">
        <option value="">All Priorities</option>
        {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
      </select>

      {/* Status */}
      <select className="filter-select" value={filters.status} onChange={e => set('status', e.target.value)} title="Filter by status">
        <option value="">All Statuses</option>
        {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
      </select>

      {/* Purchase Required */}
      <select className="filter-select" value={filters.purchaseRequired} onChange={e => set('purchaseRequired', e.target.value)} title="Purchase Required">
        <option value="">All</option>
        <option value="YES">🛒 Purchase Required</option>
        <option value="NO">No Purchase</option>
        <option value="DONE">✓ Purchase Done</option>
      </select>

      {/* Sort */}
      <select className="filter-select" value={filters.sort} onChange={e => set('sort', e.target.value)} title="Sort requests">
        <option value="newest">Newest First</option>
        <option value="oldest">Oldest First</option>
        <option value="priority">By Priority</option>
        <option value="sla">By SLA (Urgent)</option>
      </select>

      {/* Reset */}
      {hasActiveFilters && (
        <button className="btn btn-outline btn-sm" onClick={reset} title="Clear filters"
          style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
          <RotateCcw size={13} /> Clear
        </button>
      )}

      <div className="filter-divider" />
      <div className="filter-count">
        <strong>{count}</strong> of {total}
      </div>
    </div>
  );
}
