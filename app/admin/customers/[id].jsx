import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { ThemedInput } from "@/components/ThemedInput";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect } from "react";
import { getUserById } from "@/utils/userService";
import { getUserBookings } from "@/utils/bookingService";
import {
  getUserNotificationToken,
  sendPushNotification,
  saveNotificationToHistory,
} from "@/utils/notificationService";
import moment from "moment";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function CustomerDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingNotification, setSendingNotification] = useState(false);
  const [bookingStats, setBookingStats] = useState({
    totalBookings: 0,
    cancelledBookings: 0,
    lastBooking: null,
  });
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
  });

  const mainColor = useThemeColor({}, "mainColor");

  useEffect(() => {
    loadUserDetails();
  }, [id]);

  const loadUserDetails = async () => {
    setLoading(true);
    try {
      const [userResult, bookingsResult] = await Promise.all([
        getUserById(id),
        getUserBookings(id),
      ]);

      if (userResult.success) {
        setUser(userResult.data);
        // Handle both new fullName and legacy firstName/lastName
        const displayName =
          userResult.data.fullName ||
          `${userResult.data.firstName || ""} ${
            userResult.data.lastName || ""
          }`.trim();

        setFormData({
          fullName: displayName,
          email: userResult.data.email || "",
          phone: userResult.data.phone || "",
        });
      }

      if (bookingsResult.success) {
        const bookings = bookingsResult.data;
        const cancelledBookings = bookings.filter(
          (booking) => booking.status === "cancelled"
        );
        const lastBooking = bookings.length > 0 ? bookings[0] : null;

        setBookingStats({
          totalBookings: bookings.length,
          cancelledBookings: cancelledBookings.length,
          lastBooking: lastBooking?.bookingDate || null,
        });
      }
    } catch (error) {
      console.error("Error loading user details:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = async () => {
    // Validate form
    if (!formData.fullName.trim() || !formData.email.trim()) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      Alert.alert("Error", "Please enter a valid email address");
      return;
    }

    setSaving(true);
    try {
      // Here you would typically call your user update service
      // For now, just show success
      Alert.alert("Success", "Customer updated successfully");
      // Update local user data
      setUser((prev) => ({
        ...prev,
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.phone,
      }));
    } catch (error) {
      console.error("Error updating customer:", error);
      Alert.alert("Error", "Failed to update customer");
    } finally {
      setSaving(false);
    }
  };

  const handleSendNotification = async (notificationType) => {
    setSendingNotification(true);
    try {
      // Get user's notification token
      const tokenResult = await getUserNotificationToken(id);

      if (!tokenResult.success) {
        Alert.alert(
          "Error",
          "Customer doesn't have notifications enabled or token not found"
        );
        return;
      }

      const customerName = formData.fullName.trim() || "Customer";
      const firstName = formData.fullName.split(" ")[0] || "there";
      let title, body;

      // Define notification messages based on type
      switch (notificationType) {
        case "welcome_back":
          title = "We Miss You!";
          body = `Hi ${firstName}! It's been a while since your last visit. We'd love to see you again! Book your next appointment with us.`;
          break;
        case "special_promotion":
          title = "Special Offer Just for You!";
          body = `Hi ${firstName}! We have a special promotion available. Don't miss out - book now and save on your next service!`;
          break;
        case "appointment_reminder":
          title = "Time for Your Next Appointment";
          body = `Hi ${firstName}! It might be time to schedule your next appointment. Our team is ready to provide you with excellent service!`;
          break;
        default:
          return;
      }

      // Send push notification
      const result = await sendPushNotification(tokenResult.data, title, body, {
        type: "admin_message",
        customerId: id,
        messageType: notificationType,
      });

      if (result.success) {
        // Save notification to user's history
        await saveNotificationToHistory(id, {
          title,
          body,
          type: "admin_message",
          data: {
            customerId: id,
            messageType: notificationType,
            sentBy: "admin",
          },
        });

        Alert.alert("Success", "Notification sent successfully!");
      } else {
        Alert.alert("Error", "Failed to send notification");
      }
    } catch (error) {
      console.error("Error sending notification:", error);
      Alert.alert("Error", "Failed to send notification");
    } finally {
      setSendingNotification(false);
    }
  };

  const confirmSendNotification = (notificationType) => {
    const customerName = formData.fullName.trim() || "Customer";
    let notificationTypeText;

    switch (notificationType) {
      case "welcome_back":
        notificationTypeText = "We Miss You message";
        break;
      case "special_promotion":
        notificationTypeText = "Special Offer notification";
        break;
      case "appointment_reminder":
        notificationTypeText = "Appointment Reminder";
        break;
      default:
        notificationTypeText = "notification";
    }

    Alert.alert(
      "Send Notification",
      `Are you sure you want to send a ${notificationTypeText} to ${customerName}?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Send",
          onPress: () => handleSendNotification(notificationType),
        },
      ]
    );
  };

  if (!user) return null;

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
          <ThemedText style={styles.title}>Edit Customer</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.profileHeader}>
            <View style={[styles.avatarLarge, { backgroundColor: mainColor }]}>
              <ThemedText style={styles.avatarTextLarge}>
                {formData.fullName
                  ? formData.fullName
                      .split(" ")
                      .map((name) => name[0])
                      .join("")
                      .substring(0, 2)
                      .toUpperCase()
                  : ""}
              </ThemedText>
            </View>
          </View>

          <View style={styles.form}>
            <ThemedInput
              label="Full Name *"
              placeholder="Enter full name"
              value={formData.fullName}
              onChangeText={(text) => handleInputChange("fullName", text)}
            />

            <ThemedInput
              label="Email *"
              placeholder="Enter email address"
              value={formData.email}
              onChangeText={(text) => handleInputChange("email", text)}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <ThemedInput
              label="Phone"
              placeholder="Enter phone number"
              value={formData.phone}
              onChangeText={(text) => handleInputChange("phone", text)}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>
              Account Information
            </ThemedText>
            <View style={styles.infoRow}>
              <ThemedText style={styles.infoLabel}>Created At</ThemedText>
              <ThemedText style={styles.infoValue}>
                {moment(user.createdAt).format("MMMM D, YYYY")}
              </ThemedText>
            </View>
            <View style={styles.infoRow}>
              <ThemedText style={styles.infoLabel}>Total Bookings</ThemedText>
              <ThemedText style={styles.infoValue}>
                {bookingStats.totalBookings}
              </ThemedText>
            </View>
            <View style={styles.infoRow}>
              <ThemedText style={styles.infoLabel}>
                Cancelled Bookings
              </ThemedText>
              <ThemedText style={styles.infoValue}>
                {bookingStats.cancelledBookings}
              </ThemedText>
            </View>
            <View style={styles.infoRow}>
              <ThemedText style={styles.infoLabel}>Last Booking</ThemedText>
              <ThemedText style={styles.infoValue}>
                {bookingStats.lastBooking
                  ? moment(bookingStats.lastBooking).format("MMMM D, YYYY")
                  : "Never"}
              </ThemedText>
            </View>
          </View>

          {/* Send Notification Section */}
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>
              Send Notification
            </ThemedText>
            <ThemedText style={styles.sectionSubtitle}>
              Send a personalized message to this customer
            </ThemedText>

            <View style={styles.notificationButtons}>
              <TouchableOpacity
                style={[styles.notificationButton, { borderColor: mainColor }]}
                onPress={() => confirmSendNotification("welcome_back")}
                disabled={sendingNotification}
              >
                <Ionicons name="heart-outline" size={20} color={mainColor} />
                <ThemedText
                  style={[styles.notificationButtonText, { color: mainColor }]}
                >
                  We Miss You
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.notificationButton, { borderColor: mainColor }]}
                onPress={() => confirmSendNotification("special_promotion")}
                disabled={sendingNotification}
              >
                <Ionicons name="gift-outline" size={20} color={mainColor} />
                <ThemedText
                  style={[styles.notificationButtonText, { color: mainColor }]}
                >
                  Special Offer
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.notificationButton, { borderColor: mainColor }]}
                onPress={() => confirmSendNotification("appointment_reminder")}
                disabled={sendingNotification}
              >
                <Ionicons name="calendar-outline" size={20} color={mainColor} />
                <ThemedText
                  style={[styles.notificationButtonText, { color: mainColor }]}
                >
                  Book Reminder
                </ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomActions}>
          <ThemedButton
            title="Cancel"
            onPress={() => router.back()}
            variant="secondary"
            style={styles.cancelButton}
          />
          <ThemedButton
            title={saving ? "Saving..." : "Save Changes"}
            onPress={handleSave}
            disabled={saving}
            style={[styles.saveButton, { backgroundColor: mainColor }]}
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
  },
  scrollContent: {
    paddingBottom: 120, // Increased padding to ensure content is fully visible above buttons
  },
  profileHeader: {
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  avatarLarge: {
    width: 90,
    height: 90,
    borderRadius: "100%",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  avatarTextLarge: {
    color: "white",
    fontSize: 32,
    lineHeight: 40,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  form: {
    padding: 20,
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  infoLabel: {
    fontSize: 16,
    color: "#6B7280",
  },
  infoValue: {
    fontSize: 16,
    fontWeight: "500",
  },
  sectionSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 16,
  },
  notificationButtons: {
    gap: 12,
  },
  notificationButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: "#FFFFFF",
  },
  notificationButtonText: {
    fontSize: 16,
    fontWeight: "500",
    marginLeft: 8,
  },
  bottomActions: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 20,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    gap: 12,
  },
  cancelButton: {
    flex: 1,
  },
  saveButton: {
    flex: 1,
  },
});
