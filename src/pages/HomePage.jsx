import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/common/Header';
import AdminLoginModal from '../components/common/AdminLoginModal';
import RequestForm from '../components/employee/RequestForm';
import { useAuth } from '../context/AuthContext';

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

      {/* Hero stripe */}
      <div style={{
        background: 'linear-gradient(135deg, var(--primary-xlight) 0%, #F0F9FF 50%, var(--gold-light) 100%)',
        borderBottom: '1px solid var(--border)',
        padding: '12px 24px',
        textAlign: 'center'
      }}>
        <p style={{ fontSize: '0.8125rem', color: 'var(--ink-3)' }}>
          📍 199-E (New), Sivakami Nagar Main Road, A.B. Nagar, Gandhi Nagar Post, Tirupur – 641603
          &nbsp;·&nbsp;
          <a href="https://uktextiles.in/" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            uktextiles.in
          </a>
        </p>
      </div>

      <RequestForm />

      {showLogin && <AdminLoginModal onClose={() => setShowLogin(false)} />}
    </>
  );
}
