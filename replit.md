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
- **UserProfile**: Name, role (admin/teacher/student), class assignment
- **UserRole**: Three tiers — admin (관리자: full management), teacher (교사: class monitoring), student (학생: reading tracking)
- **BibleClass**: Group/class organization
- **ReadingPlan**: Bible passages assigned by date, difficulty level (high/medium/low), and year-month
- **ProgressLog**: Tracks completion of reading assignments per date and difficulty
- **Difficulty Levels**: Three tiers (상/중/하) with color coding — all shown simultaneously per date

### Key Screens
- **Today (index)**: Date-first navigation with week selector. Shows all 3 difficulty levels at once for the selected date. Supports past/future date completion.
- **Dashboard**: Monthly progress overview showing "완료/전체" (dates completed out of total dates with plans). No difficulty tab selector — completion is date-based (any 1 of 상/중/하 completed counts the date). "난이도별 달성 현황" shows the ratio breakdown of which difficulty was chosen for completed dates. Calendar dots are color-coded by the difficulty used.
- **Settings**: Profile, class selection, role-specific admin/teacher menus
- **Teacher Progress (/teacher/progress)**: Student progress monitoring by class (accessible to teachers and admins)
- **Admin Plans/Classes (/admin/*)**: Reading plan and class management (admin only)

### Build & Deployment
- **Development**: Two processes — `expo:dev` for the Expo dev server and `server:dev` for the Express backend
- **Production Build**: Custom build script (`scripts/build.js`) that starts Metro, fetches the web bundle, and saves to `dist/`. Server built with esbuild.
- **Database Migrations**: `drizzle-kit push` via `db:push` npm script

## External Dependencies

- **PostgreSQL**: Required via `DATABASE_URL` environment variable for Drizzle ORM (database needs to be provisioned)
- **Expo Services**: Standard Expo build and development toolchain
- **AsyncStorage**: Primary client-side persistence (no external service, on-device storage)
- **No external APIs currently integrated** — the app is self-contained with local data storage. The Express server and PostgreSQL setup are scaffolded for future server-side features.