import {
  View,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  Alert,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { signOutUser } from "@/utils/auth";
import { clearOnboardingCompleted } from "@/utils/storage";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function Menu() {
  const router = useRouter();
  const { user, isGuest } = useAuth();

  const mainColor = useThemeColor({}, "mainColor");

  // Add admin check
  const isAdmin = user?.role === "admin";
  const isDevelopment = __DEV__;

  // Create base menu items - exclude profile for guest users
  const baseMenuItems = [
    // Only show profile for authenticated users
    ...(isGuest
      ? []
      : [
          {
            id: "profile",
            title: "Profile",
            icon: "person-outline",
            onPress: () => router.push("/profile"),
          },
        ]),

    {
      id: "refer",
      title: "Refer a Friend",
      icon: "people-outline",
      onPress: () => router.push("/refer-friend"),
    },

    {
      id: "services",
      title: "Services",
      icon: "cut-outline",
      onPress: () => router.push("/services"),
    },
    {
      id: "products",
      title: "Our products",
      icon: "bag-outline",
      onPress: () => router.push("/products"),
    },

    {
      id: "about",
      title: "About Salah Salameh",
      icon: "information-circle-outline",
      onPress: () => router.push("/about"),
    },
    // Development only: Reset onboarding
    ...(isDevelopment
      ? [
          {
            id: "reset-onboarding",
            title: "Reset Onboarding (Dev)",
            icon: "refresh-outline",
            onPress: () => handleResetOnboarding(),
            danger: false,
          },
        ]
      : []),
    // Show different logout options for guest vs authenticated users
    {
      id: "logout",
      title: isGuest ? "Sign In" : "Logout",
      icon: isGuest ? "log-in-outline" : "log-out-outline",
      onPress: () => (isGuest ? handleSignIn() : handleLogout()),
      danger: !isGuest,
    },
  ];

  // Add dashboard for admin users
  const menuItems = isAdmin
    ? [
        {
          id: "dashboard",
          title: "Dashboard",
          icon: "grid-outline",
          onPress: () => router.push("/admin/dashboard"),
          highlight: true, // Optional: highlight the dashboard button
        },
        ...baseMenuItems,
      ]
    : baseMenuItems;

  const renderMenuItem = (item) => (
    <TouchableOpacity
      key={item.id}
      style={[
        styles.menuItem,
        { borderColor: item.danger ? "#DC2626" : mainColor },
        item.highlight && styles.highlightedItem,
        item.danger && styles.dangerItem,
      ]}
      onPress={item.onPress}
    >
      <Ionicons
        name={item.icon}
        size={24}
        color={item.danger ? "#DC2626" : mainColor}
        style={styles.icon}
      />
      <ThemedText
        style={[
          styles.menuText,
          item.danger && styles.dangerText,
          item.highlight && [styles.highlightText, { color: mainColor }],
        ]}
      >
        {item.title}
      </ThemedText>
    </TouchableOpacity>
  );

  const handleLogout = async () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          try {
            const result = await signOutUser();
            if (result.success) {
              router.replace("/signup");
            } else {
              Alert.alert("Error", "Failed to logout. Please try again.");
            }
          } catch (error) {
            console.error("Logout error:", error);
            Alert.alert("Error", "An error occurred while logging out.");
          }
        },
      },
    ]);
  };

  const handleResetOnboarding = async () => {
    Alert.alert(
      "Reset Onboarding",
      "This will reset onboarding state for testing. You'll see the onboarding slides on next app launch.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Reset",
          onPress: async () => {
            try {
              await clearOnboardingCompleted();
              Alert.alert(
                "Success",
                "Onboarding state has been reset. Restart the app to see onboarding again."
              );
            } catch (error) {
              console.error("Reset onboarding error:", error);
              Alert.alert("Error", "Failed to reset onboarding state.");
            }
          },
        },
      ]
    );
  };

  const handleSignIn = () => {
    // Navigate guest users to signup/signin
    router.push("/signup");
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        Platform.OS === "android" && { paddingTop: StatusBar.currentHeight },
      ]}
    >
      <ScrollView style={styles.container}>
        <View style={styles.menuGrid}>{menuItems.map(renderMenuItem)}</View>
      </ScrollView>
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
    padding: 20,
  },
  menuGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 5,
  },
  menuItem: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    padding: 20,
    paddingVertical: 10,
    borderRadius: 16,
    marginBottom: 12,
    alignItems: "flex-start",
    justifyContent: "space-between",
    elevation: 2,
    borderWidth: 1,
  },
  icon: {
    marginBottom: 35,
  },
  highlightedItem: {
    backgroundColor: "#F0F7FF",
  },
  dangerItem: {
    // Border color handled dynamically
  },
  menuText: {
    marginTop: 4,
    fontSize: 12,
    textAlign: "left",
    color: "black",
    fontWeight: "500",
  },
  highlightText: {
    fontWeight: "600",
  },
  dangerText: {
    color: "#DC2626",
  },
});
