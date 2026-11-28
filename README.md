# SafeTrace
### AI-Powered Community Drug Prevention & Recovery Platform

**Alert. Support. Prevent.**

SafeTrace is a privacy-first community safety platform designed to support drug prevention, responsible reporting, community awareness, and addiction recovery.

The platform enables citizens to submit anonymous reports about suspected drug-related activities while protecting personal identities. It uses automated privacy screening, report categorization, duplicate detection, community-level analytics, and human moderation to support safer communities.

> **Our mission:** Protect communities without exposing individuals. Promote awareness, encourage responsible reporting, and connect people with recovery support.

---

## Project Overview

Drug-related activities and substance addiction can affect individuals, families, and entire communities. However, people may hesitate to report concerns because of privacy risks, fear of retaliation, and the possibility of false accusations.

SafeTrace addresses these challenges through a privacy-focused digital platform that combines community reporting, automated analysis, and recovery resources.

## Key Features

### 1. Anonymous Community Reporting
- Submit reports without creating a citizen account.
- Select a general neighborhood or district.
- Describe an observed activity.
- Select the approximate observation date.
- Receive a unique report reference number.
- No citizen identity or email is attached to community reports.

### 2. Automated Privacy Screening
- Detect potentially identifying information.
- Redact phone numbers and email addresses.
- Detect social media handles.
- Screen for personal names and street addresses.
- Flag potentially sensitive information for review.

### 3. AI-Assisted Report Categorization
- Suggest relevant report categories.
- Provide a confidence label.
- Explain the reasoning behind category suggestions.
- Keep all reports subject to human review.

**Note:** The current report categorization implementation uses keyword-based rules. Gemini API integration is a planned enhancement, not a confirmed working feature.

### 4. Duplicate Report Detection
- Compare reports from the same general district.
- Identify potentially similar submissions.
- Consider category, observation date, and description similarity.
- Flag possible duplicates for moderator review.

### 5. Community Analytics Dashboard
- Total submitted reports.
- Pending reports.
- Categorized reports.
- Duplicate report indicators.
- Monthly reporting trends.
- Aggregated district-level activity.

### 6. Recovery & Support
- Addiction awareness.
- Recovery guidance.
- Counselling information.
- Family support resources.
- Support inquiry submission.

### 7. Admin Moderation Panel
- Admin registration and login.
- Protected moderation routes.
- Review pending reports.
- Approve or reject reports.
- Mark duplicate submissions.
- Update report categories.
- Maintain review history.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| React 19 | Frontend development |
| TypeScript | Type safety |
| Vite | Development and build |
| Tailwind CSS | UI styling |
| Node.js | Backend runtime |
| Express.js | REST API |
| Supabase | PostgreSQL database |
| Google Gemini SDK | AI integration dependency |
| Recharts | Data visualization |
| Lucide React | Interface icons |
| Motion | UI animations |

---

## Project Structure

```text
SafeTrace/
│
├── public/
│   └── assets/
│       └── aistudio/
│
├── src/
│   ├── components/
│   ├── data/
│   ├── server/
│   │   ├── crypto.ts
│   │   └── store.ts
│   ├── utils/
│   │   └── privacyScreening.ts
│   └── types/
│       └── safetrace.ts
│
├── supabase/
│   └── schema.sql
│
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── server.ts
├── tsconfig.json
└── vite.config.ts
```

---

## Installation & Setup

### Prerequisites

- Node.js
- npm
- Supabase account (optional for local demo mode)
- Git

### 1. Clone the repository

```bash
git clone https://github.com/fadii1/SafeTrace.git
cd SafeTrace
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root.

Use the following configuration:

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000

SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

AUTH_TOKEN_SECRET=your_random_auth_secret
ENCRYPTION_KEY=your_64_character_hex_key
```

**Security:** Never upload `.env` or private API keys to GitHub. Supabase service-role credentials must only be used on the backend.

### 4. Configure Supabase

1. Create a Supabase project.
2. Open the SQL Editor.
3. Open `supabase/schema.sql` from this repository.
4. Copy its SQL contents.
5. Execute the SQL in your Supabase project.
6. Configure the Supabase environment variables.

The application includes an encrypted in-memory fallback when Supabase is unavailable. This is intended for development and demonstrations; data in memory is not persistent.

### 5. Run the application

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

### 6. Build for production

```bash
npm run build
```

### 7. Preview production build

```bash
npm run preview
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/auth/status` | Authentication and storage status |
| POST | `/api/auth/signup` | Admin account registration |
| POST | `/api/auth/login` | User/admin login |
| GET | `/api/auth/me` | Current authenticated user |
| GET | `/api/analytics` | Public aggregated analytics |
| POST | `/api/reports` | Anonymous report submission |
| POST | `/api/support-inquiries` | Submit support inquiry |
| GET | `/api/admin/reports` | Retrieve moderation queue |
| PATCH | `/api/admin/reports/:id` | Update report and review decision |
| GET | `/api/health` | Not currently documented as an implemented endpoint |

---

## Privacy & Security

Privacy is a central principle of SafeTrace.

- No public naming or shaming of individuals.
- No public photographs or personal addresses.
- Anonymous community reporting.
- Automated screening and redaction of identifying details.
- AES-256-GCM encryption for stored report descriptions and support notes.
- Password hashing using Node.js scrypt.
- JWT-based authentication.
- Role-based admin route protection.
- Row Level Security enabled on Supabase tables.
- Public analytics exclude full report descriptions and reviewer notes.

**Responsible AI:** SafeTrace does not determine criminal guilt, identify suspected individuals, or diagnose addiction. AI-generated suggestions are not verified facts. Human review is required.

---

## Database Schema

The Supabase database contains four main tables:

| Table | Purpose |
|---|---|
| `safetrace_users` | User and admin accounts |
| `safetrace_reports` | Encrypted community reports |
| `safetrace_review_history` | Moderator actions |
| `safetrace_support_inquiries` | Encrypted support requests |

See `supabase/schema.sql` for the database structure.

---

## Future Enhancements

- Full Gemini AI integration for contextual report analysis.
- Improved multilingual privacy screening.
- Advanced duplicate detection.
- More robust spam and abuse prevention.
- Verified rehabilitation resource directory.
- Improved mobile experience.
- Production-grade authentication and access controls.
- Secure integration with authorized community support organizations.

---

## Important Disclaimer

SafeTrace is a community prevention and awareness project. Submitted reports are unverified observations and must never be treated as proof of criminal activity.

The platform is not a law enforcement system, medical diagnostic tool, or emergency response service.

All public information should remain privacy-preserving and aggregated.

---

## Contributing

Contributions and suggestions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Test your implementation.
5. Submit a pull request.

---

## Project Information

**Project:** SafeTrace  
**Category:** Civic Technology & Social Impact  
**Focus:** Community Safety, Drug Prevention, Privacy & Recovery Support  
**Repository:** https://github.com/fadii1/SafeTrace

---

**SafeTrace — A Healthier Community. A Safer Tomorrow.**
