import { useState } from 'react';
import {
  ChevronDown, ChevronUp, Phone, Mail, CalendarDays, Building2,
  CheckCircle2, MessageSquare, Tag, X, ShoppingCart, ClipboardEdit,
  Save, Clock, AlertCircle, History, Lock, ListChecks
} from 'lucide-react';
import {
  PRIORITY_CONFIG, STATUS_CONFIG, getSLAInfo, formatDate, STATUSES,
  PURCHASE_CONFIG, PURCHASE_OPTIONS, getPurchaseDueInfo
} from '../../utils/helpers';
import {
  completeRequest, updateRequestDetails, updateRequestStatus,
  updatePurchaseStatus, updatePlannedDate, fetchHistory
} from '../../services/sheetsService';

// ── Signature element: SLA countdown ring ──
function SLARing({ timestamp, size = 56 }) {
  const src = timestamp;
  const { progress, isOverdue, color } = getSLAInfo(src);
  const r    = (size / 2) - 5;
  const circ = 2 * Math.PI * r;

  return (
    <div className="sla-ring-wrap" style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}
        style={{ transform: 'rotate(-90deg)', position: 'absolute', inset: 0 }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#E2E8F0" strokeWidth="4" />
        <circle
          cx={size/2} cy={size/2} r={r}
          fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * progress}
          style={{ transition: 'all 0.6s ease', opacity: isOverdue ? 0.4 : 1 }}
        />
        {isOverdue && (
          <circle
            cx={size/2} cy={size/2} r={r}
            fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"
            strokeDasharray={`${circ * 0.18} ${circ * 0.82}`}
            style={{ animation: 'spin 1.5s linear infinite' }}
          />
        )}
      </svg>
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column'
      }}>
        {isOverdue
          ? <span style={{ fontSize: 9, fontWeight: 800, color, letterSpacing: '0.04em' }}>OVR</span>
          : <span style={{ fontSize: 11, fontWeight: 800, color }}>
              {Math.max(0, Math.floor((1 - progress) * 3))}d
            </span>
        }
      </div>
    </div>
  );
}

// ── Lifecycle checklist item ──
function ChecklistItem({ done, blocked, label, detail }) {
  const color = done ? 'var(--success)' : blocked ? '#DC2626' : 'var(--muted)';
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '8px 0' }}>
      <span style={{ flexShrink: 0, marginTop: 1, color }}>
        {done ? <CheckCircle2 size={16} /> : blocked ? <Lock size={16} /> : <Clock size={16} />}
      </span>
      <div>
        <div style={{ fontSize: '0.875rem', fontWeight: 600, color: done ? 'var(--ink-1)' : color }}>{label}</div>
        {detail && <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 1 }}>{detail}</div>}
      </div>
    </div>
  );
}

