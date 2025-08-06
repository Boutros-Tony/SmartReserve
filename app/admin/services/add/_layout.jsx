import { Stack } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "expo-router";

export default function AddServiceLayout() {
  const { user } = useAuth();
  const router = useRouter();

  // Protect add routes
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
