import { Fragment, type ReactNode } from "react";
import { Redirect, useLocation } from "wouter";
import { useAuth, type User } from "@/contexts/AuthContext";

type Role = User["role"];

export const HOME_PAGES: Record<Role, string> = {
  student: "/student-dashboard",
  instructor: "/instructor-dashboard",
  admin: "/admin-dashboard",
};

const PUBLIC_PAGES = ["/", "/register", "/registration-success", "/payment", "/payment-details", "/program-registration"];

// Pages not listed here are for admins only. The server checks every request as well; this keeps people out of pages that wouldn't work for them.
const PAGE_ROLES: Record<string, Role[]> = {
  "/student-dashboard": ["student"],
  "/student-my-shifts": ["student"],
  "/student-shift-signup": ["student"],
  "/student-progress": ["student"],
  "/lab-assessments": ["student"],
  "/lab-assessment-form": ["student"],
  "/pcr-form": ["student"],
  "/isolated-skills-form": ["student"],
  "/leadership-call-form": ["student"],
  "/site-evaluation": ["student", "instructor", "admin"],
  "/unified-shift-calendar": ["student", "instructor", "admin"],
  "/instructor": ["instructor"],
  "/instructor-dashboard": ["instructor"],
  "/instructor-my-lab-shifts": ["instructor"],
  "/instructor-shift-signup": ["instructor"],
  "/instructor-shift-calendar": ["instructor"],
  "/instructor-lab-form": ["instructor", "admin"],
  "/lab-session-scheduling": ["instructor", "admin"],
};

/** Sends people who aren't signed in to the login page, and everyone else to a page meant for them */
export function RequireRole({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user, isLoading } = useAuth();
  const path = location.toLowerCase().replace(/(.)\/+$/, "$1");

  if (path.startsWith("/evaluate/") || (PUBLIC_PAGES.includes(path) && path !== "/")) return <>{children}</>;
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }
  if (path === "/") return user ? <Redirect to={HOME_PAGES[user.role]} replace /> : <>{children}</>;
  if (!user) return <Redirect to="/" replace />;
  if (!(PAGE_ROLES[path] ?? ["admin"]).includes(user.role)) return <Redirect to={HOME_PAGES[user.role]} replace />;
  // The key starts the page over if another tab signs in as someone else
  return <Fragment key={user.id}>{children}</Fragment>;
}
