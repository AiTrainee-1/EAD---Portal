import { CheckCircle2, PlusCircle, Copy, Check } from 'lucide-react';
import { useState } from 'react';

export default function SuccessMessage({ ticketId, onNew }) {
  const [copied, setCopied] = useState(false);

  function copyId() {
    navigator.clipboard.writeText(ticketId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="success-wrap">
      <div className="success-icon">
        <CheckCircle2 size={40} color="#10B981" />
      </div>

      <h2>Request Submitted!</h2>

      <p>
        Your request has been submitted successfully and will be reviewed by the EDP team shortly.
        Please keep your Ticket ID for reference.
      </p>

      <div className="ticket-id-badge">
        🎫 {ticketId}
        <button
          onClick={copyId}
          title="Copy Ticket ID"
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary)', display: 'flex', padding: 2 }}
        >
          {copied ? <Check size={14} color="var(--success)" /> : <Copy size={14} />}
        </button>
      </div>

      <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginBottom: 24 }}>
        You can quote this ID when following up with the EDP department.
      </p>

      <button className="btn btn-outline" onClick={onNew}>
        <PlusCircle size={16} />
        Raise Another Request
      </button>
    </div>
  );
}
