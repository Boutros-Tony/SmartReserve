import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
} from "react-native";
import { useRouter, useLocalSearchParams, useNavigation } from "expo-router";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { Ionicons } from "@expo/vector-icons";
import moment from "moment";
import { useThemeColor } from "@/hooks/useThemeColor";
import { CommonActions } from "@react-navigation/native";

export default function BookingConfirmation() {
  const params = useLocalSearchParams();
  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");
  const router = useRouter();
  const navigation = useNavigation();

  // Handle both old and new data structures
  const serviceStaffAssignments = params.serviceStaffAssignments
    ? JSON.parse(params.serviceStaffAssignments)
    : null;
  const selectedDrink = params.selectedDrink
    ? JSON.parse(params.selectedDrink)
    : null;

  // For backward compatibility with old single booking format
  const service = params.service ? JSON.parse(params.service) : null;
  const staff = params.staff ? JSON.parse(params.staff) : null;

  const { bookingId, bookingIds, date, time } = params;

  // Generate a display booking ID (use first ID if multiple, or single ID)
  const displayBookingId = bookingIds ? JSON.parse(bookingIds)[0] : bookingId;

  const handleBackToHome = () => {
    // Method 1: Using router.dismissAll() + router.replace() (Most reliable)
    if (router.canDismiss()) {
      router.dismissAll();
    }
    router.replace("/(tabs)/home");
  };

  const handleViewBookings = () => {
    // Method 1: Using router.dismissAll() + router.replace() (Most reliable)
    if (router.canDismiss()) {
      router.dismissAll();
    }
    router.replace("/(tabs)/bookings");
  };

  const handleBackToHomeAlt = () => {
    // Method 2: Using CommonActions.reset (Alternative method)
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: "(tabs)", params: { screen: "home" } }],
      })
    );
  };

  const handleViewBookingsAlt = () => {
    // Method 2: Using CommonActions.reset (Alternative method)
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: "(tabs)", params: { screen: "bookings" } }],
      })
    );
  };

  const renderServiceStaffDetails = () => {
    if (serviceStaffAssignments) {
      // New multiple services format
      return serviceStaffAssignments.map((assignment, index) => (
        <View key={index} style={styles.serviceItem}>
          <ThemedText style={styles.serviceName}>
            {assignment.service.label}: {assignment.staff.name}
          </ThemedText>
          <ThemedText style={styles.serviceDetails}>
            ${assignment.price} • {assignment.service.duration} min
          </ThemedText>
        </View>
      ));
    } else if (service && staff) {
      // Old single service format (backward compatibility)
      return (
        <View style={styles.serviceItem}>
          <ThemedText style={styles.serviceName}>
            {service.label}: {staff.name}
          </ThemedText>
          <ThemedText style={styles.serviceDetails}>
            ${service.price} • {service.duration} min
          </ThemedText>
        </View>
      );
    }
    return null;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ThemedView style={styles.container}>
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Success Icon */}
          <View style={styles.iconContainer}>
            <View style={[styles.iconCircle, { backgroundColor: lightColor }]}>
              <Ionicons name="checkmark" size={40} color={mainColor} />
            </View>
          </View>

          <ThemedText style={styles.title}>Booking Confirmed</ThemedText>

          <View style={styles.orderIdContainer}>
            <ThemedText style={styles.orderIdText}>
              Your Order ID:{" "}
              <ThemedText style={styles.orderIdValue}>
                #{displayBookingId}
              </ThemedText>
            </ThemedText>
          </View>

          {/* Service & Staff Section */}
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Service & Staff</ThemedText>
            <View style={[styles.detailsCard, { backgroundColor: lightColor }]}>
              {renderServiceStaffDetails()}
            </View>
          </View>

          {/* Date Section */}
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Date</ThemedText>
            <View style={[styles.detailsCard, { backgroundColor: lightColor }]}>
              <ThemedText style={styles.detailValue}>
                {moment(date).format("dddd, MMMM D")}
              </ThemedText>
            </View>
          </View>

          {/* Time Section */}
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Time</ThemedText>
            <View style={[styles.detailsCard, { backgroundColor: lightColor }]}>
              <ThemedText style={styles.detailValue}>
                {moment(time, "HH:mm").format("h:mm A")}
              </ThemedText>
            </View>
          </View>

          {/* Drink Section */}
          {selectedDrink && (
            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>Drink</ThemedText>
              <View
                style={[styles.detailsCard, { backgroundColor: lightColor }]}
              >
                <ThemedText style={styles.detailValue}>
                  {selectedDrink.name}
                </ThemedText>
                <ThemedText style={styles.drinkDescription}>
                  {selectedDrink.description}
                </ThemedText>
              </View>
            </View>
          )}

          {/* Bottom spacer to create scrollable space above button */}
          <View style={styles.bottomSpacer} />
        </ScrollView>

        {/* Back to Home Button */}
        <View style={styles.buttonContainer}>
          <ThemedButton
            title="Back to Home"
            onPress={handleBackToHome}
            style={{ marginBottom: 10 }}
          />
          <ThemedButton
            variant="secondary"
            title="View My Bookings"
            onPress={handleViewBookings}
          />
        </View>
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "white",
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
  },
  container: {
    flex: 1,
    backgroundColor: "white",
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 50,
  },
  iconContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    textAlign: "center",
    color: "#000",
    marginBottom: 16,
  },
  orderIdContainer: {
    alignItems: "center",
    marginBottom: 32,
  },
  orderIdText: {
    fontSize: 14,
    color: "#666",
  },
  orderIdValue: {
    fontWeight: "600",
    color: "#000",
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 8,
  },
  detailsCard: {
    borderRadius: 12,
    padding: 16,
  },
  serviceItem: {
    marginBottom: 8,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  serviceDetails: {
    fontSize: 14,
    color: "#666",
  },
  detailValue: {
    fontSize: 16,
    fontWeight: "500",
    color: "#000",
  },
  drinkDescription: {
    fontSize: 14,
    color: "#666",
  },
  bottomSpacer: {
    height: 200, // Creates scrollable space above the fixed button
  },
  buttonContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "white",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: Platform.OS === "ios" ? 34 : 20,
    borderTopWidth: 1,
    borderTopColor: "#E9ECEF",
  },
  confirmationContainer: {
    alignItems: "center",
  },
});
