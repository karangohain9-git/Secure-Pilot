# SECURE PILOT

> **Navigate Cyber Threats. Secure Your Business.**
> 
> *Core Philosophy: "Don't just detect security problems. Help businesses understand, prioritize and fix them."*

---

## 1. Executive Summary

**Secure Pilot** is an AI-assisted cybersecurity management platform specifically designed for small business owners, online store operators, startups, and SMBs. 

Small businesses face an asymmetric threat landscape: automated threat bots continuously scan the internet for low-hanging vulnerabilities (unencrypted HTTP, expired TLS certificates, missing security headers, and domain email spoofing misconfigurations), yet SMBs rarely have the financial resources or expertise to hire dedicated cybersecurity engineers.

Secure Pilot bridges this gap by providing:
1. **Safe, Non-Invasive Passive Security Scans**: Validates public website hygiene without invasive exploitation.
2. **Strict SSRF Defense Architecture**: Prevents server-side request forgery by blocking private IP ranges, link-local metadata endpoints, and untrusted ports.
3. **NIST CSF 2.0 Alignment**: Maps technical vulnerabilities and operational controls across the 6 core functions: *Govern, Identify, Protect, Detect, Respond, Recover*.
4. **Context-Aware AI Cybersecurity Advisor**: Translates technical CVEs and headers into plain English with practical business impact descriptions and step-by-step remediation snippets.
5. **Cyber Emergency Assistant**: Interactive emergency playbooks for active cyber crises (business email compromise, ransomware, website defacement, wire fraud).
6. **Publication-Grade PDF Reports**: Generates actual, styled PDF executive posture reports for banks, insurers, and stakeholders.

---

## 2. Technology Stack

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS (Dark Navy & Deep Blue theme `#0B1120`, `#0F172A`, Electric Blue `#2563EB`, Cyan `#00E5FF`)
- **Icons**: Lucide Icons
- **Visualizations & Charts**: Recharts (responsive area and trend charts)
- **Routing**: React Router v6

### Backend
- **Framework**: Python 3.13 + FastAPI
- **Data Validation & Settings**: Pydantic v2 + Pydantic-Settings
- **ORM & Database**: SQLAlchemy 2.0 (SQLite for instant zero-friction local development; PostgreSQL-ready for production)
- **Authentication**: JWT (JSON Web Tokens) with cryptographically secure `bcrypt` password hashing
- **Networking & DNS**: `httpx`, Python `ssl`/`socket`, `dnspython`
- **PDF Generation**: ReportLab (vector-styled professional PDF document generator)
- **Testing**: `pytest`, `pytest-asyncio`

### AI Integration
- **Engine**: Google Gemini API (`gemini-1.5-flash` or configurable model)
- **Execution**: Server-side API calls exclusively (API keys are never exposed to client browsers)
- **Fallback Resilience**: Built-in curated cybersecurity domain expert offline system if API keys are unconfigured.

---

## 3. Project Directory Structure

