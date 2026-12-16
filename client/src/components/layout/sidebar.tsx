import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  Gauge,
  ClipboardList,
  BarChart3,
  Calendar,
  ClipboardCheck,
  BookOpen,
  Building2,
  Settings,
  LogOut,
  Beaker
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import recapLogoPath from "@assets/image_1754934777619.png";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";

// Admin navigation (organized by logical groups)
const adminNavigation = [
  // Core Management
  { name: "Admin Dashboard", href: "/admin", icon: Gauge },
  { name: "Manage Program", href: "/manage-program", icon: Settings },
  
  // Scheduling & Sessions
  { name: "Student Shift Calendar", href: "/admin-shift-calendar", icon: Calendar },
  { name: "Lab Session Scheduling", href: "/lab-session-scheduling", icon: Beaker },
  { name: "Shift Settings", href: "/field-clinical-shift-settings", icon: Settings },
  
  // Assessment & Reporting
  { name: "Reports", href: "/admin-reports", icon: BarChart3 },
];

interface SidebarProps {
  portalType?: 'student' | 'instructor' | 'admin';
  isCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

export default function Sidebar({ portalType, isCollapsed = false, onToggleSidebar }: SidebarProps) {
  const [, setLocation] = useLocation();
  const { logout } = useAuth();

  const { data: labAssessmentSettings } = useQuery({
    queryKey: ["/api/lab-assessment-settings"],
    queryFn: () => fetch("/api/lab-assessment-settings").then(r => r.json()),
  });
  const labAssessmentEnabled = labAssessmentSettings?.enabled ?? false;

  // Determine navigation based on portal type, filtering out disabled items
  const baseStudentNav = [
    { name: "Dashboard", href: "/student-dashboard", icon: BookOpen },
    { name: "My Shifts", href: "/student-my-shifts", icon: Calendar },
    { name: "Shift Calendar", href: "/unified-shift-calendar", icon: Gauge },
    ...(labAssessmentEnabled ? [{ name: "Lab Assessments", href: "/lab-requirement-assessment", icon: ClipboardList }] : []),
    { name: "My Progress", href: "/student-progress", icon: BarChart3 },
    { name: "Site Evaluation", href: "/site-evaluation", icon: Building2 },
  ];
  const baseInstructorNav = [
    { name: "Dashboard", href: "/instructor", icon: BookOpen },
    { name: "My Lab Shifts", href: "/instructor-my-lab-shifts", icon: Calendar },
    { name: "Lab Schedule", href: "/instructor-shift-signup", icon: Gauge },
    { name: "Lab Session Scheduling", href: "/lab-session-scheduling", icon: Beaker },
    { name: "Instructor Calendar", href: "/instructor-shift-calendar", icon: Calendar },
    ...(labAssessmentEnabled ? [{ name: "Skills Assessment", href: "/lab-requirement-assessment", icon: ClipboardCheck }] : []),
  ];

  let navigation: typeof baseStudentNav = baseStudentNav;
  let portalTitle = "Student Portal";

  if (portalType === 'instructor') {
    navigation = baseInstructorNav;
    portalTitle = "Instructor Portal";
  } else if (portalType === 'admin') {
    navigation = adminNavigation;
    portalTitle = "Admin Portal";
  }

  // Logout function
  const handleLogout = () => {
    // Clear user data using auth context
    logout();
    localStorage.removeItem('sidebar-collapsed');
    
    // Redirect to login page
    setLocation('/');
  };

  return (
    <aside className={cn(
      "bg-slate-800 text-white flex-shrink-0 transition-all duration-300 ease-in-out",
      isCollapsed ? "w-16" : "w-64"
    )}>
      <div className={cn(
        "border-b border-slate-700 transition-all duration-300",
        isCollapsed ? "p-4" : "p-6"
      )}>
        <div className="text-center relative">
          {/* Sidebar Toggle Button */}
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className={cn(
                "absolute top-0 right-0 p-1 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition-colors",
                isCollapsed ? "relative top-auto right-auto mx-auto mb-2" : ""
              )}
              title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {isCollapsed ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7m8 14l-7-7 7-7" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                )}
              </svg>
            </button>
          )}
          
          <Link href="/">
            <img 
              src={recapLogoPath} 
              alt="Recap Logo" 
              className={cn(
                "object-contain mx-auto mb-2 cursor-pointer hover:opacity-80 transition-all duration-300",
                isCollapsed ? "w-8 h-8" : "w-40 h-20"
              )}
            />
          </Link>
          {!isCollapsed && (
            <>
              <h2 className="font-semibold text-sm text-white mb-1">{portalTitle}</h2>
              <p className="text-xs text-slate-300">EMS Clinical Tracking</p>
            </>
          )}
        </div>
      </div>
      
      <nav className={cn("transition-all duration-300", isCollapsed ? "p-2" : "p-4")}>
        <ul className="space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = window.location.pathname === item.href;
            
            const NavItem = (
              <li key={item.name}>
                <Link href={item.href} className={cn(
                  "flex items-center rounded-lg transition-colors",
                  isCollapsed ? "justify-center p-3" : "space-x-3 px-3 py-2",
                  isActive 
                    ? "bg-slate-700 text-white" 
                    : "text-slate-300 hover:bg-slate-700 hover:text-white"
                )}>
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  {!isCollapsed && <span className="truncate">{item.name}</span>}
                </Link>
              </li>
            );

            if (isCollapsed) {
              return (
                <TooltipProvider key={item.name}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      {NavItem}
                    </TooltipTrigger>
                    <TooltipContent side="right" className="ml-2">
                      <p>{item.name}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              );
            }

            return NavItem;
          })}
        </ul>
      </nav>
      
      {/* Logout Button - Fixed at bottom */}
      <div className={cn(
        "border-t border-slate-700 transition-all duration-300",
        isCollapsed ? "p-2" : "p-4"
      )}>
        <button
          onClick={handleLogout}
          className={cn(
            "w-full flex items-center rounded-lg transition-colors text-slate-300 hover:bg-slate-700 hover:text-white",
            isCollapsed ? "justify-center p-3" : "space-x-3 px-3 py-2"
          )}
          title="Logout"
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!isCollapsed && <span className="truncate">Logout</span>}
        </button>
      </div>
    </aside>
  );
}
