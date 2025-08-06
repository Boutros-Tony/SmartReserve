import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  SafeAreaView,
  Platform,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { useState } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { Ionicons } from "@expo/vector-icons";
import { createBooking } from "@/utils/bookingService";
import moment from "moment";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function AdminBookingReview() {
  const params = useLocalSearchParams();
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const service = JSON.parse(params.service);
  const staff = JSON.parse(params.staff);
  const customer = JSON.parse(params.customer);
  const { date, time } = params;

  const mainColor = useThemeColor({}, "mainColor");

  const handleConfirm = async () => {
    setLoading(true);
    try {
      const bookingData = {
        userId: customer.uid,
        service: service,
        staff: staff,
        bookingDate: date,
        bookingTime: time,
        status: "confirmed",
        createdBy: "admin",
        createdAt: moment().toISOString(),
      };

      if (customer.fullName) {
        bookingData.customerName = customer.fullName.trim();
      } else if (customer.firstName || customer.lastName) {
        bookingData.customerName = `${customer.firstName || ""} ${
          customer.lastName || ""
        }`.trim();
      }
      if (customer.email) {
        bookingData.customerEmail = customer.email;
      }

      const result = await createBooking(bookingData);

      if (result.success) {
        Alert.alert("Success", "Booking created successfully");
        router.replace("/admin/bookings");
      } else {
        Alert.alert("Error", result.error || "Failed to create booking");
      }
    } catch (error) {
      console.error("Error creating booking:", error);
      Alert.alert("Error", "An error occurred while creating the booking");
    } finally {
      setLoading(false);
    }
  };

  const renderDetailItem = (label, value) => (
    <View style={styles.detailItem}>
      <ThemedText style={styles.detailLabel}>{label}</ThemedText>
      <ThemedText style={styles.detailValue}>{value}</ThemedText>
    </View>
  );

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
          <ThemedText style={styles.title}>Review Booking</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content}>
          <View style={styles.section}>
            <ThemedText style={[styles.sectionTitle, { color: mainColor }]}>
              Customer Details
            </ThemedText>
            {renderDetailItem(
              "Name",
              `${
                customer.fullName ||
                `${customer.firstName || ""} ${customer.lastName || ""}`.trim()
              }`
            )}
            {renderDetailItem("Email", customer.email)}
          </View>

          <View style={styles.section}>
            <ThemedText style={[styles.sectionTitle, { color: mainColor }]}>
              Service Details
            </ThemedText>
            {renderDetailItem("Service", service.label)}
            {renderDetailItem("Price", `$${service.price}`)}
            {renderDetailItem("Duration", `${service.duration} mins`)}
          </View>

          <View style={styles.section}>
            <ThemedText style={[styles.sectionTitle, { color: mainColor }]}>
              Staff & Schedule
            </ThemedText>
            {renderDetailItem("Staff Member", staff.name)}
            {renderDetailItem(
              "Date",
              moment(date).format("dddd, MMMM D, YYYY")
            )}
            {renderDetailItem("Time", moment(time, "HH:mm").format("h:mm A"))}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[
              styles.confirmButton,
              { backgroundColor: mainColor },
              loading && styles.disabledButton,
            ]}
            onPress={handleConfirm}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <ThemedText style={styles.confirmButtonText}>
                Confirm Booking
              </ThemedText>
            )}
          </TouchableOpacity>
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
  detailItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  detailLabel: {
    fontSize: 16,
    color: "#6B7280",
  },
  detailValue: {
    fontSize: 16,
    fontWeight: "500",
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  confirmButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  disabledButton: {
    backgroundColor: "#9CA3AF",
  },
  confirmButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  totalAmount: {
    fontSize: 24,
    fontWeight: "700",
  },
  confirmButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: "center",
    margin: 20,
  },
});
