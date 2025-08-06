import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "expo-router";

export function RequireAuth({ children }) {
  const { user, loading, isGuest } = useAuth();
  const router = useRouter();

  // Don't show loading screen - splash screen handles this
  if (loading) {
    return null;
  }

  // Allow authenticated users and guest users
  if (!user && !isGuest) {
    router.replace("/signin");
    return null;
  }

  return children;
}
