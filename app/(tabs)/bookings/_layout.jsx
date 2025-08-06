import { RequireAuth } from "@/components/RequireAuth";
import { Stack } from "expo-router";

export default function BookingLayout() {
  return (
    <RequireAuth>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen
          name="index"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="select-service"
          options={{
            headerShown: false,
            gestureEnabled: false, // Prevent swipe back
          }}
        />
        <Stack.Screen
          name="select-staff"
          options={{
            headerShown: false,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="select-date"
          options={{
            headerShown: false,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="review"
          options={{
            headerShown: false,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="confirmation"
          options={{
            headerShown: false,
            gestureEnabled: false,
          }}
        />
      </Stack>
    </RequireAuth>
  );
}
