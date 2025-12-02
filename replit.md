# RECAP - EMS Clinical Lab Tracking System

## Overview
RECAP is an EMS (Emergency Medical Services) Clinical Lab Tracking System that manages and tracks the educational progress of EMS students, ensuring they complete all requirements necessary for certification.

## Recent Changes
- **December 2, 2025**: Added AI Assistant feature using OpenAI integration via Replit AI Integrations

## Project Architecture

### Frontend
- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS with shadcn/ui components
- **Routing**: Wouter for client-side routing
- **State Management**: TanStack Query (React Query)
- **Build Tool**: Vite

### Backend
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **API**: RESTful endpoints

### Key Features
- Multi-portal system (Student, Instructor, Admin)
- EMS certification tracking (EMR, EMT, AEMT, Paramedic)
- Clinical shift management
- Lab session scheduling and evaluation
- Patient Care Reports (PCRs)
- Progress tracking with visual dashboards
- AI Assistant for EMS education questions

### AI Assistant Integration
- Uses Replit AI Integrations (OpenAI-compatible API)
- Accessible via floating chat button on all dashboard pages
- Provides guidance on EMS education, certification requirements, and program procedures
- Backend endpoint: POST /api/ai/chat
- Frontend component: client/src/components/ui/ai-assistant.tsx

## File Structure
- `/client` - React frontend
  - `/src/components` - UI components
  - `/src/pages` - Page components
  - `/src/contexts` - React contexts (AuthContext)
  - `/src/lib` - Utilities and query client
- `/server` - Express backend
  - `/services` - Backend services (AI Assistant, Progress Tracking)
  - `routes.ts` - API endpoints
  - `storage.ts` - Database operations
- `/shared` - Shared types and schemas
- `/migrations` - Database migrations

## Running the Application
```bash
npm run dev
```

## User Preferences
- Preferred communication style: Simple, everyday language
- All instructors can teach any cohort regardless of certification level
- All instructors have login access by default
