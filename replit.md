# Bible Reader (성경 통독 관리)

## Overview

Bible Reader is a mobile-first web application that helps users track their daily Bible reading progress. The app is designed for Korean-speaking church groups, supporting class-based organization where admins can create reading plans by difficulty level and students can track their progress. It features a tab-based navigation with Home (reading view), Dashboard (progress tracking), and Settings screens, plus an admin section for managing classes and reading plans.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend (React + Vite)
- **Framework**: React 19 with Vite, served as middleware through the Express server
- **Routing**: react-router-dom with client-side routing. Routes:
  - `/` — Home (role-specific: admin/teacher/student views)
  - `/dashboard` — Progress dashboard
  - `/settings` — User settings and profile
  - `/setup` — Login/register choice screen
  - `/admin/plans` — Reading plan management (admin only)
  - `/admin/classes` — Class management (admin only)
  - `/teacher/progress` — Student progress monitoring
- **State Management**: React Context (`AppContext`) provides all app state and actions
- **Styling**: Inline CSS-in-JS with centralized color palette in `client/src/lib/colors.ts`. Korean font via Google Fonts CDN (Noto Sans KR)
- **Icons**: lucide-react for all icons
- **Client-side storage**: localStorage for user profile caching (auto-login)
- **Project structure**: All frontend code lives in `client/` directory
  - `client/index.html` — HTML entry point
  - `client/vite.config.ts` — Vite configuration
  - `client/src/main.tsx` — React entry point
  - `client/src/App.tsx` — Router configuration
  - `client/src/components/Layout.tsx` — Tab bar layout
  - `client/src/contexts/AppContext.tsx` — App state context
  - `client/src/lib/` — Utilities (api.ts, colors.ts, bible-data.ts)
  - `client/src/pages/` — All page components

### Backend (Express)
- **Server**: Express 5 running on Node.js with TypeScript (compiled via tsx in dev, esbuild for production)
- **API Pattern**: Routes registered in `server/routes.ts`, prefixed with `/api`. Full REST API for auth, users, classes, plans, and progress tracking.
- **Vite Integration**: In development, Vite dev server runs as Express middleware. In production, serves pre-built static files from `dist/public`
- **CORS**: Dynamic CORS configuration supporting Replit dev/deployment domains and localhost
- **Database**: Drizzle ORM with PostgreSQL via `@neondatabase/serverless`. Database connection in `server/db.ts`.

### Data Storage
- **Server-side (primary)**: All data (users, classes, reading plans, progress logs) is stored server-side in PostgreSQL via Drizzle ORM. The frontend communicates with the server through `client/src/lib/api.ts`.
- **Client-side (local cache)**: localStorage stores the current user profile locally for auto-login. All other data is fetched from the server.
- **Shared Schema**: `shared/schema.ts` uses drizzle-orm with drizzle-zod for schema validation. Tables: `users`, `classes`, `reading_plans`, `progress_logs`.

### API Endpoints
- `POST /api/auth/register` — Register new user (personalId, name, role, classId)
- `POST /api/auth/login` — Login with personalId + name
- `GET /api/users` — List all users
- `PUT /api/users/:id` — Update user profile
- `GET /api/classes` — List classes
- `POST /api/classes` — Create class
- `DELETE /api/classes/:id` — Delete class
- `GET /api/plans` — List reading plans
- `POST /api/plans` — Create reading plan
- `PUT /api/plans/bulk` — Bulk replace all plans
- `DELETE /api/plans/:id` — Delete plan
- `GET /api/progress/:userId` — Get user's progress logs
- `POST /api/progress` — Save/update progress (userId, date, difficulty, completed)
- `GET /api/progress/all` — Get all progress logs

### Key Data Models (Client-side in `client/src/lib/bible-data.ts`)
- **UserProfile**: Name, personalId (unique 3-6 char alphanumeric code for duplicate/同名 prevention), role (admin/teacher/student), class assignment
- **UserRole**: Three tiers — admin (관리자: full management), teacher (교사: class monitoring), student (학생: reading tracking)
- **BibleClass**: Group/class organization
- **ReadingPlan**: Bible passages assigned by date, difficulty level (high/medium/low), and year-month
- **ProgressLog**: Tracks completion of reading assignments per date and difficulty
- **Difficulty Levels**: Three tiers (상/중/하) with color coding — exclusive selection per date (only one difficulty can be completed per date)

### Key Screens (Role-Specific)
- **Home (/)**: Role-specific home screen
  - **Admin**: Management overview with stats (반 수, 학생 수, 교사 수), monthly plan summary, quick menu links
  - **Teacher**: Class overview showing assigned class students' progress preview
  - **Student**: Date-first navigation with week selector. Shows all 3 difficulty levels. Exclusive toggle (selecting one deselects others).
- **Dashboard (/dashboard)**: Role-specific monthly dashboard
  - **Admin/Teacher**: Overall/class statistics, difficulty breakdown, class student list
  - **Student**: Personal progress with completion ratios, reading calendar with color-coded dots
- **Settings (/settings)**: Profile display, role-specific menus, class change, logout
- **Teacher Progress (/teacher/progress)**: Student progress monitoring by class
- **Admin Plans/Classes (/admin/*)**: Reading plan and class management

### Build & Deployment
- **Development**: Express server on port 5000 with Vite dev middleware. `npm run server:dev` starts everything.
- **Production Build**: `npx vite build --config client/vite.config.ts` builds frontend to `dist/public`. Server built with esbuild.
- **Database Migrations**: `drizzle-kit push` via `db:push` npm script

## External Dependencies

- **PostgreSQL**: Required via `DATABASE_URL` environment variable for Drizzle ORM
- **Google Fonts CDN**: Noto Sans KR font loaded from Google Fonts
- **No external APIs currently integrated** — the app is self-contained with server-side data storage

## Recent Changes

- **2026-02-25**: Admin/Teacher dashboard redesigned: "우리반 현황" section shows stacked bar charts for today's and cumulative difficulty completion ratios (상/중/하/미완료). Removed "반별 학생" section. Student count shows class-specific count (or all students for admin). Students and teachers can no longer change their class. Students/teachers can delete their own accounts; admin can delete student/teacher accounts from TeacherProgress page. Admin registration removed from signup — only SHIN12/관리자 account has admin access.
- **2026-02-24**: Migrated frontend from Expo/React Native to React + Vite web application. Replaced expo-router with react-router-dom, AsyncStorage with localStorage, @expo/vector-icons with lucide-react. Integrated Vite dev server as Express middleware so everything runs on port 5000. All pages converted to inline CSS-in-JS with mobile-first design (max-width 480px). Removed all React Native dependencies from frontend code.
- **2026-02-24**: Migrated all data storage from client-side AsyncStorage to server-side PostgreSQL. Added full REST API for auth, users, classes, plans, and progress. Added login/register choice screen with separate flows for new and existing users.
