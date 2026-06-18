import { useState } from 'react';
import {
  Ticket, RefreshCw, User, Building2, Mail, Phone,
  AlertTriangle, MessageSquare, Send, ChevronDown
} from 'lucide-react';
import {
  DEPARTMENTS, PRIORITIES, PRIORITY_CONFIG,
  SUBMISSION_TYPES, generateTicketId
} from '../../utils/helpers';
import { submitRequest } from '../../services/sheetsService';
import SuccessMessage from './SuccessMessage';

const INIT = {
  submissionType: '',
  name: '',
  department: '',
  email: '',
  contactNumber: '',
  priority: '',
  issue: ''
};

export default function RequestForm() {
  const [form,       setForm]       = useState(INIT);
  const [errors,     setErrors]     = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted,  setSubmitted]  = useState(false);
  const [ticketId,   setTicketId]   = useState('');

  function update(field, value) {
    setForm(f => ({ ...f, [field]: value }));
    setErrors(e => ({ ...e, [field]: '' }));
  }

  function validate() {
    const e = {};
    if (!form.submissionType) e.submissionType = 'Please select a submission type.';
    if (!form.name.trim())    e.name           = 'Name is required.';
    if (!form.department)     e.department     = 'Please select a department.';
    if (!form.email.trim())   e.email          = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address.';
    if (!form.contactNumber.trim()) e.contactNumber = 'Contact number is required.';
    if (!form.priority)       e.priority       = 'Please select a priority level.';
    if (!form.issue.trim())   e.issue          = 'Please describe the issue.';
    else if (form.issue.trim().length < 10) e.issue = 'Please provide more detail (min 10 characters).';
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    const id = generateTicketId();

    try {
      await submitRequest({
        ticketId:       id,
        submissionType: form.submissionType,
        name:           form.name.trim(),
        department:     form.department,
        email:          form.email.trim().toLowerCase(),
        contactNumber:  form.contactNumber.trim(),
        priority:       form.priority,
        issue:          form.issue.trim()
      });
      setTicketId(id);
      setSubmitted(true);
    } catch (err) {
      console.error(err);
      // Still show success (optimistic) — Apps Script POST no-cors may not return
      setTicketId(id);
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setForm(INIT);
    setErrors({});
    setSubmitted(false);
    setTicketId('');
  }

  if (submitted) return <SuccessMessage ticketId={ticketId} onNew={handleReset} />;

  return (
    <main className="request-page">
      {/* Page header */}
      <div className="request-page-header">
        <div className="tag">
          <Ticket size={11} />
          Helpdesk · UK Textiles
        </div>
        <h2>Raise a Support Request</h2>
        <p>Fill in the details below and our EDP team will get back to you shortly.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate>

        {/* Step 1 – Submission Type */}
        <div className="step-card" style={{ animationDelay: '0.05s' }}>
          <div className="step-card-header">
            <div className="step-number">1</div>
            <div>
              <h3>What are you submitting?</h3>
              <p>Choose whether you are reporting an issue or providing a resolution.</p>
            </div>
          </div>
          <div className="type-grid">
            {SUBMISSION_TYPES.map(t => (
              <button
                key={t.value}
                type="button"
                className={`type-card${form.submissionType === t.value ? ' selected' : ''}`}
                onClick={() => update('submissionType', t.value)}
              >
                <div className="type-card-icon">
                  {t.value === 'Trouble Ticket'
                    ? <AlertTriangle size={20} color="#F97316" />
                    : <RefreshCw    size={20} color="#009EC3" />
                  }
                </div>
                <h4>{t.label}</h4>
                <p>{t.desc}</p>
              </button>
            ))}
          </div>
          {errors.submissionType && (
            <p style={{ color: 'var(--error)', fontSize: '0.8125rem', marginTop: 10 }}>
              ⚠ {errors.submissionType}
            </p>
          )}
        </div>

        {/* Step 2 – Personal Info */}
        <div className="step-card" style={{ animationDelay: '0.1s' }}>
          <div className="step-card-header">
            <div className="step-number">2</div>
            <div>
              <h3>Your Details</h3>
              <p>So we know who to contact regarding this request.</p>
            </div>
          </div>
          <div className="form-grid-2">
            {/* Name */}
            <div className="form-field">
              <label htmlFor="req-name">
                <User size={12} style={{ display: 'inline', marginRight: 4 }} />
                Full Name *
              </label>
              <input
                id="req-name"
                type="text"
                value={form.name}
                onChange={e => update('name', e.target.value)}
                placeholder="e.g. Surya M"
                className={errors.name ? 'error' : ''}
              />
              {errors.name && <div className="form-error">{errors.name}</div>}
            </div>

            {/* Department */}
            <div className="form-field">
              <label htmlFor="req-dept">
                <Building2 size={12} style={{ display: 'inline', marginRight: 4 }} />
                Department *
              </label>
              <div style={{ position: 'relative' }}>
                <select
                  id="req-dept"
                  value={form.department}
                  onChange={e => update('department', e.target.value)}
                  className={errors.department ? 'error' : ''}
                  style={{ width: '100%', paddingRight: 32, appearance: 'none', WebkitAppearance: 'none',
                    padding: '11px 32px 11px 14px', border: `1.5px solid ${errors.department ? 'var(--error)' : 'var(--border)'}`,
                    borderRadius: 'var(--r)', fontSize: '0.9375rem', color: form.department ? 'var(--ink-1)' : 'var(--muted)',
                    background: 'white', outline: 'none', cursor: 'pointer' }}
                >
                  <option value="">Select department…</option>
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                <ChevronDown size={14} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)', pointerEvents: 'none' }} />
              </div>
              {errors.department && <div className="form-error">{errors.department}</div>}
            </div>

            {/* Email */}
            <div className="form-field">
              <label htmlFor="req-email">
                <Mail size={12} style={{ display: 'inline', marginRight: 4 }} />
                Email Address *
              </label>
              <input
                id="req-email"
                type="email"
                value={form.email}
                onChange={e => update('email', e.target.value)}
                placeholder="your@email.com"
                autoComplete="email"
                className={errors.email ? 'error' : ''}
              />
              {errors.email && <div className="form-error">{errors.email}</div>}
            </div>

            {/* Contact */}
            <div className="form-field">
              <label htmlFor="req-phone">
                <Phone size={12} style={{ display: 'inline', marginRight: 4 }} />
                Contact Number *
              </label>
              <input
                id="req-phone"
                type="tel"
                value={form.contactNumber}
                onChange={e => update('contactNumber', e.target.value)}
                placeholder="e.g. 9876543210"
                autoComplete="tel"
                className={errors.contactNumber ? 'error' : ''}
              />
              {errors.contactNumber && <div className="form-error">{errors.contactNumber}</div>}
            </div>
          </div>
        </div>

        {/* Step 3 – Priority */}
        <div className="step-card" style={{ animationDelay: '0.15s' }}>
          <div className="step-card-header">
            <div className="step-number">3</div>
            <div>
              <h3>Priority Level</h3>
              <p>How urgently does this need to be resolved?</p>
            </div>
          </div>
          <div className="priority-grid">
            {PRIORITIES.map(p => {
              const cfg = PRIORITY_CONFIG[p];
              const sel = form.priority === p;
              return (
                <button
                  key={p}
                  type="button"
                  className={`priority-card${sel ? ' selected' : ''}`}
                  onClick={() => update('priority', p)}
                  style={{
                    borderColor: sel ? cfg.color : 'var(--border)',
                    background:  sel ? cfg.bg    : 'white',
                    boxShadow:   sel ? `0 0 0 3px ${cfg.color}22` : ''
                  }}
                >
                  <div className="priority-dot" style={{ background: cfg.color }} />
                  <span style={{ color: cfg.color }}>{p}</span>
                  <small>{cfg.desc}</small>
                </button>
              );
            })}
          </div>
          {errors.priority && (
            <p style={{ color: 'var(--error)', fontSize: '0.8125rem', marginTop: 10 }}>
              ⚠ {errors.priority}
            </p>
          )}
        </div>

        {/* Step 4 – Issue */}
        <div className="step-card" style={{ animationDelay: '0.2s' }}>
          <div className="step-card-header">
            <div className="step-number">4</div>
            <div>
              <h3>Describe the Issue</h3>
              <p>Be as specific as possible so the EDP team can act quickly.</p>
            </div>
          </div>
          <div className="form-field">
            <label htmlFor="req-issue">
              <MessageSquare size={12} style={{ display: 'inline', marginRight: 4 }} />
              Issue Being Faced *
            </label>
            <textarea
              id="req-issue"
              className={`issue-textarea${errors.issue ? ' error' : ''}`}
              value={form.issue}
              onChange={e => update('issue', e.target.value)}
              placeholder={`e.g. "I don't have any working system. Kindly assign a system for me."`}
              maxLength={1000}
              style={{ borderColor: errors.issue ? 'var(--error)' : undefined }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
              {errors.issue
                ? <div className="form-error">{errors.issue}</div>
                : <span />}
              <span className="char-count">{form.issue.length} / 1000</span>
            </div>
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          className="btn btn-primary btn-full btn-lg"
          disabled={submitting}
          style={{ animationDelay: '0.25s' }}
        >
          {submitting ? (
            <>
              <span style={{
                width: 18, height: 18,
                border: '2px solid rgba(255,255,255,0.35)',
                borderTopColor: 'white',
                borderRadius: '50%',
                animation: 'spin 0.7s linear infinite',
                display: 'inline-block'
              }} />
              Submitting Request…
            </>
          ) : (
            <><Send size={18} /> Submit Request</>
          )}
        </button>

      </form>
    </main>
  );
}
