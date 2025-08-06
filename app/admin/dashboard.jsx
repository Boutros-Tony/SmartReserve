import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { addInitialServices } from "@/utils/serviceUtils";
import { useEffect } from "react";
import * as Notifications from "expo-notifications";
import { saveAdminNotificationToken } from "@/utils/notificationService";
import Constants from "expo-constants";
import { testNotification } from "@/utils/notificationService";
import { initializeDefaultDrinks } from "@/utils/drinkService";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function Dashboard() {
  const router = useRouter();
  const { user } = useAuth();

  const mainColor = useThemeColor({}, "mainColor");

  useEffect(() => {
    registerForPushNotifications();
    // Initialize default drinks on first load
    initializeDefaultDrinks();
  }, []);

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const { bookingId } = response.notification.request.content.data;
        if (bookingId) {
          // Navigate to the booking details
          router.push(`/admin/bookings/${bookingId}`);
        }
      }
    );

    return () => subscription.remove();
  }, []);

  const registerForPushNotifications = async () => {
    try {
      // Check if user exists
      if (!user?.uid) {
        return;
      }

      const { status } = await Notifications.getPermissionsAsync();
      let finalStatus = status;

      if (status !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== "granted") {
        console.log("Admin push notification permission denied");
        return;
      }

      const token = await Notifications.getExpoPushTokenAsync({
        projectId: Constants.expoConfig.extra.eas.projectId,
      });

      // Save the admin's notification token
      const result = await saveAdminNotificationToken(user.uid, token.data);
      if (result.success) {
        if (result.updated) {
          console.log("✅ Admin notification token updated");
        } else if (result.unchanged) {
          console.log("ℹ️ Admin notification token unchanged");
        }
      } else {
        console.error(
          "❌ Failed to save admin notification token:",
          result.error
        );
      }
    } catch (error) {
      console.error("Error registering for push notifications:", error);
    }
  };

  const dashboardItems = [
    {
      id: "bookings",
      title: "Manage Bookings",
      icon: "calendar-outline",
      onPress: () => router.push("/admin/bookings"),
    },
    {
      id: "notifications",
      title: "Send Notifications",
      icon: "notifications-outline",
      onPress: () => router.push("/admin/notifications"),
    },
    {
      id: "slider",
      title: "Slider Management",
      icon: "images-outline",
      onPress: () => router.push("/admin/slider"),
    },
    {
      id: "menu",
      title: "Menu Management",
      icon: "cafe-outline",
      onPress: () => router.push("/admin/menu"),
    },
    {
      id: "products",
      title: "Products Management",
      icon: "bag-outline",
      onPress: () => router.push("/admin/products"),
    },
    {
      id: "staff",
      title: "Staff Management",
      icon: "people-outline",
      onPress: () => router.push("/admin/staff"),
    },
    {
      id: "services",
      title: "Services",
      icon: "cut-outline",
      onPress: () => router.push("/admin/services"),
    },
    {
      id: "customers",
      title: "Customers",
      icon: "person-outline",
      onPress: () => router.push("/admin/customers"),
    },
    {
      id: "analytics",
      title: "Analytics",
      icon: "bar-chart-outline",
      onPress: () => router.push("/admin/analytics"),
    },
  ];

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
          <ThemedText style={styles.title}>Admin Dashboard</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content}>
          <View style={styles.grid}>
            {dashboardItems.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.gridItem}
                onPress={item.onPress}
              >
                <Ionicons name={item.icon} size={24} color={mainColor} />
                <ThemedText style={styles.itemTitle}>{item.title}</ThemedText>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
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
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },
  gridItem: {
    width: "47%",
    backgroundColor: "#F5F6F8",
    padding: 20,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  itemTitle: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center",
    color: "#000",
  },
});
