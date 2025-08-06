import { View, StyleSheet, Platform } from "react-native";
import { useRouter } from "expo-router";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { requestTrackingPermission } from "@/utils/permissions";

export default function Permissions() {
  const router = useRouter();

  const handleContinue = async () => {
    if (Platform.OS === "ios") {
      // Only request tracking on real iOS devices
      await requestTrackingPermission();
    }

    // Navigate to signup regardless of platform
    router.replace("/signup");
  };

  // Skip this screen entirely on Android
  if (Platform.OS === "android") {
    router.replace("/signup");
    return null;
  }

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" style={styles.title}>
        Help Us Improve Your Experience
      </ThemedText>

      <ThemedText style={styles.description}>
        We use tracking data to provide you with a better, more personalized
        experience and to improve our services.
        {Platform.OS === "ios" &&
          "\n\nThis will prompt for tracking permission on real iOS devices."}
      </ThemedText>

      <ThemedButton
        title="Continue"
        onPress={handleContinue}
        style={styles.button}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: "center",
  },
  title: {
    textAlign: "center",
    marginBottom: 20,
  },
  description: {
    textAlign: "center",
    marginBottom: 40,
    fontSize: 16,
    lineHeight: 24,
  },
  button: {
    marginTop: 20,
  },
});
