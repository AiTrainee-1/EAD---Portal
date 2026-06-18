import { Phone, Mail, Globe, LogOut, LayoutDashboard, Bell, AlertCircle, CheckCircle2, ShoppingBag } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NavLink, useNavigate } from 'react-router-dom';

const COMPANY = {
  name:    import.meta.env.VITE_COMPANY_NAME    || 'UK Textiles',
  phone:   import.meta.env.VITE_COMPANY_PHONE   || '0421 430 0800',
  email:   import.meta.env.VITE_COMPANY_EMAIL   || 'uktex@uktex.net',
  website: import.meta.env.VITE_COMPANY_WEBSITE || 'https://uktextiles.in/',
};

const ADMIN_NAV = [
  { to: '/admin',               label: 'Dashboard',     icon: LayoutDashboard, end: true  },
  { to: '/admin/reminders',     label: 'Reminders',     icon: Bell,            end: false },
  { to: '/admin/notifications', label: 'Notifications', icon: AlertCircle,     end: false },
  { to: '/admin/purchases',     label: 'Purchases',     icon: ShoppingBag,     end: false },
  { to: '/admin/solved',        label: 'Solved Data',   icon: CheckCircle2,    end: false },
];

export default function Header({ onAdminClick, hideAdminButton = false }) {
  const { isAdmin, adminUser, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="site-header">
      <div className="header-inner">

        {/* Logo + Brand */}
        <div className="header-logo" style={{ cursor: 'pointer' }} onClick={() => isAdmin ? navigate('/admin') : navigate('/')}>
          <div className="header-logo-img">
            <img
              src="/logo.png"
              alt="UK Textiles"
              onError={e => {
                e.target.style.display = 'none';
                e.target.parentElement.innerHTML = `
                  <svg viewBox="0 0 48 32" fill="none" xmlns="http://www.w3.org/2000/svg" style="width:40px">
                    <ellipse cx="24" cy="16" rx="22" ry="14" fill="#009EC3"/>
                    <text x="24" y="21" font-family="Outfit,sans-serif" font-weight="800" font-size="11" fill="white" text-anchor="middle">UKT</text>
                  </svg>`;
              }}
            />
          </div>
          <div className="header-logo-text">
            <h1>
              <span style={{ color: '#009EC3' }}>UK</span>
              {' '}
              <span style={{ color: '#C5A028' }}>Textiles</span>
            </h1>
            <p>EDP Helpdesk System</p>
          </div>
        </div>

        {/* Divider */}
        <div className="header-divider" />

        {/* Contact Info */}
        <div className="header-contact">
          <a href={`tel:${COMPANY.phone}`} className="header-contact-item">
            <Phone size={13} />
            <span>{COMPANY.phone}</span>
          </a>
          <a href={`mailto:${COMPANY.email}`} className="header-contact-item">
            <Mail size={13} />
            <span>{COMPANY.email}</span>
          </a>
          <a href={COMPANY.website} target="_blank" rel="noreferrer" className="header-contact-item">
            <Globe size={13} />
            <span>uktextiles.in</span>
          </a>
        </div>

        {/* Actions */}
        <div className="header-actions">
          {isAdmin ? (
            <>
              <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)' }}>
                {adminUser}
              </span>
              <button className="btn-logout" onClick={logout} title="Logout">
                <LogOut size={14} />
                Logout
              </button>
            </>
          ) : !hideAdminButton ? (
            <button
              className="btn-admin-trigger"
              onClick={onAdminClick}
              title="Admin Login"
              aria-label="Admin Login"
            >
              !
            </button>
          ) : null}
        </div>

      </div>

      {/* Admin Navigation Bar */}
      {isAdmin && (
        <nav className="admin-nav" aria-label="Admin navigation">
          {ADMIN_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}
            >
              <Icon size={15} />
              {label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}
