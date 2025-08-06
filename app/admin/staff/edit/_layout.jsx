import { Stack } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";

export default function CustomersLayout() {
  const { user } = useAuth();

  // Protect all customer routes
  if (!user?.role === "admin") {
    router.replace("/(tabs)");
    return null;
  }

  return (
    <Stack>
      <Stack.Screen name="[id]" options={{ headerShown: false }} />
    </Stack>
  );
}
