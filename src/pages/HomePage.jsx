import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ticket, Timer, PhoneCall, MapPin } from 'lucide-react';
import Header from '../components/common/Header';
import AdminLoginModal from '../components/common/AdminLoginModal';
import RequestForm from '../components/employee/RequestForm';
import { useAuth } from '../context/AuthContext';

const COMPANY_PHONE = import.meta.env.VITE_COMPANY_PHONE || '0421 430 0800';
const COMPANY_EMAIL = import.meta.env.VITE_COMPANY_EMAIL || 'uktex@uktex.net';

export default function HomePage() {
  const [showLogin, setShowLogin] = useState(false);
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  // If already admin, show admin nav option
  function handleAdminClick() {
    if (isAdmin) {
      navigate('/admin');
    } else {
      setShowLogin(true);
    }
  }

  return (
    <>
      <Header onAdminClick={handleAdminClick} />

      {/* ── Bento hero ── */}
      <div className="home-bento">
        <div className="home-bento-card hero">
          <h3>EDP Helpdesk — we've got your back 🛠️</h3>
          <p>
            Facing an IT issue? Raise a ticket below and the EDP team will track it from
            open to resolved — with a guaranteed 3-day response window.
          </p>
        </div>

        <div className="home-bento-card">
          <div className="bento-icon" style={{ background: 'var(--primary-xlight)', color: 'var(--primary)' }}>
            <Timer size={18} />
          </div>
          <h3>3-Day SLA</h3>
          <p>Every request is tracked against a 72-hour resolution target with live status updates.</p>
        </div>

        <div className="home-bento-card">
          <div className="bento-icon" style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>
            <PhoneCall size={18} />
          </div>
          <h3>Need it faster?</h3>
          <p>
            Call <a href={`tel:${COMPANY_PHONE}`} style={{ color: 'var(--primary)', fontWeight: 600 }}>{COMPANY_PHONE}</a> or
            mail <a href={`mailto:${COMPANY_EMAIL}`} style={{ color: 'var(--primary)', fontWeight: 600 }}>{COMPANY_EMAIL}</a> for urgent issues.
          </p>
        </div>

        <div className="home-bento-card">
          <div className="bento-icon" style={{ background: '#F0FDF4', color: '#16A34A' }}>
            <MapPin size={18} />
          </div>
          <h3>Visit Us</h3>
          <p>
            199-E (New), Sivakami Nagar Main Road, A.B. Nagar, Gandhi Nagar Post, Tirupur – 641603 ·{' '}
            <a href="https://uktextiles.in/" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 600 }}>
              uktextiles.in
            </a>
          </p>
        </div>
      </div>

      <RequestForm />

      {showLogin && <AdminLoginModal onClose={() => setShowLogin(false)} />}
    </>
  );
}
