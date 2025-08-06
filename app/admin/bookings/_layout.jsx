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
      <Stack.Screen name="select-customer" options={{ headerShown: false }} />
      <Stack.Screen name="select-service" options={{ headerShown: false }} />
      <Stack.Screen name="select-staff" options={{ headerShown: false }} />
      <Stack.Screen name="select-datetime" options={{ headerShown: false }} />
      <Stack.Screen name="add-customer" options={{ headerShown: false }} />
      <Stack.Screen name="review" options={{ headerShown: false }} />
      <Stack.Screen name="[bookingId]" options={{ headerShown: false }} />
    </Stack>
  );
}
