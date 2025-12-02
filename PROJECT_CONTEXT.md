# Recap - EMS Clinical Lab Tracking System

## Overview of the App Mission: EMS Education Completion Tracker

### Purpose

The app manages and tracks the educational progress of Emergency Medical Services (EMS) students, ensuring they complete all requirements necessary for certification.

### Tracks

Students may be enrolled in one of four tracks:

* **EMR (Emergency Medical Responder)**
* **EMT (Emergency Medical Technician)**
* **AEMT (Advanced EMT)**
* **Paramedic**

Each track has the same general categories of requirements but with track-specific details.

### Core Requirements

1. **Clinical Shifts**

   * Students interact with real patients.
   * They perform learned skills in real-world scenarios.
   * Credit is awarded for successful completion of required clinical experiences.

2. **Labs**

   * Students’ skills are tested and evaluated by instructors.
   * Successful demonstrations earn credit toward certification.

### Certification Process

* When a student completes **all required clinical shifts and lab evaluations** for their respective track, they become eligible for certification.
* The app logs and verifies progress toward awarding the appropriate certification: **EMR, EMT, AEMT, or Paramedic**.

### Mission Summary

The mission of this app is to provide a centralized system that:

* Tracks every step of EMS student training.
* Ensures accurate logging of clinical and lab requirements.
* Simplifies the process of determining when students have met certification requirements.
* Supports students, instructors, and program administrators by making the certification path clear, transparent, and efficient.

### User Preferences
Preferred communication style: Simple, everyday language.

**Teaching Assignment Policy**: All instructors can teach any cohort regardless of their certification level. There are no restrictions based on instructor certification when assigning teaching responsibilities (e.g., EMR-certified instructors can teach Paramedic cohorts).

**Login Access Policy**: All instructors have login access to the system by default. Every instructor account includes authentication credentials for system access.

**Requirements Management Architecture**: Each certification level (EMR, EMT, AEMT, Paramedic) has distinct requirement structures and tab layouts. The requirements management interface dynamically adapts based on cohort certification level:
- EMR/EMT: Basic structure with Hours and simplified requirements
- AEMT: Hours, Patient Assessments, and Capstone tabs
- Paramedic: Full 6-tab structure (Hours, Patient Assessments, Cardiac Skills, Airway Skills, IV & Medication Skills, Capstone)
When modifying requirements management, changes must be certification-level specific and not affect other levels.

## System Architecture

### Frontend Architecture
The client application is built using React with TypeScript, emphasizing a component-based architecture.
- **UI Framework**: React 18 with TypeScript.
- **Styling**: Tailwind CSS with shadcn/ui for consistent and accessible components.
- **Routing**: Wouter for lightweight client-side routing.
- **State Management**: TanStack Query (React Query) for server state management and caching.
- **Build Tool**: Vite for fast development and optimized production builds.
- **UI/UX Decisions**: Distinct Student, Instructor, and Admin portals with role-based navigation and color coding (blue/green/purple). Comprehensive tabbed structures are used for certification requirements (Field/Clinical/Capstone in blue, Lab in green) and student progress tracking. The design is mobile-optimized for clinical logging.

### Backend Architecture
The server follows a RESTful API design pattern.
- **Runtime**: Node.js with Express.js framework.
- **Language**: TypeScript for full-stack type safety.
- **API Design**: RESTful endpoints support CRUD operations for various entities like patients, lab results, equipment, and alerts.
- **Data Validation**: Zod schemas integrated with Drizzle validation ensure data integrity.

### Data Storage Solutions
The application utilizes a PostgreSQL database with an ORM layer.
- **Database**: PostgreSQL for reliable, ACID-compliant data storage.
- **ORM**: Drizzle ORM for type-safe database queries and schema management.
- **Schema**: Structured tables for users, patients, lab results, equipment, and alerts, with defined relationships. Comprehensive tables for managing cohorts, student progress, preceptor evaluations, PCRs, and skill assessments are included.
- **Migrations**: Drizzle Kit for database schema migrations and version control.

### Authentication and Authorization
Basic role-based access control is implemented.
- **User Management**: User table with role-based permissions (staff roles).
- **Session Handling**: Express sessions with PostgreSQL session store.
- **Security**: Password hashing and secure session management are employed.

### Feature Specifications
- **Portal Separation**: Distinct Student, Instructor, and Admin portals with dedicated navigation and a central portal selector.
- **Requirements Management**: Comprehensive tabbed structure for all EMS certification levels (EMR, EMT, AEMT, Paramedic) with specific requirements for Field/Clinical and Laboratory sections.
- **Instructor Workflow**: Instructors sign up for pre-existing lab sessions, with functionality to sign up or drop sessions.
- **Student Progress Tracking**: A dedicated "My Progress" page with nested tabs, visual progress bars, and completion percentages covering all Paramedic requirements.
- **Shift-Integrated Evaluations**: Preceptor evaluations are integrated directly into the shift workflow, accessible from individual shift detail modals.
- **Student Experience**: Includes a personal dashboard with documentation countdown timers, full shift management, PCR integration, isolated skills assessment, and preceptor evaluations.
- **Instructor Login Management**: Functionality for managing instructor login credentials, including access toggles and password setup.
- **Admin Dashboard**: Redesigned to focus on administrative functionality, displaying key metrics, quick actions, active cohort overview, and recent activities.
- **Cohort Management**: Dedicated pages for managing active training cohorts, student tracking, and an email invitation system.
- **PCR Time Limit System**: Global administrative controls for setting documentation completion deadlines (24/48/72 hours or no limit) with automatic enforcement.
- **Documentation Status Indicators**: Visual indicators throughout student interface showing shift documentation status (open/closed) with countdown timers.
- **Real-time Countdown Dashboard**: Student portal features live countdown cards showing time remaining to complete documentation before automatic closure.
- **Create New Rotation Function**: Admin portal includes functionality to create recurring clinical rotations with multi-day scheduling, automatic shift generation based on selected days of the week, and comprehensive rotation management with customizable parameters for duration, student capacity, and supervision requirements.
- **Comprehensive Admin Reports**: Unified Reports page with Individual/Cohort filtering, multiple report types, date range selection, Excel export functionality, and State Form export capabilities. Features complete Individual Progress reporting matching student portal format with Field/Clinical and Laboratory tabs containing detailed EMS certification requirements.

## External Dependencies
- **Database Service**: Neon Database (@neondatabase/serverless) for managed PostgreSQL hosting.
- **UI Components**: Radix UI primitives for accessible components.
- **Form Management**: React Hook Form with Hookform Resolvers for robust form validation.
- **Date Handling**: date-fns for date manipulation and formatting.
- **Session Storage**: connect-pg-simple for PostgreSQL session storage.
- **Carousel**: Embla Carousel for interactive UI components.