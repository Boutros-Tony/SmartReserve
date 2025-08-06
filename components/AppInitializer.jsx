import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { getOnboardingCompleted } from "@/utils/storage";

export function AppInitializer() {
  const { user, loading: authLoading, isGuest } = useAuth();
  const router = useRouter();
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const initializeApp = async () => {
      // Wait for auth to load
      if (authLoading) return;

      try {
        // Check if onboarding was completed
        const onboardingCompleted = await getOnboardingCompleted();

        console.log("App initialization:", {
          user: !!user,
          userUid: user?.uid,
          isGuest,
          onboardingCompleted,
          authLoading,
        });

        if (!onboardingCompleted) {
          // Show onboarding for first-time users
          console.log("Navigating to onboarding");
          router.replace("/onboarding");
        } else if (user) {
          // User is authenticated, go to main app
          console.log("User authenticated, navigating to home");
          router.replace("/(tabs)/home");
        } else if (isGuest) {
          // User is in guest mode, go to main app
          console.log("Guest mode, navigating to home");
          router.replace("/(tabs)/home");
        } else {
          // User not authenticated and not guest, go to signup
          console.log("User not authenticated, navigating to signup");
          router.replace("/signup");
        }
      } catch (error) {
        console.error("Error during app initialization:", error);
        // Fallback to onboarding on error
        router.replace("/onboarding");
      } finally {
        setIsInitializing(false);
      }
    };

    initializeApp();
  }, [user, authLoading, isGuest, router]);

  // Don't show loading screen - splash screen handles this
  // Just return null and let the router handle navigation
  return null;
}
