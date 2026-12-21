import { useState } from "react";
import { RecapLogo } from "@/components/recap-logo";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowRight, ClipboardCheck, Eye, EyeOff, FileText, GraduationCap, LockKeyhole, UserRound } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, errorMessage } from "@/lib/queryClient";
import { useAuth } from "@/contexts/AuthContext";

export default function LoginPortal() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [credentials, setCredentials] = useState({
    username: '',
    password: ''
  });

  const loginMutation = useMutation({
    mutationFn: async (data: { username: string; password: string }) => {
      const res = await apiRequest('POST', '/api/auth/login', data);
      return res.json();
    },
    onSuccess: (data: any) => {
      toast({
        title: "Login Successful",
        description: `Welcome back, ${data.user?.name || credentials.username}!`,
      });
      
      // RequireRole then moves them from the login page to their own dashboard
      login(data.user);
    },
    onError: (error: any) => {
      toast({
        title: "Login Failed",
        description: errorMessage(error),
        variant: "destructive",
      });
    },
  });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (credentials.username && credentials.password) {
      loginMutation.mutate(credentials);
    }
  };

  const handleForgotPassword = () => {
    toast({
      title: "Forgot Password",
      description: "Please contact your program administrator for password reset.",
    });
  };

  return (
    <div className="min-h-screen bg-slate-800 flex flex-col">
      <main className="flex-1 mx-auto grid w-full max-w-6xl items-center gap-12 px-6 py-10 lg:grid-cols-2 lg:gap-20">
        {/* Brand and pitch */}
        <div className="text-center lg:text-left">
          <h1><RecapLogo className="mx-auto w-64 max-w-full sm:w-80 lg:mx-0" /></h1>
          <p className="mt-6 text-xl font-semibold text-white sm:text-2xl">
            <span className="sm:block">The EMS student tracking application</span>{" "}
            <span className="sm:block">built for Georgia EMS programs</span>
          </p>
          <ul className="mt-8 hidden space-y-4 lg:block">
            {[
              { icon: ClipboardCheck, text: "Progress measured against the Georgia OEMS state forms" },
              { icon: FileText, text: "PCRs, preceptor evaluations and skills in one record" },
              { icon: GraduationCap, text: "Built by Georgia EMS instructors" },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-slate-300">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-700 text-blue-300">
                  <Icon className="h-4 w-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        {/* Sign in */}
        <div className="mx-auto w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5">
          <div className="h-1.5 bg-gradient-to-r from-red-600 via-red-500 to-blue-600" />
          <div className="p-8 sm:p-10">
            <h2 className="text-2xl font-bold text-slate-900">Welcome back</h2>
            <p className="mt-1 text-sm text-slate-500">Sign in to your RECAP account.</p>

            <form onSubmit={handleLogin} className="mt-8 space-y-5">
              <div className="space-y-2">
                <Label htmlFor="username" className="font-medium text-slate-700">Username</Label>
                <div className="relative">
                  <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="username"
                    type="text"
                    autoComplete="username"
                    value={credentials.username}
                    onChange={(e) => setCredentials(prev => ({ ...prev, username: e.target.value }))}
                    required
                    disabled={loginMutation.isPending}
                    className="h-12 pl-10 text-base"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="font-medium text-slate-700">Password</Label>
                  <button type="button" onClick={handleForgotPassword} disabled={loginMutation.isPending}
                    className="text-sm font-medium text-blue-600 hover:text-blue-800">
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={credentials.password}
                    onChange={(e) => setCredentials(prev => ({ ...prev, password: e.target.value }))}
                    required
                    disabled={loginMutation.isPending}
                    className="h-12 pl-10 pr-12 text-base"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 h-8 w-8 -translate-y-1/2"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={loginMutation.isPending}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4 text-slate-500" /> : <Eye className="h-4 w-4 text-slate-500" />}
                  </Button>
                </div>
              </div>

              <Button
                type="submit"
                className="h-12 w-full bg-blue-600 text-base font-semibold hover:bg-blue-700"
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Signing in...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">Sign In <ArrowRight className="h-4 w-4" /></span>
                )}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              Students and instructors get their login from their program.
            </p>
          </div>
          <div className="border-t bg-slate-50 px-8 py-4 text-center text-sm text-slate-600 sm:px-10">
            New program?{" "}
            <button type="button" onClick={() => setLocation('/program-registration')}
              className="font-semibold text-blue-600 hover:text-blue-800">
              Register your program →
            </button>
          </div>
        </div>
      </main>

      <footer className="pb-6 text-center text-slate-400">
        <p className="text-xs uppercase tracking-widest">Record of EMS Clinical and Performance</p>
      </footer>
    </div>
  );
}