```text
secure-pilot/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth.py              # User authentication & registration
│   │   │   ├── businesses.py        # Business profile & onboarding
│   │   │   ├── scanner.py           # Passive security scanner & reverification
│   │   │   ├── assessment.py        # NIST CSF 2.0 questionnaire & scoring
│   │   │   ├── assistant.py         # AI Cybersecurity Advisor
│   │   │   ├── malware.py           # Threat reputation feed integration
│   │   │   ├── incidents.py         # Cyber emergency playbooks & drills
│   │   │   ├── monitoring.py        # Continuous monitoring & change detection
│   │   │   ├── reports.py           # PDF report streaming endpoint
│   │   │   ├── nist.py              # NIST CSF 2.0 maturity scoring
│   │   │   ├── dashboard.py         # Unified dashboard aggregator
│   │   │   └── deps.py              # Data isolation & auth dependencies
│   │   ├── core/
│   │   │   ├── config.py            # Environment configuration & SSRF thresholds
│   │   │   ├── database.py          # SQLAlchemy engine & session maker
│   │   │   └── security.py          # Bcrypt hashing & JWT signing
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   └── entities.py          # User, Business, Scan, Finding, Assessment, etc.
│   │   ├── schemas/
│   │   │   └── schemas.py           # Pydantic request/response models
│   │   ├── services/
│   │   │   ├── ssrf_validator.py    # Strict SSRF & IP resolution validator
│   │   │   ├── web_scanner.py       # Safe HTTPS, TLS, Headers, DNS, SPF/DMARC scanner
│   │   │   ├── ai_service.py        # Gemini API client & domain fallback
│   │   │   ├── malware_service.py   # Safe Browsing & VirusTotal connector
│   │   │   ├── nist_assessment_data.py # NIST CSF 2.0 questions & metadata
│   │   │   └── pdf_generator.py     # ReportLab PDF styling & generation
│   │   ├── main.py                  # FastAPI application & lifespan
│   │   └── seed.py                  # Database seeder for instant demo testing
│   ├── tests/
│   │   ├── test_ssrf.py             # SSRF & IP blocking test suite
│   │   ├── test_auth_isolation.py   # Auth & business data isolation tests
│   │   ├── test_scanner.py          # Scanner posture scoring tests
│   │   ├── test_assessment.py       # NIST questions & mapping tests
│   │   └── test_pdf.py              # PDF generator verification test
│   ├── requirements.txt             # Python backend dependencies
│   └── .env.example                 # Environment template
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.tsx           # Public top navigation
│   │   │   ├── Footer.tsx           # Public footer
│   │   │   ├── Sidebar.tsx          # Authenticated application sidebar
│   │   │   ├── DashboardLayout.tsx  # Application header & layout shell
│   │   │   ├── ScoreGauge.tsx       # SVG circular security posture gauge
│   │   │   ├── Badges.tsx           # Severity, Status, and NIST function badges
│   │   │   └── CommonComponents.tsx # MetricCard, Modal, LoadingSpinner, EmptyState
│   │   ├── context/
│   │   │   ├── AuthContext.tsx      # Auth session, user, and business state
│   │   │   └── ToastContext.tsx     # Toast notification system
│   │   ├── pages/
│   │   │   ├── LandingPage.tsx      # Public landing page
│   │   │   ├── LoginPage.tsx        # User sign in with demo quick-fill
│   │   │   ├── RegisterPage.tsx     # User registration & onboarding trigger
│   │   │   ├── FeaturesPage.tsx     # Platform capabilities deep dive
│   │   │   ├── InfoPages.tsx        # About, Privacy Policy, Terms of Service
│   │   │   ├── DashboardPage.tsx    # Consolidated security dashboard
│   │   │   ├── OnboardingPage.tsx   # Business onboarding wizard
│   │   │   ├── BusinessProfilePage.tsx # Business profile management
│   │   │   ├── WebsitesAndSettings.tsx # Managed websites & API settings
│   │   │   ├── ScannerPage.tsx      # Real-time website security scanner
│   │   │   ├── ScanResultsPage.tsx  # Detailed scan results & re-verification
│   │   │   ├── AssessmentPage.tsx   # NIST CSF 2.0 questionnaire wizard
│   │   │   ├── AssessmentResultsPage.tsx # Policy gap analysis & strengths
│   │   │   ├── AssistantPage.tsx    # Context-aware AI cybersecurity chat
│   │   │   ├── MalwarePage.tsx      # Threat feed reputation lookup
│   │   │   ├── NistFrameworkPage.tsx # NIST CSF 2.0 6 functions dashboard
│   │   │   ├── MonitoringPage.tsx   # Continuous monitoring & alert log
│   │   │   ├── IncidentsPage.tsx    # Cyber emergency playbooks
│   │   │   └── ReportsPage.tsx      # Downloadable PDF reports
│   │   ├── services/
│   │   │   └── api.ts               # REST API client
│   │   ├── types/
│   │   │   └── index.ts             # TypeScript definitions
│   │   ├── App.tsx                  # App routes & ProtectedRoute guards
│   │   ├── main.tsx                 # DOM entry point
│   │   └── index.css                # Tailwind base styles
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── tailwind.config.js
│
├── run_backend.py                   # Single-command Python launcher
├── start_backend.bat                # Windows batch launcher for backend
├── start_frontend.bat               # Windows batch launcher for frontend
└── README.md                        # Documentation
```

