# Current Portal Selector Layout

Based on the code in `client/src/pages/portal-selector.tsx`, here's what your application should display:

## Visual Layout
- **Background**: Dark slate (dark gray/blue) full screen
- **Header**: 
  - Large "RECAP" text logo in a rounded gray box
  - Title: "Welcome to Recap" in white
  - Subtitle: "Record of EMS Clinical and Performance - Choose your portal..."

## Three Portal Cards (side by side):

### 1. Student Portal (Blue theme)
- Blue graduation cap icon
- Title: "Student Portal" 
- Description: "Track your clinical progress, shifts, and certification requirements"
- Features listed:
  - View progress dashboard
  - Manage clinical shifts  
  - Track skill assessments
- Blue "Enter Student Portal" button

### 2. Instructor Portal (Green theme)  
- Green users icon
- Title: "Instructor Portal"
- Description: "Sign up for lab sessions and manage student instruction"
- Green "Enter Instructor Portal" button

### 3. Admin Portal (Purple theme)
- Purple shield icon  
- Title: "Admin Portal"
- Description: "Manage programs, cohorts, and system administration"
- Purple "Enter Admin Portal" button

Each card has hover effects and clicking opens a login modal.