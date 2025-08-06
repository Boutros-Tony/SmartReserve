import { Stack } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";

export default function AdminLayout() {
  const { user } = useAuth();

  // Protect all admin routes
  if (!user?.role === "admin") {
    router.replace("/(tabs)");
    return null;
  }

  return (
    <Stack>
      <Stack.Screen name="dashboard" options={{ headerShown: false }} />
      <Stack.Screen name="bookings" options={{ headerShown: false }} />
      <Stack.Screen name="slider" options={{ headerShown: false }} />
      <Stack.Screen
        name="upload-slider-images"
        options={{ headerShown: false }}
      />
      <Stack.Screen name="staff" options={{ headerShown: false }} />
      <Stack.Screen name="customers" options={{ headerShown: false }} />
      <Stack.Screen name="services" options={{ headerShown: false }} />
      <Stack.Screen name="analytics" options={{ headerShown: false }} />
      <Stack.Screen name="menu" options={{ headerShown: false }} />
      <Stack.Screen name="products" options={{ headerShown: false }} />

      <Stack.Screen name="notifications" options={{ headerShown: false }} />
    </Stack>
  );
}
