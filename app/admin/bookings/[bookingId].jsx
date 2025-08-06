import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect } from "react";
import moment from "moment";
import { ref, get } from "firebase/database";
import { database } from "@/utils/firebase";
import { cancelBooking } from "@/utils/bookingService";
import { sendBookingReminder } from "@/utils/notificationService";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function BookingDetails() {
  const router = useRouter();
  const { bookingId } = useLocalSearchParams();
  const [booking, setBooking] = useState(null);
  const [customerDrink, setCustomerDrink] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const mainColor = useThemeColor({}, "mainColor");

  useEffect(() => {
    loadBookingDetails();
  }, [bookingId]);

  const loadBookingDetails = async () => {
    setLoading(true);
    try {
      const bookingRef = ref(database, `bookings/${bookingId}`);
      const snapshot = await get(bookingRef);
      if (snapshot.exists()) {
        const bookingData = { id: bookingId, ...snapshot.val() };
        setBooking(bookingData);

        // The drink information is now stored in the booking data itself
        if (bookingData.selectedDrink) {
          setCustomerDrink(bookingData.selectedDrink);
        }
      } else {
        Alert.alert("Error", "Booking not found");
        router.back();
      }
    } catch (error) {
      console.error("Error loading booking details:", error);
      Alert.alert("Error", "Failed to load booking details");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = () => {
    Alert.alert(
      "Cancel Booking",
      "Are you sure you want to cancel this booking?",
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes, Cancel",
          style: "destructive",
          onPress: async () => {
            setActionLoading(true);
            try {
              const result = await cancelBooking(bookingId);
              if (result.success) {
                setBooking((prev) => ({ ...prev, status: "cancelled" }));
                Alert.alert("Success", "Booking cancelled successfully");
              } else {
                Alert.alert(
                  "Error",
                  result.error || "Failed to cancel booking"
                );
              }
            } catch (error) {
              Alert.alert("Error", "Failed to cancel booking");
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleSendReminder = async () => {
    setActionLoading(true);
    try {
      const result = await sendBookingReminder(booking);
      if (result.success) {
        Alert.alert("Success", "Reminder notification sent to customer!");
      } else {
        Alert.alert(
          "Error",
          result.error ||
            "Failed to send reminder. Customer may not have notifications enabled."
        );
      }
    } catch (error) {
      Alert.alert("Error", "Failed to send reminder notification");
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "confirmed":
        return "#10B981";
      case "completed":
        return "#6366F1";
      case "cancelled":
        return "#EF4444";
      case "no-show":
        return "#F59E0B";
      default:
        return "#6B7280";
    }
  };

  const getStatusText = (status) => {
    return status?.charAt(0).toUpperCase() + status?.slice(1) || "Unknown";
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={mainColor} />
        </ThemedView>
      </SafeAreaView>
    );
  }

  if (!booking) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.errorContainer}>
          <ThemedText>Booking not found</ThemedText>
        </ThemedView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        Platform.OS === "android" && { paddingTop: StatusBar.currentHeight },
      ]}
    >
      <ThemedView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={mainColor} />
          </TouchableOpacity>
          <ThemedText style={styles.title}>Booking Details</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content}>
          {/* Booking ID and Status */}
          <View style={styles.topSection}>
            <View style={styles.bookingIdContainer}>
              <ThemedText style={styles.bookingIdLabel}>Booking ID:</ThemedText>
              <ThemedText style={styles.bookingId}>#{bookingId}</ThemedText>
            </View>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: getStatusColor(booking.status) },
              ]}
            >
              <ThemedText style={[styles.statusText, { color: mainColor }]}>
                {getStatusText(booking.status)}
              </ThemedText>
            </View>
          </View>

          {/* Customer Information */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="person-outline" size={20} color={mainColor} />
              <ThemedText style={styles.sectionTitle}>
                Customer Information
              </ThemedText>
            </View>
            <View style={styles.sectionContent}>
              <View style={styles.detailRowWithBorder}>
                <ThemedText style={styles.detailLabel}>Name</ThemedText>
                <ThemedText style={styles.detailValue}>
                  {booking.customerName || "N/A"}
                </ThemedText>
              </View>
              <View style={styles.detailRow}>
                <ThemedText style={styles.detailLabel}>Email</ThemedText>
                <ThemedText style={styles.detailValue}>
                  {booking.customerEmail || "N/A"}
                </ThemedText>
              </View>
            </View>
          </View>

          {/* Appointment Details */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="calendar-outline" size={20} color={mainColor} />
              <ThemedText style={styles.sectionTitle}>
                Appointment Details
              </ThemedText>
            </View>
            <View style={styles.sectionContent}>
              <View style={styles.detailRowWithBorder}>
                <ThemedText style={styles.detailLabel}>Date</ThemedText>
                <ThemedText style={styles.detailValue}>
                  {moment(booking.bookingDate).format("dddd, MMMM D, YYYY")}
                </ThemedText>
              </View>
              <View style={styles.detailRowWithBorder}>
                <ThemedText style={styles.detailLabel}>Time</ThemedText>
                <ThemedText style={styles.detailValue}>
                  {moment(booking.bookingTime, "HH:mm").format("h:mm A")}
                </ThemedText>
              </View>
              <View style={styles.detailRow}>
                <ThemedText style={styles.detailLabel}>Duration</ThemedText>
                <ThemedText style={styles.detailValue}>
                  {booking.service?.duration || 30} minutes
                </ThemedText>
              </View>
            </View>
          </View>

          {/* Service Information */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="cut-outline" size={20} color={mainColor} />
              <ThemedText style={styles.sectionTitle}>
                Service Information
              </ThemedText>
            </View>
            <View style={styles.sectionContent}>
              <View style={styles.detailRowWithBorder}>
                <ThemedText style={styles.detailLabel}>Service</ThemedText>
                <ThemedText style={styles.detailValue}>
                  {booking.service?.label || "N/A"}
                </ThemedText>
              </View>
              <View style={styles.detailRowWithBorder}>
                <ThemedText style={styles.detailLabel}>Price</ThemedText>
                <ThemedText style={styles.detailValue}>
                  ${booking.service?.price || "0.00"}
                </ThemedText>
              </View>
              <View style={styles.detailRow}>
                <ThemedText style={styles.detailLabel}>Staff Member</ThemedText>
                <ThemedText style={styles.detailValue}>
                  {booking.staff?.name || "N/A"}
                </ThemedText>
              </View>
            </View>
          </View>

          {/* Drink Information */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="cafe-outline" size={20} color={mainColor} />
              <ThemedText style={styles.sectionTitle}>
                Complimentary Drink
              </ThemedText>
            </View>
            <View style={styles.sectionContent}>
              {customerDrink ? (
                <>
                  <View style={styles.detailRowWithBorder}>
                    <ThemedText style={styles.detailLabel}>
                      Selected Drink
                    </ThemedText>
                    <ThemedText style={styles.detailValue}>
                      {customerDrink.name}
                    </ThemedText>
                  </View>
                  <View style={styles.detailRow}>
                    <ThemedText style={styles.detailLabel}>
                      Description
                    </ThemedText>
                    <ThemedText style={styles.detailValue}>
                      {customerDrink.description}
                    </ThemedText>
                  </View>
                </>
              ) : (
                <View style={styles.detailRow}>
                  <ThemedText style={styles.detailLabel}>Status</ThemedText>
                  <ThemedText style={[styles.detailValue, styles.noDrinkText]}>
                    No drink selected
                  </ThemedText>
                </View>
              )}
            </View>
          </View>

          {/* Booking Information */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons
                name="information-circle-outline"
                size={20}
                color={mainColor}
              />
              <ThemedText style={styles.sectionTitle}>
                Booking Information
              </ThemedText>
            </View>
            <View style={styles.sectionContent}>
              <View style={styles.detailRowWithBorder}>
                <ThemedText style={styles.detailLabel}>Created</ThemedText>
                <ThemedText style={styles.detailValue}>
                  {moment(booking.createdAt).format("MMM D, YYYY h:mm A")}
                </ThemedText>
              </View>
              <View style={styles.detailRow}>
                <ThemedText style={styles.detailLabel}>Created By</ThemedText>
                <ThemedText style={styles.detailValue}>
                  {booking.createdBy === "admin" ? "Admin" : "Customer"}
                </ThemedText>
              </View>
            </View>
          </View>
        </ScrollView>

        {/* Action Buttons */}
        {booking.status !== "cancelled" && (
          <View style={styles.actionContainer}>
            <TouchableOpacity
              style={[styles.reminderButton, { borderColor: mainColor }]}
              onPress={handleSendReminder}
              disabled={actionLoading}
            >
              <Ionicons
                name="notifications-outline"
                size={20}
                color={mainColor}
              />
              <ThemedText
                style={[styles.reminderButtonText, { color: mainColor }]}
              >
                Send Reminder
              </ThemedText>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancelBooking}
              disabled={actionLoading}
            >
              <Ionicons name="close-circle-outline" size={20} color="#EF4444" />
              <ThemedText style={styles.cancelButtonText}>
                Cancel Booking
              </ThemedText>
            </TouchableOpacity>
          </View>
        )}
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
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
  topSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  bookingIdContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  bookingIdLabel: {
    fontSize: 16,
    color: "#6B7280",
    marginRight: 8,
  },
  bookingId: {
    fontSize: 16,
    fontWeight: "600",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    fontSize: 14,
    fontWeight: "500",
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
  sectionContent: {
    backgroundColor: "#F8F9FA",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E9ECEF",
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  detailRowWithBorder: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#E9ECEF",
  },
  detailLabel: {
    fontSize: 14,
    color: "#6B7280",
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "600",
    flex: 2,
    textAlign: "right",
  },
  actionContainer: {
    flexDirection: "row",
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    gap: 12,
  },
  reminderButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: "#FFFFFF",
  },
  reminderButtonText: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
  cancelButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#EF4444",
    backgroundColor: "#FFFFFF",
  },
  cancelButtonText: {
    color: "#EF4444",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
  noDrinkText: {
    color: "#6B7280",
  },
  actionButton: {
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    marginRight: 8,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: "500",
  },
  statusTextCompleted: {
    fontSize: 14,
    fontWeight: "500",
  },
});
