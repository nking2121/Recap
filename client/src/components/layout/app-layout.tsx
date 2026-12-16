import { ReactNode, useState, useEffect } from "react";
import { useLocation } from "wouter";
import Sidebar from "./sidebar";
import { AIAssistant } from "@/components/ui/ai-assistant";
import { useAuth } from "@/contexts/AuthContext";

interface AppLayoutProps {
  children: ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const [location] = useLocation();
  const { user } = useAuth();
  
  // Sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Load saved preference from localStorage
  useEffect(() => {
    const savedPreference = localStorage.getItem('sidebar-collapsed');
    if (savedPreference !== null) {
      setIsSidebarCollapsed(JSON.parse(savedPreference));
    }
  }, []);

  // Save preference to localStorage
  useEffect(() => {
    localStorage.setItem('sidebar-collapsed', JSON.stringify(isSidebarCollapsed));
  }, [isSidebarCollapsed]);

  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };
  
  // Don't show sidebar/header on standalone pages
  const standalonePages = ['/', '/program-registration', '/registration-success'];
  if (standalonePages.includes(location)) {
    return <>{children}</>;
  }
  
  // Fallback portal type based on route, used only when nobody is signed in
  let portalType: 'student' | 'instructor' | 'admin' = 'student';
  
  if (location.startsWith('/instructor')) {
    portalType = 'instructor';
  } else if (location.startsWith('/admin') || location.startsWith('/manage') || location.startsWith('/cohort-requirements') || location.startsWith('/reports') || location.startsWith('/clinical-forms') || location.startsWith('/patients') || location.startsWith('/lab-results') || location.startsWith('/equipment') || location.startsWith('/shift-scheduling') || location.startsWith('/student-shift-scheduling') || location.startsWith('/field-clinical-shift-settings') || location.startsWith('/signup-windows') || location.startsWith('/student-progress-report')) {
    portalType = 'admin';
  } else if (location.startsWith('/unified-shift-calendar')) {
    portalType = 'student';
  }

  // Several pages are shared between portals, so the signed-in user's role wins
  if (user?.role) {
    portalType = user.role;
  }
  
  return (
    <div className="min-h-screen flex bg-gray-50">
      <Sidebar 
        portalType={portalType} 
        isCollapsed={isSidebarCollapsed}
        onToggleSidebar={toggleSidebar}
      />
      <main className="flex-1 overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
      <AIAssistant />
    </div>
  );
}
