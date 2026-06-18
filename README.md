# EDP HelpDesk Management System
### UK Textiles – Internal IT Support Portal

Built with **ReactJS + Vite** · **Google Sheets** database · **JWT Authentication**

---

## 📋 Table of Contents
1. [Project Overview](#overview)
2. [Tech Stack](#tech-stack)
3. [Quick Start](#quick-start)
4. [Environment Variables](#env)
5. [Google Apps Script Setup](#apps-script)
6. [Admin Access](#admin)
7. [Build & Deploy](#deploy)
8. [File Structure](#structure)

---

## Overview

The EDP HelpDesk system has two sides:

| Side | Path | Description |
|------|------|-------------|
| **Employee/Staff** | `/` | Default landing page – submit helpdesk requests |
| **Admin/EDP** | `/admin` | Protected dashboard – manage, filter, resolve tickets |

---

## Tech Stack

- **Frontend:** ReactJS 18 + Vite 6
- **Routing:** React Router DOM v6
- **Auth:** JWT (SubtleCrypto – no extra deps)
- **Database:** Google Sheets (via Apps Script Web App)
- **Icons:** Lucide React
- **Fonts:** Outfit + Inter (Google Fonts)

---

## Quick Start

### 1. Install dependencies
```bash
cd edp-helpdesk
npm install
```

### 2. Create `.env` file
```bash
cp .env.example .env
```
Fill in your values (see [Environment Variables](#env)).

### 3. Set up Google Apps Script (see [below](#apps-script))

### 4. Place the logo
Copy your UK Textiles logo to:
```
public/logo.png
```

### 5. Run development server
```bash
npm run dev
```
Opens at `http://localhost:5173`

---

## Environment Variables

Edit `.env` with these values:

```env
# Admin login credentials
VITE_ADMIN_USERNAME=admin
VITE_ADMIN_PASSWORD=your_secure_password

# JWT signing secret (use a long random string)
VITE_JWT_SECRET=your_random_secret_key_here_min_32_chars

# Google Apps Script Web App URL (see setup below)
VITE_SHEETS_WEB_APP_URL=https://script.google.com/macros/s/YOUR_ID/exec
```

> ⚠️ **Security Note:** Variables prefixed with `VITE_` are bundled into the client build.
> This is acceptable for an internal company tool. For production, consider adding a
> simple serverless function to handle authentication.

---

## Google Apps Script Setup

This connects React to Google Sheets. Follow these steps:

### Step 1 – Create the Spreadsheet
1. Go to [sheets.google.com](https://sheets.google.com)
2. Create a new spreadsheet
3. Name it: **`EDP HelpDesk - Data`**
4. Rename Sheet1 → `Sheet1` (Active)
5. Add a second sheet named `Sheet2` (Completed)

### Step 2 – Open Apps Script
1. In the spreadsheet, click **Extensions** → **Apps Script**
2. Delete any existing code
3. Copy the entire contents of `Code.gs` from this project
4. Paste it into the Apps Script editor
5. Click **Save** (Ctrl+S)

### Step 3 – Deploy as Web App
1. Click **Deploy** → **New Deployment**
2. Click the gear icon next to "Type" → select **Web App**
3. Set:
   - **Description:** `EDP HelpDesk API v1`
   - **Execute as:** `Me` (your Google account)
   - **Who has access:** `Anyone`
4. Click **Deploy**
5. **Authorize** the required permissions when prompted
6. Copy the **Web App URL** (looks like `https://script.google.com/macros/s/ABC.../exec`)

### Step 4 – Add URL to .env
```env
VITE_SHEETS_WEB_APP_URL=https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec
```

### Redeploying after changes
When you modify `Code.gs`:
1. Click **Deploy** → **Manage Deployments**
2. Select your deployment → Click the pencil (Edit) icon
3. Change "Version" to **New Version**
4. Click **Deploy**

---

## Admin Access

### How to login
1. On the employee page, click the **`!`** button in the top-right corner
2. Enter your admin credentials from `.env`
3. You'll be redirected to the Admin Dashboard

### Session persistence
- Admin sessions use **JWT tokens stored in localStorage**
- Sessions remain active for **30 days** after login
- Refresh or reopen the browser – you stay logged in
- Click **Logout** to end the session

### Admin Dashboard features
| Feature | Description |
|---------|-------------|
| Stats Cards | Total / Pending / High / Critical / SLA breached |
| Search | Search by name, ticket ID, email, department, issue |
| Filters | Filter by Department and Priority |
| Sort | By newest, oldest, priority, or SLA urgency |
| SLA Ring | Visual countdown ring per ticket (green → red → overdue) |
| Mark as Solved | Moves ticket from Sheet1 to Sheet2 with resolution notes |
| Auto-Refresh | Data syncs every 90 seconds automatically |

---

## SLA / Time Limit

Each request has a **3-day (72-hour) resolution window**:

| Ring Color | Meaning |
|------------|---------|
| 🟢 Green | > 75% time remaining |
| 🟡 Amber | 50–75% elapsed |
| 🟠 Orange | 75–100% elapsed |
| 🔴 Red pulsing | SLA breached (overdue) |

Overdue cards show a red banner: `⚠ SLA breached — Xd overdue`

---

## Build & Deploy

### Production build
```bash
npm run build
```
Output in `dist/` folder.

### Deploy options
| Platform | Command / Notes |
|----------|----------------|
| **Netlify** | Drag `dist/` to netlify.com, add env vars in site settings |
| **Vercel** | `vercel --prod`, add env vars in dashboard |
| **Static hosting** | Upload `dist/` to any web server |

> For React Router to work on static hosts, configure redirects:
> - **Netlify:** `public/_redirects` → `/* /index.html 200`
> - **Vercel:** `vercel.json` → `{"rewrites":[{"source":"/(.*)", "destination":"/index.html"}]}`

---

## File Structure

```
edp-helpdesk/
├── public/
│   └── logo.png              ← Place UK Textiles logo here
├── src/
│   ├── components/
│   │   ├── common/
│   │   │   ├── LoadingScreen.jsx   ← UK Textiles branded loading
│   │   │   ├── Header.jsx          ← Site header
│   │   │   └── AdminLoginModal.jsx ← Login popup
│   │   ├── employee/
│   │   │   ├── RequestForm.jsx     ← Ticket submission wizard
│   │   │   └── SuccessMessage.jsx  ← Post-submit confirmation
│   │   └── admin/
│   │       ├── StatsCards.jsx      ← Dashboard metrics
│   │       ├── RequestCard.jsx     ← Ticket card + SLA ring
│   │       └── FilterBar.jsx       ← Search + filter controls
│   ├── context/
│   │   └── AuthContext.jsx         ← Auth state + JWT login/logout
│   ├── pages/
│   │   ├── HomePage.jsx            ← Employee landing page
│   │   └── AdminPage.jsx           ← Admin dashboard
│   ├── services/
│   │   └── sheetsService.js        ← Google Sheets API calls
│   ├── utils/
│   │   ├── helpers.js              ← Ticket ID, SLA, dates, config
│   │   └── jwtUtils.js             ← JWT sign/verify (SubtleCrypto)
│   ├── App.jsx                     ← Router + auth wrapper
│   ├── main.jsx                    ← React entry point
│   └── index.css                   ← Global styles + design tokens
├── Code.gs                         ← Google Apps Script backend
├── .env.example                    ← Environment variable template
├── .env                            ← Your local config (not in git)
├── index.html                      ← HTML entry
├── package.json
├── vite.config.js
└── README.md
```

---

## Support

For EDP team queries: **uktex@uktex.net**  
Phone: **0421 430 0800**  
Address: 199-E (New), Sivakami Nagar Main Road, A.B. Nagar, Gandhi Nagar Post, Tirupur – 641603
