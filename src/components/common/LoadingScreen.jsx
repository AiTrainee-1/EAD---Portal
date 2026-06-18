// ════════════════════════════════════════
// LoadingScreen – UK Textiles Branded
// ════════════════════════════════════════

export default function LoadingScreen() {
  return (
    <div className="loading-screen">
      {/* Spinning ring with logo */}
      <div className="loading-logo-ring">
        <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Outer arc ring */}
          <circle cx="60" cy="60" r="54" stroke="rgba(255,255,255,0.08)" strokeWidth="4" />
          <circle
            cx="60" cy="60" r="54"
            stroke="url(#loadGrad)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="200 140"
          />
          <defs>
            <linearGradient id="loadGrad" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
              <stop stopColor="#C5A028" />
              <stop offset="1" stopColor="#009EC3" />
            </linearGradient>
          </defs>
        </svg>

        {/* Logo image inside the ring */}
        <div className="loading-logo-img">
          <img src="/logo.png" alt="UK Textiles" onError={e => {
            e.target.style.display = 'none';
            e.target.parentElement.innerHTML = `
              <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="width:36px;height:36px">
                <ellipse cx="24" cy="24" rx="22" ry="16" fill="#009EC3"/>
                <text x="24" y="29" fontFamily="Outfit,sans-serif" fontWeight="800" fontSize="14" fill="white" textAnchor="middle">UKT</text>
              </svg>`;
          }} />
        </div>
      </div>

      {/* Brand text */}
      <div className="loading-brand">
        <h1>UK <span>Textiles</span></h1>
        <p>EDP HelpDesk Management System</p>
      </div>

      {/* Progress bar */}
      <div className="loading-bar-wrap">
        <div className="loading-bar" />
      </div>
    </div>
  );
}
