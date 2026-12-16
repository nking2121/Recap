import { QueryCache, QueryClient, QueryFunction } from "@tanstack/react-query";

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL ?? "";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

/** The server's own wording from a failed apiRequest, without the status code and JSON around it */
export function errorMessage(error: Error): string {
  const body = error.message.replace(/^\d{3}: /, "");
  try {
    return JSON.parse(body).message ?? body;
  } catch {
    return body;
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  try {
    const res = await fetch(`${API_BASE_URL}${url}`, {
      method,
      headers: data ? { "Content-Type": "application/json" } : {},
      body: data ? JSON.stringify(data) : undefined,
      credentials: "include",
    });

    await throwIfResNotOk(res);
    return res;
  } catch (error) {
    console.error(`API request failed for ${method} ${url}:`, error);
    throw error;
  }
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey, signal }) => {
    try {
      const res = await fetch(`${API_BASE_URL}${queryKey.join("/") as string}`, {
        credentials: "include",
        signal, // Pass abort signal to prevent dangling requests
      });

      if (unauthorizedBehavior === "returnNull" && res.status === 401) {
        return null as any;
      }

      await throwIfResNotOk(res);
      const data = await res.json();
      
      // Ensure response is fully processed before potential cleanup
      return await new Promise((resolve) => {
        // Use setTimeout to ensure the response is processed in the next tick
        setTimeout(() => resolve(data), 0);
      });
    } catch (error) {
      // Handle aborted requests gracefully
      if (error instanceof Error && error.name === 'AbortError') {
        console.log('Request was aborted');
        throw error;
      }
      console.error('Query function error:', error);
      throw error;
    }
  };

const signedOutListeners = new Set<() => void>();

/** Calls back when the server says nobody is signed in, such as when a login has expired */
export function onSignedOut(listener: () => void): () => void {
  signedOutListeners.add(listener);
  return () => { signedOutListeners.delete(listener); };
}

export const queryClient = new QueryClient({
  // Only when loading a page: a form that can't be saved stays open, so nothing typed into it is lost
  queryCache: new QueryCache({
    onError: (error) => {
      if (error instanceof Error && error.message.startsWith("401:")) signedOutListeners.forEach(listener => listener());
    },
  }),
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
      onError: (error: Error) => {
        console.error("Mutation error:", error);
      },
    },
  },
});
