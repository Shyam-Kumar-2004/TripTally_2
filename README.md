# TripTally — Travel & Daily Allowance (TADA) Management System

TripTally replaces manual TADA claim submission, couriered bills, spreadsheet entry, multi-level verification, consolidated PDF/Excel pack preparation, invoicing, and payment follow-up with a secure, auditable, responsive web application (installable as a PWA on phones, tablets, and desktops).

## Key Highlights

- **Cosmic Dark Enterprise UI/UX**: Inspired by modern dark glassmorphic command centers with the custom **TripTally** logo (`/public/logo.jpg`), glowing violet/cyan accents, interactive trend charts, and mobile-first responsive layouts.
- **Strict 9-Step End-to-End TADA Pipeline**:
  1. Employee claim submission & camera/file bill upload (`PDF`, `JPG`, `PNG`)
  2. 100% Local OCR (`pdf-parse` + `Tesseract.js`) with `"Read from bill – please verify"` confirmation (both raw OCR & confirmed values retained)
  3. **Level 1 — Verifier** inspection with inline bill preview, reason codes & mandatory remarks
  4. **Level 2 — Client Authoriser** approval with evidence upload + persistent **All Saved Claims** archive
  5. **HR TADA Coordinator (Post-Authorisation)** checks, exception queues, and batch consolidation
  6. **Consolidated PDF Pack** (`pdf-lib` cover + summaries + approval trail + merged bills) & **Formula Excel Workbook** (`exceljs` with 21 columns + `SUM` formulas)
  7. **Finance Team** invoice raising & invoice PDF upload
  8. **HR Invoice Management** client sharing tracking (date, recipient, method)
  9. **Payment Tracking & Closure** with partial/full balance reconciliation
- **All 9 Automatic Smart Flags**: `DUPLICATE_FILE`, `AMOUNT_MISMATCH`, `DATE_EXCEPTION`, `VEHICLE_MISMATCH`, `POLICY_LIMIT`, `LOW_OCR_CONFIDENCE`, `DISTANCE_MISMATCH`, `MISSING_DOCUMENT`, `ODOMETER_INVALID`.
- **Enterprise Security Controls**:
  - `bcryptjs` (12 salt rounds), HMAC-SHA256 signed HTTP-only cookies
  - Forced first-login password reset (`mustResetPassword`)
  - Automatic 15-minute lockout after 5 consecutive failed logins
  - Magic-byte file content verification (max 10 MB, stored outside `public/` with UUID filenames & SHA-256 hashes, served via authenticated proxy)
  - Server-side role & record-level authorization on every API route
  - Backend self-approval block and immutable `AuditLog`

---

## Quick Start

> **Note:** Portable Node.js v22 LTS was installed at `d:\tools\node-v22.14.0-win-x64`. If `node` is not in your global system `PATH`, prepend it in PowerShell:
> ```powershell
> $env:PATH = "d:\tools\node-v22.14.0-win-x64;" + $env:PATH
> ```

```powershell
cd d:\triptally
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Open **http://localhost:3000** in your browser.

---

## Seed User Credentials

All 8 seed accounts start with initial password **`TripTally@123`** (first login redirects to `/reset-password` per security policy):

| Role | Name | 10-Digit Mobile | Portal Path |
|------|------|-----------------|-------------|
| **ADMIN** | Vikram Admin | `9000000001` | `/admin` |
| **HR_TADA_COORDINATOR** | Ananya HR Coordinator | `9000000002` | `/hr` |
| **VERIFIER** (Level 1) | Rajesh Verifier | `9000000003` | `/verifier` |
| **CLIENT_AUTHORISER** (Level 2) | Priya Client Authoriser | `9000000004` | `/client-authoriser` |
| **FINANCE** | Suresh Finance | `9000000005` | `/finance` |
| **EMPLOYEE** (EMP001 · Infosys) | Arun Kumar | `9000000006` | `/employee` |
| **EMPLOYEE** (EMP002 · Infosys) | Meena Sharma | `9000000007` | `/employee` |
| **EMPLOYEE** (EMP003 · TCS) | Karthik Rajan | `9000000008` | `/employee` |

---

## Running Tests & Production Build

```powershell
npm test        # Vitest unit + integration tests (security, OCR, flags, PDF, Excel)
npm run build   # Strict TypeScript check + Next.js production build
```
