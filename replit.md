# Bible Reader

## Overview

Bible Reader is a mobile-first application built with Expo/React Native that helps users track their daily Bible reading progress. The app is designed for Korean-speaking church groups, supporting class-based organization where admins can create reading plans by difficulty level and students can track their progress. It features a tab-based navigation with Today (reading view), Dashboard (progress tracking), and Settings screens, plus an admin section for managing classes and reading plans.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend (Expo/React Native)
- **Framework**: Expo SDK 54 with React Native 0.81, using the new architecture (`newArchEnabled: true`)
- **Routing**: expo-router with file-based routing and typed routes. Three main route groups:
  - `(tabs)/` — Main app tabs (index/Today, dashboard, settings)
  - `setup` — Initial user setup modal
  - `admin/` — Admin screens for managing classes and reading plans
- **State Management**: React Context (`AppContext`) provides all app state and actions. TanStack React Query is available but the primary data flow currently runs through the context/AsyncStorage pattern.
- **Styling**: StyleSheet-based with a centralized color palette in `constants/colors.ts`. Korean font support via `@expo-google-fonts/noto-sans-kr`.
- **Animations**: react-native-reanimated for progress bars and animated UI elements
- **Platform Support**: iOS, Android, and Web. Uses platform-specific adaptations (e.g., `KeyboardAwareScrollViewCompat`, web-specific insets, blur effects)

### Backend (Express)
- **Server**: Express 5 running on Node.js with TypeScript (compiled via tsx in dev, esbuild for production)
- **API Pattern**: Routes registered in `server/routes.ts`, prefixed with `/api`. Currently minimal — the server mostly serves as infrastructure for future API endpoints.
- **CORS**: Dynamic CORS configuration supporting Replit dev/deployment domains and localhost for Expo web development
- **Storage Layer**: `server/storage.ts` defines an `IStorage` interface with an in-memory implementation (`MemStorage`). This is a placeholder ready to be swapped for database-backed storage.
- **Static Serving**: In production, serves pre-built Expo web bundles from a `dist/` directory

### Data Storage
- **Client-side**: AsyncStorage (`@react-native-async-storage/async-storage`) is the primary data store. All reading plans, progress logs, user profiles, and class data are stored locally on-device via `lib/storage.ts`.
- **Server-side (planned)**: Drizzle ORM with PostgreSQL is configured (`drizzle.config.ts`, `shared/schema.ts`) but not yet actively used for app data. The schema currently only has a basic `users` table. The `DATABASE_URL` environment variable is required for Drizzle.
- **Shared Schema**: `shared/schema.ts` uses drizzle-orm with drizzle-zod for schema validation, shared between server and client via path alias `@shared/*`

### Key Data Models (Client-side in `lib/bible-data.ts`)
- **UserProfile**: Name, personalId (unique 3-6 char alphanumeric code for duplicate/同名 prevention), role (admin/teacher/student), class assignment
- **UserRole**: Three tiers — admin (관리자: full management), teacher (교사: class monitoring), student (학생: reading tracking)
- **BibleClass**: Group/class organization
- **ReadingPlan**: Bible passages assigned by date, difficulty level (high/medium/low), and year-month
- **ProgressLog**: Tracks completion of reading assignments per date and difficulty
- **Difficulty Levels**: Three tiers (상/중/하) with color coding — all shown simultaneously per date

### Key Screens (Role-Specific)
- **Home (index)**: Role-specific home screen
  - **Admin**: Management overview with stats (반 수, 학생 수, 교사 수), monthly plan summary, quick menu links to 읽기 계획 관리/반 관리/학생 현황 관리
  - **Teacher**: Class overview showing assigned class students' progress preview and link to detailed student progress
  - **Student**: Date-first navigation with week selector. Shows all 3 difficulty levels at once for the selected date. Supports past/future date completion.
- **Dashboard**: Role-specific monthly dashboard
  - **Admin/Teacher**: Shows overall/class statistics (학생 수, 이달 계획일, 반 수), 난이도별 계획 현황, 반별 학생 현황, link to detailed progress
  - **Student**: Personal progress with "완료/전체", "난이도별 달성 현황" ratio breakdown, reading calendar with color-coded dots
- **Settings**: Profile display, role-specific menus
  - **Admin**: No class selection. Shows 관리자 메뉴 (학생 현황 관리, 읽기 계획 관리, 반 관리)
  - **Teacher**: Class selection + 교사 메뉴 (학생 현황 관리)
  - **Student**: Class selection only
- **Teacher Progress (/teacher/progress)**: Student progress monitoring by class (accessible to teachers and admins)
- **Admin Plans/Classes (/admin/*)**: Reading plan and class management (admin only)

### Setup Flow (Role-Specific)
- **Admin**: 2-step setup (name → role). No class selection needed.
- **Teacher**: 3-step setup (name → role → class selection with add-class capability)
- **Student**: 3-step setup (name → role → class selection)

### Build & Deployment
- **Development**: Two processes — `expo:dev` for the Expo dev server and `server:dev` for the Express backend
- **Production Build**: Custom build script (`scripts/build.js`) that starts Metro, fetches the web bundle, and saves to `dist/`. Server built with esbuild.
- **Database Migrations**: `drizzle-kit push` via `db:push` npm script

## External Dependencies

- **PostgreSQL**: Required via `DATABASE_URL` environment variable for Drizzle ORM (database needs to be provisioned)
- **Expo Services**: Standard Expo build and development toolchain
- **AsyncStorage**: Primary client-side persistence (no external service, on-device storage)
- **No external APIs currently integrated** — the app is self-contained with local data storage. The Express server and PostgreSQL setup are scaffolded for future server-side features.