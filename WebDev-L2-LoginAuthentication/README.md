# AUTHENTIQ — Premium Full-Stack Authentication Platform
> **"Your identity. Your space. Your control."**  
> *Oasis Infobyte Web Development Internship — Level 2 Task 4 (Login Authentication)*

AUTHENTIQ is a production-quality, security-hardened authentication web platform built with **Node.js, Express, SQLite, and vanilla ES6+**. Inspired by modern financial software, Apple-level interface precision, and high-end editorial design, AUTHENTIQ demonstrates cryptographic rigor, server-side session persistence, robust validation, and responsive aesthetics.

---

## 📸 Screenshots & Experience Preview

The application incorporates a custom light/dark design system built with warm ivory surfaces (`#F5F4EF`), deep forest green primary accents (`#315C48`), champagne-gold accents (`#C5A46D`), and typography featuring *Instrument Serif*, *Manrope*, and *Inter*.

- **Landing Page (`/index.html`)**: Asymmetric editorial layout, product preview canvas, feature grid, and live navigation.
- **Registration (`/register.html`)**: Split-screen composition with branding showcase, real-time password strength meter, duplicate detection, and automated session establishment.
- **Login (`/login.html`)**: Brute-force rate limiting, password visibility toggles, session regeneration (preventing session fixation), and timing-safe error responses.
- **Password Recovery (`/forgot-password.html` & `/reset-password.html`)**: Cryptographically random, single-use, time-expiring recovery tokens with development-mode logging and full session revocation.
- **Executive Workspace (`/dashboard.html`)**: Personalized welcome greeting, verified identity metrics, active session indicators, and security telemetry.
- **Profile & Credentials Management (`/profile.html`)**: Name updates, password change with current-password verification, and account deletion with password verification.

---

## 🏛️ System Architecture

```
WebDev-L2-LoginAuthentication/
├── frontend/
│   ├── index.html              # Cinematic editorial landing page
│   ├── login.html              # Split-screen login interface
│   ├── register.html           # Split-screen registration interface
│   ├── forgot-password.html    # Password recovery request page
│   ├── reset-password.html     # Secure token password reset form
│   ├── dashboard.html          # Executive workspace dashboard
│   ├── profile.html            # Profile & credentials management
│   ├── css/
│   │   ├── style.css           # Global design system & theme tokens
│   │   ├── auth.css            # Split-screen & authentication form styles
│   │   └── dashboard.css       # Workspace & profile layout styles
│   └── js/
│       ├── app.js              # Theme switcher, toast engine, API client
│       ├── auth.js             # Real-time validation & auth workflows
│       ├── dashboard.js        # Workspace data loader & logout handling
│       └── profile.js          # Profile updates & password modification
│
├── backend/
│   ├── server.js               # Express application & Helmet security
│   ├── database.js             # SQLite schema, WAL mode, pragmas
│   ├── middleware/
│   │   ├── authMiddleware.js   # Authorization checks & rate limiting
│   │   └── sessionMiddleware.js# SQLite server-side session engine
│   ├── routes/
│   │   ├── authRoutes.js       # Register, login, logout, reset endpoints
│   │   └── userRoutes.js       # Profile, password change, account deletion
│   └── services/
│       ├── authService.js      # PBKDF2 cryptographic hashing & tokens
│       └── emailService.js     # SMTP dispatcher & dev workflow logger
│
├── database/                   # SQLite database directory (authentiq.db)
├── tests/
│   └── authentiq.test.js       # 31 automated integration & security tests
├── .env.example                # Environment variables template
├── .gitignore                  # Git ignore rules
├── package.json                # Project dependencies & scripts
└── README.md                   # Complete documentation
```

---

## 🔐 Security Engineering Highlights

