import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LogIn, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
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

  // TODO: Implement backend authentication API endpoint at /api/auth/login
  // TODO: Backend should return user object with role field (student/instructor/admin)
  const loginMutation = useMutation({
    mutationFn: async (data: { username: string; password: string }) => {
      const res = await apiRequest('POST', '/api/auth/login', data);
      return res.json();
    },
    onSuccess: (data: any) => {
      // Backend returns user data with role field
      const userRole = data.user?.role || data.role; // Expected: 'student', 'instructor', or 'admin'
      
      toast({
        title: "Login Successful",
        description: `Welcome back, ${data.user?.name || credentials.username}!`,
      });
      
      // Store user authentication state using context
      login(data.user, data.token);
      
      // Route based on user role from backend response
      const roleRoutes: { [key: string]: string } = {
        'student': '/student-dashboard',
        'instructor': '/instructor-dashboard', 
        'admin': '/admin-dashboard'
      };
      
      const destination = roleRoutes[userRole] || '/dashboard';
      setLocation(destination);
    },
    onError: (error: any) => {
      toast({
        title: "Login Failed",
        description: error.message,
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
    // TODO: Implement forgot password functionality
    toast({
      title: "Forgot Password",
      description: "Please contact your program administrator for password reset.",
    });
  };

  return (
    <div className="min-h-screen bg-slate-800 flex items-center justify-center p-6">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Welcome to RECAP</h1>
          <p className="text-lg text-slate-300">
            Record of EMS Clinical and Performance
          </p>
        </div>

        {/* Single Login Card */}
        <Card className="shadow-xl border-0">
          <CardHeader className="text-center pb-6">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <LogIn className="w-8 h-8 text-blue-600" />
            </div>
            <CardTitle className="text-2xl text-slate-900">Sign In</CardTitle>
            <CardDescription className="text-gray-600">
              Enter your credentials to access your training portal
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-slate-700 font-medium">
                  Username or Email
                </Label>
                <Input
                  id="username"
                  type="text"
                  placeholder="Enter your username or email"
                  value={credentials.username}
                  onChange={(e) => setCredentials(prev => ({ ...prev, username: e.target.value }))}
                  required
                  disabled={loginMutation.isPending}
                  className="h-12 text-base"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-700 font-medium">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={credentials.password}
                    onChange={(e) => setCredentials(prev => ({ ...prev, password: e.target.value }))}
                    required
                    disabled={loginMutation.isPending}
                    className="h-12 text-base pr-12"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 h-8 w-8"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={loginMutation.isPending}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-gray-500" />
                    ) : (
                      <Eye className="h-4 w-4 text-gray-500" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <Button
                  type="button"
                  variant="link"
                  className="text-blue-600 hover:text-blue-800 p-0 h-auto text-sm"
                  onClick={handleForgotPassword}
                  disabled={loginMutation.isPending}
                >
                  Forgot Password?
                </Button>
              </div>

              <Button
                type="submit"
                className="w-full h-12 text-base bg-blue-600 hover:bg-blue-700 font-medium"
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Signing In...</span>
                  </div>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>

            {/* Help Text */}
            <div className="mt-6 p-4 bg-slate-50 rounded-lg">
              <p className="text-sm text-gray-600 text-center mb-3">
                <strong>Need Help Getting Started?</strong>
              </p>
              <div className="space-y-2 text-xs text-gray-600">
                <p><strong>Students:</strong> Contact your program instructor for login credentials</p>
                <p><strong>Instructors:</strong> Contact your program administrator for account setup</p>
                <p><strong>Administrators:</strong> Need to set up a new program? 
                  <Button
                    variant="link"
                    className="text-blue-600 hover:text-blue-800 p-0 h-auto text-xs ml-1"
                    onClick={() => setLocation('/program-registration')}
                  >
                    Register here →
                  </Button>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-8 text-slate-400">
          <p className="text-sm">
            Emergency Medical Services Clinical and Lab Tracking System
          </p>
        </div>
      </div>
    </div>
  );
}