---

## 4. Quickstart Guide (Local Development)

### Prerequisites
- **Python 3.10+** (tested on Python 3.13)
- **Node.js 18+** and **npm**

### Step 1: Clone or Open Project
Ensure you are in the `secure-pilot` root directory:
```bash
cd secure-pilot
```

### Step 2: Set Up Backend
```bash
cd backend

# Create virtual environment (if not already created)
python -m venv venv

# Activate virtual environment
# Windows (PowerShell/CMD):
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Seed initial demo account and baseline data
python -m app.seed
```

### Step 3: Run Backend Server
```bash
# From the backend directory with venv activated:
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
*Backend API will run at:* `http://localhost:8000`  
*Interactive Swagger Documentation:* `http://localhost:8000/docs`

### Step 4: Set Up and Run Frontend
Open a separate terminal window:
```bash
cd secure-pilot/frontend

# Install node dependencies
npm install

# Start Vite development server
npm run dev
```
*Frontend application will open at:* `http://localhost:5173`

---

## 5. Pre-Seeded Demo Credentials

For instant testing and evaluation without manual signup:
- **Email:** `demo@securepilot.com`
- **Password:** `Password123!`
- *Or click "Fill Pre-configured Demo Credentials" directly on the login page!*

---

## 6. Running Automated Tests

### Backend Tests (pytest)
Runs 11 automated unit and integration tests verifying SSRF validation, private IP blocks, cloud metadata rejection, JWT authentication, business data isolation, assessment questions, and PDF generation:
```bash
cd secure-pilot/backend
venv\Scripts\python -m pytest tests -v
```

### Frontend Build Test (TypeScript + Vite)
Verifies clean compilation and bundling with zero TypeScript errors:
```bash
cd secure-pilot/frontend
npm run build
```

---

## 7. Critical Scanner Security & SSRF Defense

Secure Pilot treats the website scanner as a sensitive service protected against Server-Side Request Forgery (SSRF):

1. **Protocol Restrictions**: Exclusively allows `http://` and `https://` schemes. Protocols like `file://`, `gopher://`, `ftp://`, or `ssh://` are rejected.
2. **IP Range Blacklisting**: Blocks all private (RFC 1918), loopback (`127.0.0.0/8`), link-local (`169.254.0.0/16`), carrier-grade NAT (`100.64.0.0/10`), and multicast IP addresses.
3. **Cloud Metadata Protection**: Explicitly blocks `169.254.169.254`, `metadata.google.internal`, and cloud instance metadata endpoints.
4. **DNS Re-Resolution**: Resolves hostnames to all underlying IP addresses via `socket.getaddrinfo` and verifies that **none** resolve to internal networks.
5. **Redirect Revalidation**: Every HTTP redirect is revalidated against the full SSRF policy before the client follows the hop.
6. **Port Whitelisting**: Connections are restricted strictly to standard web ports `80` and `443`.
7. **Safe & Non-Invasive Scope**: Never executes arbitrary payloads, brute force attacks, or invasive vulnerability exploits.

---

## 8. Deployment Guidelines

### Frontend (e.g. Vercel / Netlify / Cloudflare Pages)
- Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variables:
  - `VITE_API_BASE_URL`: `https://your-backend-domain.com/api/v1`

### Backend (e.g. Render / Railway / AWS ECS)
- Root Directory: `backend`
- Build Command: `pip install -r requirements.txt`
- Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Environment Variables:
  - `DATABASE_URL`: `postgresql://user:password@host:5432/securepilot`
  - `SECRET_KEY`: High-entropy 32+ character random string
  - `GEMINI_API_KEY`: Google Gemini API key (optional)
  - `SAFE_BROWSING_API_KEY`: Google Safe Browsing API key (optional)
  - `VIRUSTOTAL_API_KEY`: VirusTotal API key (optional)

---

## 9. License & Disclaimers

Secure Pilot is built to assist small businesses with cybersecurity posture management and risk prioritization. 

**Important Disclaimer:** Secure Pilot does NOT replace endpoint antivirus software, web application firewalls, intrusion detection systems, or certified human penetration testing. It serves as a management cockpit and posture assessment tool.
