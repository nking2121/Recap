import { useEffect } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import NotFound from "@/pages/not-found";
import LoginPortal from "@/pages/login-portal";
import Dashboard from "@/pages/dashboard";
import AdminDashboard from "@/pages/admin-dashboard";
import StudentDashboard from "@/pages/student-dashboard";
import LabResults from "@/pages/lab-results";
import ManageCohorts from "@/pages/manage-cohorts";
import StudentShifts from "@/pages/student-shifts";
import ShiftScheduling from "@/pages/shift-scheduling";
import LabSessionScheduling from "@/pages/lab-session-scheduling";
import InstructorShiftSignup from "@/pages/instructor-shift-signup";
import { ManageAemtRequirements, ManageEmtRequirements, ManageParamedicRequirements, ManageRequirementSet } from "@/pages/manage-requirements";
import ManageEmrRequirements from "@/pages/manage-emr-requirements";
import Reports from "@/pages/reports";
import AdminReports from "@/pages/admin-reports";
import LabEvaluationForm from "@/pages/lab-evaluation-form";
import ManageInstructors from "@/pages/manage-instructors";
import ManageProgram from "@/pages/manage-program";
import AdminStudentView from "@/pages/admin-student-view";

import StudentMyShifts from "@/pages/student-my-shifts";
import StudentShiftSignup from "@/pages/student-shift-signup";
import StudentProgress from "@/pages/student-progress";
import StudentGemsisReports from "@/pages/student-gemsis-reports";

import IsolatedSkillsForm from "@/pages/isolated-skills-form";
import PreceptorEvaluation from "@/pages/preceptor-evaluation";
import StudentLabAssessments from "@/pages/student-lab-assessments";

import StudentRegistration from "@/pages/student-registration";
import RegistrationSuccess from "@/pages/registration-success";
import Payment from "@/pages/payment";
import PaymentDetails from "@/pages/payment-details";
import PCRFormPage from "@/pages/pcr-form-page";
import StudentShiftScheduling from "@/pages/student-shift-scheduling";
import AdminShiftCalendar from "@/pages/admin-shift-calendar";
import UnifiedShiftCalendar from "@/pages/unified-shift-calendar";
import ProgramRegistration from "@/pages/program-registration";
import LeadershipCallFormPage from "@/pages/leadership-call-form-page";

import InstructorDashboard from "@/pages/instructor-dashboard";
import InstructorMyLabShifts from "@/pages/instructor-my-lab-shifts";
import FieldClinicalShiftSettings from "@/pages/field-clinical-shift-settings";
import SiteEvaluation from "@/pages/site-evaluation";
import AppLayout from "@/components/layout/app-layout";
import { RequireRole } from "@/components/require-role";


function Router() {
  return (
    <Switch>
      {/* Form pages that should NOT have the sidebar */}
      <Route path="/evaluate/:token" component={PreceptorEvaluation} />
      <Route path="/isolated-skills-form" component={IsolatedSkillsForm} />
      <Route path="/pcr-form" component={PCRFormPage} />
      <Route path="/leadership-call-form" component={LeadershipCallFormPage} />
      <Route path="/site-evaluation" component={SiteEvaluation} />
      
      {/* Public Registration Routes */}
      <Route path="/register" component={StudentRegistration} />
      <Route path="/registration-success" component={RegistrationSuccess} />
      <Route path="/payment" component={Payment} />
      <Route path="/payment-details" component={PaymentDetails} />
      
      {/* All other routes that should have the sidebar */}
      <Route>
        <AppLayout>
          <Switch>
            {/* Portal Selector - Main Entry Point */}
            <Route path="/" component={LoginPortal} />
            
            {/* Student Portal */}
            <Route path="/student-dashboard" component={StudentDashboard} />
            <Route path="/student-my-shifts" component={StudentMyShifts} />
            <Route path="/student-shift-signup" component={StudentShiftSignup} />
            <Route path="/student-progress" component={StudentProgress} />
            <Route path="/gemsis-reports" component={StudentGemsisReports} />
            <Route path="/lab-assessments" component={StudentLabAssessments} />
            <Route path="/lab-assessment-form" component={LabEvaluationForm} />
            
            {/* Instructor Portal */}
            <Route path="/instructor" component={InstructorDashboard} />
            <Route path="/instructor-dashboard" component={InstructorDashboard} />
            <Route path="/instructor-my-lab-shifts" component={InstructorMyLabShifts} />
            <Route path="/instructor-shift-signup" component={InstructorShiftSignup} />
            
            {/* Admin Portal */}
            <Route path="/admin" component={AdminDashboard} />
            <Route path="/admin-dashboard" component={AdminDashboard} />
            <Route path="/manage-program" component={ManageProgram} />
            <Route path="/admin/student/:studentId" component={AdminStudentView} />
            <Route path="/manage-cohorts" component={ManageCohorts} />
            <Route path="/manage-instructors" component={ManageInstructors} />

            <Route path="/admin-shift-calendar" component={AdminShiftCalendar} />
            <Route path="/unified-shift-calendar" component={UnifiedShiftCalendar} />
            <Route path="/student-shift-scheduling" component={StudentShiftScheduling} />
            <Route path="/lab-session-scheduling" component={LabSessionScheduling} />
            <Route path="/shift-scheduling" component={ShiftScheduling} />
            <Route path="/field-clinical-shift-settings" component={FieldClinicalShiftSettings} />
            <Route path="/manage-paramedic-requirements" component={ManageParamedicRequirements} />
            <Route path="/manage-requirement-set" component={ManageRequirementSet} />
            <Route path="/manage-aemt-requirements" component={ManageAemtRequirements} />
            <Route path="/manage-emt-requirements" component={ManageEmtRequirements} />
            <Route path="/manage-emr-requirements" component={ManageEmrRequirements} />
            <Route path="/instructor-lab-form" component={LabEvaluationForm} />
            <Route path="/lab-results" component={LabResults} />
            <Route path="/reports" component={Reports} />
            <Route path="/admin-reports" component={AdminReports} />
            
            {/* Admin-only Routes */}
            <Route path="/program-registration" component={ProgramRegistration} />
            
            {/* Legacy routes for backward compatibility */}
            <Route path="/dashboard" component={Dashboard} />
            <Route path="/student-shifts" component={StudentShifts} />

            <Route component={NotFound} />
          </Switch>
        </AppLayout>
      </Route>
    </Switch>
  );
}

function App() {
  // Global error handling for uncaught promise rejections
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error("Uncaught promise rejection:", event.reason);
      // Prevent the error from reaching the browser's console as an uncaught error
      event.preventDefault();
    };

    const handleError = (event: ErrorEvent) => {
      console.error("Global error:", event.error);
    };

    window.addEventListener("unhandledrejection", handleUnhandledRejection);
    window.addEventListener("error", handleError);

    return () => {
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
      window.removeEventListener("error", handleError);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <RequireRole>
            <Router />
          </RequireRole>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
