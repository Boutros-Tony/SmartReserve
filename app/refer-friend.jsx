import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
  Clipboard,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function ReferFriend() {
  const router = useRouter();
  const { user } = useAuth();
  const mainColor = useThemeColor({}, "mainColor");

  // App store links
  const appStoreLinks = {
    ios: "https://apps.apple.com/lb/app/salah-salameh/id6747199769",
    android:
      "https://play.google.com/store/apps/details?id=com.salahsalameh.app",
    universal: "https://salahsalameh.com/download", // Landing page that detects device
  };

  // Simple share message with both store links
  const shareMessage = `🎉 Check out Salah Salameh Salon app! 

Get the best haircut and grooming services with our professional team.

📱 Download the app:

🍎 iPhone: ${appStoreLinks.ios}

🤖 Android: ${appStoreLinks.android}

✨ Book your appointment and experience premium salon services!`;

  const copyiOSLink = async () => {
    try {
      Clipboard.setString(appStoreLinks.ios);
      Alert.alert("Copied!", "iPhone App Store link copied to clipboard");
    } catch (error) {
      console.error("Error copying iOS link:", error);
      Alert.alert("Error", "Failed to copy iOS link");
    }
  };

  const copyAndroidLink = async () => {
    try {
      Clipboard.setString(appStoreLinks.android);
      Alert.alert("Copied!", "Android Play Store link copied to clipboard");
    } catch (error) {
      console.error("Error copying Android link:", error);
      Alert.alert("Error", "Failed to copy Android link");
    }
  };

  const shareApp = async () => {
    try {
      const result = await Share.share({
        message: shareMessage,
        title: "Download Salah Salameh Salon App",
      });

      if (result.action === Share.sharedAction) {
        if (result.activityType) {
          console.log("Shared with activity type: ", result.activityType);
        } else {
          console.log("Shared successfully");
        }
      } else if (result.action === Share.dismissedAction) {
        console.log("Share dismissed");
      }
    } catch (error) {
      console.error("Error sharing:", error);
      Alert.alert("Error", "Failed to share app");
    }
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        Platform.OS === "android" && { paddingTop: StatusBar.currentHeight },
      ]}
    >
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={mainColor} />
          </TouchableOpacity>
          <ThemedText style={styles.title}>Refer a Friend</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content}>
          <View style={styles.heroSection}>
            <View style={styles.iconContainer}>
              <Ionicons name="share-social" size={60} color={mainColor} />
            </View>
            <ThemedText style={styles.heroTitle}>Share Our App</ThemedText>
            <ThemedText style={styles.heroSubtitle}>
              Help your friends discover Salah Salameh Salon! Share our app and
              let them experience premium salon services.
            </ThemedText>
          </View>

          <View style={styles.appLinksSection}>
            <ThemedText style={styles.sectionTitle}>
              App Download Links
            </ThemedText>

            <View style={styles.linkCard}>
              <View style={styles.linkRow}>
                <Ionicons name="logo-apple" size={24} color="#000000" />
                <View style={styles.linkInfo}>
                  <ThemedText style={styles.linkTitle}>iPhone</ThemedText>
                  <ThemedText style={styles.linkUrl} numberOfLines={1}>
                    App Store
                  </ThemedText>
                </View>
                <TouchableOpacity
                  style={[styles.copyButton, { backgroundColor: mainColor }]}
                  onPress={copyiOSLink}
                >
                  <Ionicons name="copy" size={16} color="white" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.linkCard}>
              <View style={styles.linkRow}>
                <Ionicons
                  name="logo-google-playstore"
                  size={24}
                  color="#34A853"
                />
                <View style={styles.linkInfo}>
                  <ThemedText style={styles.linkTitle}>Android</ThemedText>
                  <ThemedText style={styles.linkUrl} numberOfLines={1}>
                    Google Play Store
                  </ThemedText>
                </View>
                <TouchableOpacity
                  style={[styles.copyButton, { backgroundColor: mainColor }]}
                  onPress={copyAndroidLink}
                >
                  <Ionicons name="copy" size={16} color="white" />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={styles.instructionsSection}>
            <ThemedText style={styles.sectionTitle}>How to Share</ThemedText>
            <View style={styles.instructionsList}>
              <View style={styles.instructionItem}>
                <View style={styles.stepNumber}>
                  <ThemedText style={styles.stepText}>1</ThemedText>
                </View>
                <ThemedText style={styles.instructionText}>
                  Tap "Refer a Friend" button below
                </ThemedText>
              </View>
              <View style={styles.instructionItem}>
                <View style={styles.stepNumber}>
                  <ThemedText style={styles.stepText}>2</ThemedText>
                </View>
                <ThemedText style={styles.instructionText}>
                  Choose how to share (WhatsApp, SMS, Email, etc.)
                </ThemedText>
              </View>
              <View style={styles.instructionItem}>
                <View style={styles.stepNumber}>
                  <ThemedText style={styles.stepText}>3</ThemedText>
                </View>
                <ThemedText style={styles.instructionText}>
                  Your friend gets both iPhone and Android links
                </ThemedText>
              </View>
            </View>
          </View>

          {/* Bottom spacer to create scrollable space above footer */}
          <View style={styles.bottomSpacer} />
        </ScrollView>

        <View style={styles.footer}>
          <ThemedButton
            title="Refer a Friend"
            onPress={shareApp}
            style={{ backgroundColor: mainColor }}
          />
        </View>
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  heroSection: {
    alignItems: "center",
    marginBottom: 32,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#F0F9FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 12,
    textAlign: "center",
    color: "#1F2937",
  },
  heroSubtitle: {
    fontSize: 16,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 24,
  },
  appLinksSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
    color: "#1F2937",
  },
  linkCard: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 16,
    marginBottom: 16,
  },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  linkInfo: {
    flex: 1,
    marginLeft: 12,
  },
  linkTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
    color: "#1F2937",
  },
  linkUrl: {
    fontSize: 14,
    color: "#6B7280",
    lineHeight: 20,
  },
  instructionsSection: {
    marginBottom: 24,
  },
  instructionsList: {
    gap: 16,
  },
  instructionItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#F9FAFB",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  stepText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1F2937",
  },
  instructionText: {
    fontSize: 16,
    color: "#6B7280",
    lineHeight: 22,
    flex: 1, // Take remaining space
    paddingRight: 8, // Add right padding to prevent touching border
  },
  copyButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  bottomSpacer: {
    height: 30, // Creates scrollable space above footer
  },
});