// ── Completion modal with real-world lifecycle gating ──
function CompleteModal({ ticket, localState, onClose, onDone }) {
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState('');

  const purchase       = (localState.purchaseRequired || 'NO').toUpperCase();
  const purchaseOk     = purchase !== 'YES';               // YES = still pending → blocked
  const hasRemarks     = !!localState.remarks.trim();
  const canSolve       = purchaseOk;

  async function submit() {
    if (!canSolve) return;
    setSaving(true);
    setError('');
    try {
      await completeRequest(ticket.ticketId, {
        remarks:          localState.remarks,
        purchaseRequired: localState.purchaseRequired,
        plannedDate:      localState.plannedDate
      });
      onDone(ticket.ticketId);
    } catch (err) {
      console.error(err);
      setError(err.code === 'PURCHASE_PENDING'
        ? 'The backend blocked this: purchase is still pending. Mark it Done or No first.'
        : `Could not complete the ticket: ${err.message || 'network error'}. Please retry.`);
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card completion-modal">
        <div className="modal-header">
          <h2 style={{ fontSize: '1.0625rem' }}>Mark as Solved</h2>
          <p style={{ fontSize: '0.8125rem', color: 'rgba(255,255,255,0.55)' }}>{ticket.ticketId}</p>
          <button className="modal-close" onClick={onClose}><X size={14} /></button>
        </div>
        <div className="modal-body">
          <div className="resolution-note">
            <strong>{ticket.name}</strong> — {ticket.department}<br />
            <span style={{ fontSize: '0.8125rem' }}>{ticket.issue}</span>
          </div>

          {/* ── Lifecycle checklist ── */}
          <div style={{
            border: '1px solid var(--border)', borderRadius: 'var(--r)',
            padding: '6px 14px', marginBottom: 14, background: 'var(--surface)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 0 4px', fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <ListChecks size={13} /> Resolution checklist
            </div>
            <ChecklistItem
              done
              label="Request received & tracked"
              detail={`Submitted ${formatDate(ticket.timestamp || ticket.createdAt)}`}
            />
            <ChecklistItem
              done={purchaseOk}
              blocked={!purchaseOk}
              label={purchaseOk
                ? (purchase === 'DONE' ? 'Purchase completed & verified' : 'No purchase required')
                : 'Purchase still pending'}
              detail={!purchaseOk
                ? 'Mark the Purchase Status as Done (bought & delivered) or No before solving.'
                : localState.plannedDate ? `Planned date: ${localState.plannedDate}` : undefined}
            />
            <ChecklistItem
              done={hasRemarks}
              label={hasRemarks ? 'Resolution notes recorded' : 'Resolution notes (recommended)'}
              detail={hasRemarks ? undefined : 'Adding remarks keeps the audit trail complete.'}
            />
            <ChecklistItem
              done={false}
              label="Move to Solved archive"
              detail="Status set to Resolved, Actual Date stamped, row moved to Sheet2, history logged."
            />
          </div>

          {!purchaseOk && (
            <div style={{
              background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: 'var(--r)',
              padding: '10px 14px', marginBottom: 12, fontSize: '0.8125rem', color: '#DC2626',
              display: 'flex', alignItems: 'center', gap: 8
            }}>
              <Lock size={14} style={{ flexShrink: 0 }} />
              This ticket cannot be solved yet — the purchase is still pending.
            </div>
          )}

          {error && (
            <div style={{
              background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: 'var(--r)',
              padding: '10px 14px', marginBottom: 12, fontSize: '0.8125rem', color: '#DC2626',
              display: 'flex', alignItems: 'center', gap: 8
            }}>
              <AlertCircle size={14} style={{ flexShrink: 0 }} />{error}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
            <button className="btn btn-outline btn-sm" onClick={onClose} style={{ flex: 1 }}>Cancel</button>
            <button
              className="btn btn-success btn-sm"
              onClick={submit}
              disabled={saving || !canSolve}
              style={{ flex: 2, opacity: canSolve ? 1 : 0.5, cursor: canSolve ? 'pointer' : 'not-allowed' }}
            >
              {saving ? 'Saving…' : canSolve ? '✓ Confirm Resolution' : '🔒 Purchase Pending'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Per-ticket history panel (audit trail from the History sheet) ──
function TicketHistory({ ticketId }) {
  const [items,   setItems]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [open,    setOpen]    = useState(false);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && items === null) {
      setLoading(true);
      try {
        setItems(await fetchHistory(ticketId));
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    }
  }

  return (
    <div style={{ marginTop: 14 }}>
      <button className="btn btn-outline btn-sm" onClick={toggle}
        style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <History size={13} />
        {open ? 'Hide History' : 'View History'}
      </button>

      {open && (
        <div style={{
          marginTop: 10, background: 'white', border: '1px solid var(--border)',
          borderRadius: 'var(--r)', padding: '10px 14px', maxHeight: 220, overflowY: 'auto'
        }}>
          {loading ? (
            <p style={{ fontSize: '0.8125rem', color: 'var(--muted)' }}>Loading history…</p>
          ) : !items || items.length === 0 ? (
            <p style={{ fontSize: '0.8125rem', color: 'var(--muted)' }}>
              No history recorded yet for this ticket.
            </p>
          ) : (
            items.map((h, i) => (
              <div key={i} style={{
                display: 'flex', gap: 8, padding: '6px 0',
                borderBottom: i < items.length - 1 ? '1px solid var(--surface-2)' : 'none',
                fontSize: '0.75rem'
              }}>
                <span style={{ color: 'var(--muted)', flexShrink: 0, minWidth: 118 }}>
                  {formatDate(h.timestamp)}
                </span>
                <span style={{ color: 'var(--ink-2)' }}>
                  <strong style={{ color: 'var(--primary-dark)' }}>{h.field || h.action}</strong>
                  {h.oldValue || h.newValue
                    ? <> : {h.oldValue ? <s style={{ color: 'var(--muted)' }}>{h.oldValue}</s> : '—'} → <strong>{h.newValue || '—'}</strong></>
                    : null}
                  <span style={{ color: 'var(--muted)' }}> · {h.updatedBy}</span>
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ── Save-state indicator (Saving… / Synced / Failed) ──
function SaveIndicator({ saving, flash, failed, errMsg }) {
  if (saving) return (
    <span style={{ fontSize: '0.6875rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
      <span style={{ width: 10, height: 10, border: '2px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />
      Saving…
    </span>
  );
  if (failed) return (
    <span title={errMsg || 'Save failed'} style={{ fontSize: '0.6875rem', color: '#DC2626', display: 'flex', alignItems: 'center', gap: 4, cursor: 'help' }}>
      <AlertCircle size={11} /> {errMsg && /Code\.gs|Redeploy|Unknown/i.test(errMsg) ? 'Backend outdated — redeploy Code.gs' : 'Save failed — retry'}
    </span>
  );
  if (flash) return (
    <span style={{ fontSize: '0.6875rem', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 4, animation: 'fadeIn 0.2s ease' }}>
      <CheckCircle2 size={11} /> Synced to Sheet
    </span>
  );
  return null;
}

// ── Main RequestCard ──
export default function RequestCard({ ticket, onComplete }) {
  const [expanded,     setExpanded]     = useState(false);
  const [showComplete, setShowComplete] = useState(false);
  const [savingAdmin,  setSavingAdmin]  = useState(false);
  const [savedFlash,   setSavedFlash]   = useState(false);
  const [savedFailed,  setSavedFailed]  = useState(false);
  // Per-field save states: { status, purchase, planned } → 'saving'|'ok'|'fail'|null
  const [fieldState,   setFieldState]   = useState({});
  const [fieldErr,     setFieldErr]     = useState({});

  // Local editable state for admin fields
  const [adminFields, setAdminFields] = useState({
    remarks:          ticket.remarks          || '',
    purchaseRequired: (ticket.purchaseRequired || 'NO').toUpperCase(),
    plannedDate:      ticket.plannedDate      || '',
    status:           ticket.status           || 'Open'
  });

  function updateAdmin(key, val) {
    setAdminFields(p => ({ ...p, [key]: val }));
  }

  function setField(field, state) {
    setFieldState(p => ({ ...p, [field]: state }));
    if (state === 'ok') setTimeout(() => setFieldState(p => (p[field] === 'ok' ? { ...p, [field]: null } : p)), 2500);
  }

  // Generic instant-save wrapper: optimistic UI, reverts on failure
  async function autoSave(field, prevValue, apply, save) {
    apply();
    setField(field, 'saving');
    try {
      await save();
      setField(field, 'ok');
      setFieldErr(p => ({ ...p, [field]: '' }));
    } catch (err) {
      console.error(err);
      setField(field, 'fail');
      setFieldErr(p => ({ ...p, [field]: err.message || 'Save failed' }));
      // revert the optimistic update so the UI reflects the real sheet state
      prevValue();
    }
  }

  function handleStatusChange(newStatus) {
    const prev = adminFields.status;
    autoSave('status',
      () => updateAdmin('status', prev),
      () => updateAdmin('status', newStatus),
      () => updateRequestStatus(ticket.ticketId, newStatus)
    );
  }

  function handlePurchaseChange(newValue) {
    const prev = adminFields.purchaseRequired;
    autoSave('purchase',
      () => updateAdmin('purchaseRequired', prev),
      () => updateAdmin('purchaseRequired', newValue),
      () => updatePurchaseStatus(ticket.ticketId, newValue)
    );
  }

  function handlePlannedDateChange(newDate) {
    const prev = adminFields.plannedDate;
    autoSave('planned',
      () => updateAdmin('plannedDate', prev),
      () => updateAdmin('plannedDate', newDate),
      () => updatePlannedDate(ticket.ticketId, newDate)
    );
  }

  async function saveAdminFields() {
    setSavingAdmin(true);
    setSavedFailed(false);
    try {
      await updateRequestDetails(ticket.ticketId, adminFields);
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 2000);
    } catch (err) {
      console.error(err);
      setSavedFailed(true);
    } finally {
      setSavingAdmin(false);
    }
  }

  const cfg = PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.Medium;
  const statusCfg = STATUS_CONFIG[adminFields.status] || STATUS_CONFIG['Open'];
  const { isOverdue, label: slaLabel, color: slaColor } = getSLAInfo(ticket.timestamp || ticket.createdAt);
  const hasPurchase = adminFields.purchaseRequired === 'YES' || adminFields.purchaseRequired === 'DONE';
  const purchaseDue = getPurchaseDueInfo({ ...ticket, ...adminFields });

  return (
    <>
      <div className={`request-card${isOverdue ? ' overdue' : ''}${expanded ? ' expanded' : ''}`}>
        {/* Left priority accent */}
        <div className="request-card-accent" style={{ background: cfg.color }} />

        {/* Overdue banner */}
        {isOverdue && (
          <div className="overdue-banner">
            ⚠ SLA breached — {slaLabel}
          </div>
        )}

        {/* Body row */}
        <div className="request-card-body">
          <div className="request-card-main">

            {/* Badges row */}
            <div className="request-card-top">
              <span className="ticket-id">{ticket.ticketId}</span>
              <span className="badge badge-dept">
                <Building2 size={9} />
                {ticket.department}
              </span>
              <span className={`badge badge-priority-${ticket.priority}`}>{ticket.priority}</span>
              <span className={`badge ${ticket.submissionType === 'Trouble Ticket' ? 'badge-type-trouble' : 'badge-type-resolution'}`}>
                {ticket.submissionType === 'Trouble Ticket' ? '🔧 Trouble' : '✅ Resolution'}
              </span>
              {/* Status badge */}
              <span className="badge" style={{
                background: statusCfg.bg, color: statusCfg.color,
                border: `1px solid ${statusCfg.color}40`
              }}>
                {adminFields.status}
              </span>
              {/* Purchase Status badge */}
              {hasPurchase && (() => {
                const pc = PURCHASE_CONFIG[adminFields.purchaseRequired] || PURCHASE_CONFIG.YES;
                return (
                  <span className="badge" style={{ background: pc.bg, color: pc.color, border: `1px solid ${pc.border}` }}>
                    <ShoppingCart size={9} /> {pc.label}
                  </span>
                );
              })()}
              {/* Purchase follow-up alert badge */}
              {purchaseDue && purchaseDue.state !== 'scheduled' && (
                <span className="badge" style={{
                  background: purchaseDue.bg, color: purchaseDue.color,
                  border: `1px solid ${purchaseDue.border}`, fontWeight: 700
                }}>
                  {purchaseDue.state === 'overdue' ? '🔴' : purchaseDue.state === 'dueToday' ? '🟠' : '🟡'} Purchase: {purchaseDue.label}
                </span>
              )}
            </div>

            <div className="request-name">{ticket.name}</div>
            <div className="request-issue">{ticket.issue}</div>

            {/* Meta */}
            <div className="request-meta">
              <span className="meta-item"><Mail size={11} />{ticket.email}</span>
              <span className="meta-item"><Phone size={11} />{ticket.contactNumber || ticket.contactno}</span>
              <span className="meta-item" title="Request date (submitted by the user)">
                <CalendarDays size={11} />{formatDate(ticket.timestamp || ticket.createdAt)}
              </span>
              {adminFields.plannedDate && (
                <span className="meta-item" style={{ color: 'var(--primary)' }}>
                  <Clock size={11} />Planned: {adminFields.plannedDate}
                </span>
              )}
              {ticket.actualDate && (
                <span className="meta-item" style={{ color: 'var(--success)' }}>
                  <CheckCircle2 size={11} />Actual: {ticket.actualDate}
                </span>
              )}
            </div>

            {/* Remarks preview (if any) */}
            {adminFields.remarks && !expanded && (
              <div style={{ marginTop: 6, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                <ClipboardEdit size={12} style={{ color: 'var(--muted)', marginTop: 2, flexShrink: 0 }} />
                <span style={{ fontSize: '0.8125rem', color: 'var(--ink-3)', fontStyle: 'italic' }}>
                  {adminFields.remarks.length > 80 ? adminFields.remarks.slice(0, 80) + '…' : adminFields.remarks}
                </span>
              </div>
            )}
          </div>

          {/* Right: SLA ring + expand */}
          <div className="request-card-right">
            <SLARing timestamp={ticket.timestamp || ticket.createdAt} size={56} />
            <div className="sla-label">SLA</div>
            <div className="sla-time" style={{ color: slaColor }}>{slaLabel}</div>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => setExpanded(x => !x)}
              style={{ padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 4 }}
            >
              {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              {expanded ? 'Less' : 'More'}
            </button>
          </div>
        </div>

        {/* ── Expanded Admin Panel ── */}
        {expanded && (
          <div style={{
            borderTop: '1px solid var(--border)',
            background: '#FAFCFF',
            padding: '20px 20px 20px 25px',
            animation: 'fadeIn 0.2s ease'
          }}>
            <div className="admin-panel-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>

              {/* Left: Remarks + Status */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

                {/* Problem Status */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-3)',
                      textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Problem Status
                    </label>
                    <SaveIndicator saving={fieldState.status === 'saving'} flash={fieldState.status === 'ok'} failed={fieldState.status === 'fail'} errMsg={fieldErr.status} />
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {STATUSES.map(s => {
                      const sc = STATUS_CONFIG[s] || STATUS_CONFIG['Open'];
                      const sel = adminFields.status === s;
                      return (
                        <button
                          key={s}
                          onClick={() => handleStatusChange(s)}
                          disabled={fieldState.status === 'saving'}
                          style={{
                            padding: '5px 11px',
                            borderRadius: 'var(--r-full)',
                            border: `1.5px solid ${sel ? sc.color : 'var(--border)'}`,
                            background: sel ? sc.bg : 'white',
                            color: sel ? sc.color : 'var(--ink-3)',
                            fontSize: '0.6875rem',
                            fontWeight: sel ? 700 : 500,
                            cursor: fieldState.status === 'saving' ? 'not-allowed' : 'pointer',
                            transition: 'all 0.15s',
                            opacity: fieldState.status === 'saving' && !sel ? 0.5 : 1
                          }}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Remarks/Details */}
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted)',
                    textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>
                    <ClipboardEdit size={11} style={{ display: 'inline', marginRight: 4 }} />
                    Remarks / Details
                  </label>
                  <textarea
                    value={adminFields.remarks}
                    onChange={e => updateAdmin('remarks', e.target.value)}
                    placeholder="Add admin remarks, steps taken, or any notes…"
                    style={{
                      width: '100%', minHeight: 90,
                      padding: '10px 12px',
                      border: '1.5px solid var(--border)',
                      borderRadius: 'var(--r)',
                      fontSize: '0.875rem', color: 'var(--ink-1)',
                      resize: 'vertical', outline: 'none',
                      fontFamily: 'Inter, sans-serif', lineHeight: 1.5
                    }}
                    onFocus={e => { e.target.style.borderColor = 'var(--primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(0,158,195,0.12)'; }}
                    onBlur={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.boxShadow = 'none'; }}
                  />
                </div>
              </div>

              {/* Right: Purchase Required + Planned Date + Info */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

                {/* Purchase Status */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted)',
                      textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      <ShoppingCart size={11} style={{ display: 'inline', marginRight: 4 }} />
                      Purchase Status
                    </label>
                    <SaveIndicator saving={fieldState.purchase === 'saving'} flash={fieldState.purchase === 'ok'} failed={fieldState.purchase === 'fail'} errMsg={fieldErr.purchase} />
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {PURCHASE_OPTIONS.map(opt => {
                      const pc  = PURCHASE_CONFIG[opt];
                      const sel = adminFields.purchaseRequired === opt;
                      return (
                        <button
                          key={opt}
                          onClick={() => handlePurchaseChange(opt)}
                          disabled={fieldState.purchase === 'saving'}
                          style={{
                            flex: 1,
                            padding: '8px 0',
                            borderRadius: 'var(--r)',
                            border: `2px solid ${sel ? pc.border : 'var(--border)'}`,
                            background: sel ? pc.bg : 'white',
                            color: sel ? pc.color : 'var(--muted)',
                            fontSize: '0.8rem',
                            fontWeight: sel ? 700 : 400,
                            cursor: fieldState.purchase === 'saving' ? 'not-allowed' : 'pointer',
                            transition: 'all 0.15s',
                            opacity: fieldState.purchase === 'saving' && !sel ? 0.5 : 1
                          }}
                        >
                          {pc.label}
                        </button>
                      );
                    })}
                  </div>
                  {adminFields.purchaseRequired === 'YES' && !adminFields.plannedDate && (
                    <p style={{ fontSize: '0.75rem', color: '#D97706', marginTop: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <AlertCircle size={11} /> Set a Planned Date so this purchase reappears for follow-up.
                    </p>
                  )}
                </div>

                {/* Planned Date — auto-saves on change */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted)',
                      textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      <CalendarDays size={11} style={{ display: 'inline', marginRight: 4 }} />
                      Planned Date
                    </label>
                    <SaveIndicator saving={fieldState.planned === 'saving'} flash={fieldState.planned === 'ok'} failed={fieldState.planned === 'fail'} errMsg={fieldErr.planned} />
                  </div>
                  <input
                    type="date"
                    value={adminFields.plannedDate}
                    onChange={e => handlePlannedDateChange(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      border: '1.5px solid var(--border)',
                      borderRadius: 'var(--r)',
                      fontSize: '0.875rem', color: 'var(--ink-1)',
                      outline: 'none', background: 'white',
                      cursor: 'pointer'
                    }}
                    onFocus={e => { e.target.style.borderColor = 'var(--primary)'; }}
                    onBlur={e => { e.target.style.borderColor = 'var(--border)'; }}
                  />
                </div>

                {/* Quick info */}
                <div style={{
                  background: 'white', border: '1px solid var(--border)',
                  borderRadius: 'var(--r)', padding: '12px'
                }}>
                  {[
                    ['Ticket ID',    ticket.ticketId,                   Tag],
                    ['Submitted',    formatDate(ticket.timestamp || ticket.createdAt), CalendarDays],
                    ['Actual Date',  ticket.actualDate || '—',          CheckCircle2],
                    ['Last Update',  ticket.lastUpdated ? `${formatDate(ticket.lastUpdated)}${ticket.updatedBy ? ` · ${ticket.updatedBy}` : ''}` : '—', History],
                  ].map(([lbl, val, Icon]) => (
                    <div key={lbl} style={{ display: 'flex', gap: 6, fontSize: '0.8125rem', marginBottom: 6 }}>
                      <Icon size={12} color="var(--muted)" style={{ flexShrink: 0, marginTop: 2 }} />
                      <span style={{ color: 'var(--muted)', minWidth: 80 }}>{lbl}:</span>
                      <span style={{ color: 'var(--ink-1)', fontWeight: 500 }}>{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Save admin fields button + history */}
            <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button
                className="btn btn-primary btn-sm"
                onClick={saveAdminFields}
                disabled={savingAdmin}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                {savingAdmin
                  ? <><span style={{ width: 13, height: 13, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} /> Saving…</>
                  : <><Save size={13} /> Save Admin Notes</>
                }
              </button>
              {savedFlash && (
                <span style={{ fontSize: '0.8125rem', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 4, animation: 'fadeIn 0.2s ease' }}>
                  <CheckCircle2 size={14} /> Saved to Sheet!
                </span>
              )}
              {savedFailed && (
                <span style={{ fontSize: '0.8125rem', color: '#DC2626', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <AlertCircle size={14} /> Save failed — check connection and retry.
                </span>
              )}
            </div>

            <TicketHistory ticketId={ticket.ticketId} />
          </div>
        )}

        {/* ── Action bar ── */}
        <div className="request-card-actions">
          <button
            className="btn btn-success btn-sm"
            onClick={() => setShowComplete(true)}
            title={adminFields.purchaseRequired === 'YES'
              ? 'Purchase pending — complete the purchase before solving'
              : 'Open the resolution checklist'}
            style={adminFields.purchaseRequired === 'YES' ? { opacity: 0.65 } : undefined}
          >
            {adminFields.purchaseRequired === 'YES' ? <Lock size={14} /> : <CheckCircle2 size={14} />}
            Mark as Solved
          </button>
          <button className="btn btn-outline btn-sm" onClick={() => setExpanded(x => !x)}>
            <MessageSquare size={13} />
            {expanded ? 'Hide Admin Panel' : 'Open Admin Panel'}
          </button>
          {hasPurchase && (() => {
            const pc = PURCHASE_CONFIG[adminFields.purchaseRequired] || PURCHASE_CONFIG.YES;
            return (
              <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: pc.color,
                fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                <ShoppingCart size={12} /> {pc.label}
              </span>
            );
          })()}
        </div>
      </div>

      {showComplete && (
        <CompleteModal
          ticket={ticket}
          localState={adminFields}
          onClose={() => setShowComplete(false)}
          onDone={id => { setShowComplete(false); onComplete(id); }}
        />
      )}
    </>
  );
}
