import { Stack } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "expo-router";

export default function EditServiceLayout() {
  const { user } = useAuth();
  const router = useRouter();

  // Protect edit routes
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
