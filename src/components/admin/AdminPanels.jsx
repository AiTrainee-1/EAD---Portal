import { useState } from 'react';
import {
  Bell, AlertCircle, AlertTriangle,
  ChevronDown, ChevronUp,
  Building2, Clock, Flame, Siren, CheckCircle2
} from 'lucide-react';
import { PRIORITY_CONFIG, STATUS_CONFIG, isDueTomorrow, formatDate } from '../../utils/helpers';

// ── Compact row shown inside each panel ──
function MiniTicketRow({ ticket }) {
  const pCfg = PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.Medium;
  const sCfg = STATUS_CONFIG[ticket.status]     || STATUS_CONFIG['Open'];

  return (
    <div className="mini-ticket-row" style={{ borderLeftColor: pCfg.color }}>
      {/* Info column */}
      <div className="mini-ticket-info">
        <span className="ticket-id">{ticket.ticketId}</span>
        <span className="mini-ticket-name">{ticket.name}</span>
        <span className="badge badge-dept">
          <Building2 size={9} />{ticket.department}
        </span>
      </div>

      {/* Issue text */}
      <div className="mini-ticket-issue">{ticket.issue}</div>

      {/* Badges */}
      <div className="mini-ticket-badges">
        <span className={`badge badge-priority-${ticket.priority}`}>{ticket.priority}</span>
        <span
          className="badge"
          style={{
            background: sCfg.bg,
            color: sCfg.color,
            border: `1px solid ${sCfg.border || sCfg.color}40`
          }}
        >
          {ticket.status}
        </span>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════
//  1. REMINDER PANEL
//     Shows tickets with status = "Will be resolved today"
// ═══════════════════════════════════════
export function ReminderPanel({ requests }) {
  const [collapsed, setCollapsed] = useState(false);
  const reminders = requests.filter(r => r.status === 'Will be resolved today');

  return (
    <div className="admin-panel reminder-panel">
      <button className="panel-header" onClick={() => setCollapsed(c => !c)}>
        <div className="panel-header-left">
          <div className="panel-header-icon reminder-icon">
            <Bell size={16} />
          </div>
          <div>
            <h3 className="panel-title">Reminders</h3>
            <p className="panel-subtitle">Tickets marked "Will be resolved today"</p>
          </div>
        </div>
        <div className="panel-header-right">
          <span className="panel-count reminder-count">{reminders.length}</span>
          {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </div>
      </button>

      {!collapsed && (
        <div className="panel-body">
          {reminders.length === 0 ? (
            <div className="panel-empty">
              <CheckCircle2 size={18} />
              <span>No tickets are marked for resolution today.</span>
            </div>
          ) : (
            <div className="mini-ticket-list">
              {reminders.map(t => <MiniTicketRow key={t.ticketId} ticket={t} />)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════
//  2. NOTIFICATIONS PANEL
//     SLA expires in 24–48 h (due tomorrow)
// ═══════════════════════════════════════
export function NotificationsPanel({ requests }) {
  const [collapsed, setCollapsed] = useState(false);

  const dueTomorrow = requests.filter(r =>
    r.status !== 'Resolved' && isDueTomorrow(r.timestamp || r.createdAt)
  );
  const highCount     = dueTomorrow.filter(r => r.priority === 'High').length;
  const criticalCount = dueTomorrow.filter(r => r.priority === 'Critical').length;

  return (
    <div className="admin-panel notif-panel">
      <button className="panel-header" onClick={() => setCollapsed(c => !c)}>
        <div className="panel-header-left">
          <div className="panel-header-icon notif-icon">
            <AlertCircle size={16} />
          </div>
          <div>
            <h3 className="panel-title">Notifications</h3>
            <p className="panel-subtitle">Upcoming SLA deadlines — due within the next 24–48 hours</p>
          </div>
        </div>
        <div className="panel-header-right">
          {dueTomorrow.length > 0 && (
            <span className="panel-count notif-count">{dueTomorrow.length}</span>
          )}
          {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </div>
      </button>

      {!collapsed && (
        <div className="panel-body">
          {/* Three metric chips */}
          <div className="notif-chips">
            <div className="notif-chip notif-chip-total">
              <Clock size={20} />
              <div className="notif-chip-num">{dueTomorrow.length}</div>
              <div className="notif-chip-label">Due Tomorrow</div>
            </div>
            <div className="notif-chip notif-chip-high">
              <Flame size={20} />
              <div className="notif-chip-num">{highCount}</div>
              <div className="notif-chip-label">High Priority</div>
            </div>
            <div className="notif-chip notif-chip-critical">
              <Siren size={20} />
              <div className="notif-chip-num">{criticalCount}</div>
              <div className="notif-chip-label">Critical</div>
            </div>
          </div>

          {/* Ticket list */}
          {dueTomorrow.length > 0 ? (
            <div className="mini-ticket-list" style={{ marginTop: 14 }}>
              {dueTomorrow.map(t => <MiniTicketRow key={t.ticketId} ticket={t} />)}
            </div>
          ) : (
            <div className="panel-empty" style={{ marginTop: 14 }}>
              <AlertCircle size={18} />
              <span>No tickets are due in the next 24–48 hours.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════
//  3. UNRESOLVED ISSUES PANEL
//     All tickets not yet resolved
// ═══════════════════════════════════════
export function UnresolvedPanel({ requests }) {
  const [collapsed, setCollapsed] = useState(true); // collapsed by default

  const unresolved = requests.filter(r => r.status !== 'Resolved');

  return (
    <div className="admin-panel unresolved-panel">
      <button className="panel-header" onClick={() => setCollapsed(c => !c)}>
        <div className="panel-header-left">
          <div className="panel-header-icon unresolved-icon">
            <AlertTriangle size={16} />
          </div>
          <div>
            <h3 className="panel-title">Unresolved Issues</h3>
            <p className="panel-subtitle">All tickets pending resolution</p>
          </div>
        </div>
        <div className="panel-header-right">
          <span className="panel-count unresolved-count">{unresolved.length}</span>
          {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </div>
      </button>

      {!collapsed && (
        <div className="panel-body">
          {unresolved.length === 0 ? (
            <div className="panel-empty">
              <CheckCircle2 size={18} />
              <span>All tickets are resolved. Great work! 🎉</span>
            </div>
          ) : (
            <div className="mini-ticket-list">
              {unresolved.map(t => <MiniTicketRow key={t.ticketId} ticket={t} />)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
