import React, { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { apiRequest, onSignedOut, queryClient } from '@/lib/queryClient';

export interface User {
  id: string;
  username: string;
  name: string;
  email?: string;
  role: 'student' | 'instructor' | 'admin';
  firstName?: string;
  lastName?: string;
  institution?: string;
  studentLevel?: string;
}

interface AuthContextType {
  user: User | null;
  login: (userData: User) => void;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

/** Keeps track of who is signed in. The server decides that from a cookie; this only asks and remembers the answer. */
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const currentId = useRef<string | null>(null);
  // Raised on every sign-in and sign-out, so a slower check that started before one can't undo it
  const changes = useRef(0);

  // Everything already loaded belongs to the last person, so it goes when the person changes.
  // With nobody before them there is nothing to remove, and a public page may be waiting on what it just asked for.
  const change = useCallback((next: User | null) => {
    changes.current += 1;
    if (currentId.current && next?.id !== currentId.current) queryClient.clear();
    currentId.current = next?.id ?? null;
    setUser(next);
  }, []);

  const check = useCallback(async () => {
    const startedAt = changes.current;
    try {
      const res = await fetch('/api/auth/me');
      if (!res.ok) return; // the server is having trouble, which doesn't mean they are signed out
      const { user: current } = await res.json();
      if (startedAt === changes.current && (current?.id ?? null) !== currentId.current) change(current);
    } catch {
      // Offline: keep what is on screen
    } finally {
      setIsLoading(false);
    }
  }, [change]);

  useEffect(() => {
    // Left over from before logins were kept in a cookie
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    check();
    // Another tab may have signed out or signed in as someone else
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', onVisible);
    const stopListening = onSignedOut(check);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      stopListening();
    };
  }, [check]);

  const logout = async () => {
    await apiRequest('POST', '/api/auth/logout');
    change(null);
  };

  const value: AuthContextType = {
    user,
    login: change,
    logout,
    isAuthenticated: !!user,
    isLoading,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
