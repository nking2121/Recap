import { Router, type Request, type RequestHandler } from "express";
import { storage } from "./storage";
import { loadUser } from "./auth";

/**
 * Who may use each /api address. This is the only place that decides it by role.
 * Anything not listed here is for admins only, so a new route is locked until it is opened up on purpose.
 */
type Rule = (req: Request) => boolean | Promise<boolean>;

const isAdmin: Rule = req => req.user?.role === "admin";
const everyone: Rule = () => true;
const signedIn: Rule = req => !!req.user;
const staff: Rule = req => req.user?.role === "admin" || req.user?.role === "instructor";
const instructor: Rule = req => req.user?.role === "instructor";

/** Admins, or the student the record belongs to */
const ownStudent = (studentIdOf: (req: Request) => unknown): Rule => async req =>
  isAdmin(req) || (req.user?.role === "student" && (await studentIdOf(req)) === req.user.id);

const ownParam = ownStudent(req => req.params.studentId);
const ownQuery = ownStudent(req => req.query.studentId);
const ownBody = ownStudent(req => req.body?.studentId);
const ownSignup = ownStudent(async req => (await storage.getScheduledShift(req.params.id))?.studentId);
const ownPcr = ownStudent(async req => (await storage.getPatientCareReport(req.params.id))?.studentId);
const ownIsolatedSkill = ownStudent(async req => (await storage.getIsolatedSkillsReportById(req.params.id))?.studentId);
const ownGemsisReport = ownStudent(async req => (await storage.getGemsisReport(req.params.id))?.studentId);

const allow = (rule: Rule): RequestHandler => async (req, res, next) => {
  try {
    // next("router") skips the remaining rules and goes on to the route itself
    if (await rule(req)) return next("router");
    if (!req.user) return res.status(401).json({ message: "Please sign in to continue" });
    res.status(403).json({ message: "Your login doesn't have access to this" });
  } catch (error) {
    console.error("Access check failed:", error);
    res.status(500).json({ message: "Your access could not be checked. Please try again." });
  }
};

export const accessRules = Router();
accessRules.use(loadUser);

// No login: signing in, invited students registering, and preceptors, whose link is their key
accessRules.get("/health", allow(everyone));
accessRules.get("/auth/me", allow(everyone));
accessRules.post("/auth/login", allow(everyone));
accessRules.post("/auth/logout", allow(everyone));
accessRules.post("/students/register", allow(everyone));
accessRules.post("/program-registration", allow(everyone));
accessRules.get("/evaluation-links/:token", allow(everyone));
accessRules.post("/evaluation-links/:token", allow(everyone));

// Settings and requirements everyone's pages need to read
for (const path of ["/pcr-settings", "/isolated-skills-settings", "/lab-assessment-settings", "/state-form",
  "/cohorts/:cohortId/requirements", "/skill-steps/:skillName/:certificationLevel/:category"]) {
  accessRules.get(path, allow(signedIn));
}

// The shift calendar. Who is on each shift is admin only.
for (const path of ["/shifts", "/shifts/available", "/unified-shifts"]) {
  accessRules.get(path, allow(signedIn));
}
accessRules.get("/shifts/:id", allow(signedIn));

// A student's own records
for (const path of ["/cohort-students/student/:studentId", "/current-enrollments/student/:studentId",
  "/shifts/student/:studentId", "/pcr-completions/student/:studentId"]) {
  accessRules.get(path, allow(ownParam));
}
for (const list of ["progress", "rankings", "completions", "signup-windows", "lab-assessments", "preceptor-evaluations", "scheduled-shifts",
  "lab-completions", "patient-care-reports", "isolated-skills-reports", "pcr-requirement-completions", "pcr-feedback"]) {
  accessRules.get(`/students/:studentId/${list}`, allow(ownParam));
}
accessRules.post("/shifts/:shiftId/signup", allow(ownBody));
accessRules.delete("/shifts/:shiftId/students/:studentId", allow(ownParam));
accessRules.post("/scheduled-shifts/:id/evaluation-link", allow(ownSignup));
// Students can lock their documentation as finished; only an admin can unlock or reopen it
accessRules.patch("/scheduled-shifts/:id/lock", allow(async req => isAdmin(req) || (req.body?.locked === true && await ownSignup(req))));

accessRules.get("/pcrs/:shiftId", allow(ownQuery));
accessRules.post("/patient-care-reports", allow(ownBody));
accessRules.get("/patient-care-reports/:id", allow(ownPcr));
accessRules.patch("/patient-care-reports/:id", allow(ownPcr));
accessRules.post("/patient-care-reports/:id/review-seen", allow(ownPcr));
accessRules.get("/isolated-skills-reports/report/:id", allow(ownIsolatedSkill));
accessRules.get("/isolated-skills-reports/:shiftId", allow(ownQuery));
accessRules.post("/isolated-skills-reports", allow(ownBody));
accessRules.patch("/isolated-skills-reports/:id", allow(ownIsolatedSkill));
accessRules.post("/scheduled-shifts/:id/leadership-link", allow(ownSignup));
accessRules.get("/scheduled-shifts/:id/leadership-evaluations", allow(ownSignup));
accessRules.get("/leadership-links/:token", allow(everyone));
accessRules.post("/leadership-links/:token", allow(everyone));
accessRules.post("/site-evaluations", allow(signedIn));

// The route only lists a student's own files
// GEMSIS report PDFs: students upload and see their own; reviewing is for admins
accessRules.get("/gemsis-reports", allow(req => req.user?.role === "student" || isAdmin(req)));
accessRules.post("/gemsis-reports", allow(req => req.user?.role === "student"));
accessRules.get("/gemsis-reports/:id/file", allow(ownGemsisReport));
accessRules.delete("/gemsis-reports/:id", allow(ownGemsisReport));
accessRules.post("/objects/upload", allow(signedIn));
accessRules.put("/ekg-images", allow(signedIn));

// Labs: instructors and admins schedule them. The routes check who is teaching each one.
accessRules.get("/users", allow(staff)); // instructors are only sent the list of instructors
accessRules.get("/cohorts", allow(staff));
accessRules.get("/lab-sessions", allow(staff));
accessRules.post("/lab-sessions/:sessionId/instructor-signup", allow(instructor));
accessRules.delete("/lab-sessions/:sessionId/instructor-signup", allow(instructor));
accessRules.get("/lab-sessions/:id/evaluations", allow(signedIn));
accessRules.post("/lab-sessions/:id/evaluations", allow(async req => instructor(req) || (req.user?.role === "student" && await ownBody(req))));
accessRules.post("/lab-sessions/:id/evaluations/:evaluationId/review", allow(instructor));
accessRules.delete("/lab-sessions/:id/evaluations/:evaluationId", allow(staff));
accessRules.get("/instructor/recent-evaluations", allow(instructor));

accessRules.use(allow(isAdmin));
