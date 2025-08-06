import { Stack } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";

export default function NewBookingLayout() {
  const { user } = useAuth();

  // Protect all admin booking routes
  if (!user?.role === "admin") {
    router.replace("/(tabs)");
    return null;
  }

  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}