1. **Cryptographic Password Hashing**: Utilizes **PBKDF2-HMAC-SHA512** with 100,000 iterations, unique 16-byte random cryptographic salts, and constant-time string comparisons (`crypto.timingSafeEqual`) to prevent timing enumeration attacks.
2. **Server-Side SQLite Sessions**: Fully authenticated session store persisted in SQLite with expiry pruning, signed HTTP-only cookies (`SameSite=Lax`), and automatic session regeneration upon login to eliminate **Session Fixation** vulnerabilities.
3. **Protection Against User Enumeration**: Login and password reset endpoints return unified, generic status messages to prevent attackers from discovering registered emails.
4. **Rate Limiting**: Sliding IP-based rate limiting on sensitive routes (Login: 10 attempts/15min, Password Reset: 5 attempts/15min, Registration: 15 attempts/hour).
5. **HTTP Security Headers**: Integrated with **Helmet** to configure Content Security Policy (CSP), prevent clickjacking (`X-Frame-Options`), disable MIME-type sniffing (`X-Content-Type-Options`), and block referrer leaks.
6. **SQL Injection Defense**: 100% of database interactions execute via strictly parameterized queries with `better-sqlite3` and `node:sqlite`.
7. **Single-Use Expiring Reset Tokens**: Cryptographically secure 256-bit entropy tokens. The database stores only the SHA-256 hash of the token. Tokens expire in 60 minutes and cannot be reused.

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js version 18 or newer (tested on Node v25.8.1 with native SQLite support)
- npm version 9 or newer

### Installation

1. Navigate to the project root:
   ```powershell
   cd WebDev-L2-LoginAuthentication
   ```

2. Configure environment variables:
   ```powershell
   Copy-Item .env.example .env
   ```

3. Launch the application:
   ```powershell
   npm start
   ```

4. Open your browser and navigate to:
   ```
   http://localhost:5000
   ```

---

## 🧪 Automated Testing Suite

AUTHENTIQ includes a comprehensive test suite covering all 31 critical scenarios across registration, login, session persistence, password change, recovery tokens, database hash verification, cookie flags, and responsive layout constraints.

Run the test suite with:
```powershell
npm test
```

### Test Coverage (31/31 Scenarios Passing)
- **Registration**: Valid registration (1), duplicate email prevention (2), email format validation (3), empty payload validation (4), password complexity enforcement (5), password confirmation matching (6).
- **Authentication**: Valid login (7), invalid password rejection (8), non-existent user handling (9), empty credentials rejection (10), rate limiting headers (11).
- **Authorization & Sessions**: Protected route denial (12-13), authenticated profile access (14), session persistence across requests (15), session destruction on logout (16), post-logout access denial (17).
- **Profile Management**: Profile name update in DB (18), incorrect current password rejection (19), successful password change and session purge (20).
- **Password Recovery**: Reset token generation (21), invalid token rejection (22), expired token rejection (23), successful password recovery (24), token reuse prevention (25).
- **Security Engineering**: Verification of non-plaintext DB password hashes (26), HttpOnly and SameSite cookie verification (27), verification that password hashes are never leaked in API responses (28).
- **Frontend & Responsiveness**: View file validation (29), responsive media query validation (30), static asset serving verification (31).

---

## 🛠️ API Reference

| Method | Endpoint | Description | Auth Required |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Register new user account | No |
| `POST` | `/api/auth/login` | Authenticate and create session | No |
| `GET` | `/api/auth/me` | Check active session status | Yes |
| `POST` | `/api/auth/logout` | Destroy session and clear cookie | Yes |
| `POST` | `/api/auth/forgot-password`| Request password recovery link | No |
| `POST` | `/api/auth/reset-password` | Set new password with token | No |
| `GET` | `/api/user/profile` | Retrieve profile and security metrics | Yes |
| `PUT` | `/api/user/profile` | Update profile information | Yes |
| `POST` | `/api/user/change-password`| Change account password | Yes |
| `DELETE`| `/api/user/account` | Permanently delete account | Yes |
| `GET` | `/api/health` | Health check and uptime status | No |

---

## 📜 License
Developed for **Oasis Infobyte Web Development Internship (Level 2 Task 4)**. Licensed under the MIT License.
