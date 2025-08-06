import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  Alert,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { useState, useEffect } from "react";
import moment from "moment";
import { Ionicons } from "@expo/vector-icons";
import { cancelBooking } from "@/utils/bookingService";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function BookingDetails() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");

  useEffect(() => {
    if (params.booking && !booking) {
      try {
        const parsedBooking = JSON.parse(params.booking);
        setBooking(parsedBooking);
      } catch (error) {
        console.error("Error parsing booking:", error);
      }
    }
    setLoading(false);
  }, [params.booking]);

  const handleEdit = () => {
    console.log("Starting edit process...");
    console.log("Current booking:", booking);

    if (booking.isGrouped) {
      // For grouped bookings, start with service selection with all current services
      const currentServices = booking.relatedBookings.map((b) => b.service);
      router.push({
        pathname: "/(tabs)/bookings/select-service",
        params: {
          isEditing: "true",
          currentServices: JSON.stringify(currentServices),
          currentDate: booking.bookingDate,
          currentTime: booking.bookingTime,
          originalBooking: JSON.stringify(booking),
        },
      });
    } else {
      // Single service booking (existing logic)
      router.push({
        pathname: "/(tabs)/bookings/select-service",
        params: {
          isEditing: "true",
          currentService: JSON.stringify(booking.service),
          currentStaff: JSON.stringify(booking.staff),
          currentDate: booking.bookingDate,
          currentTime: booking.bookingTime,
          originalBooking: JSON.stringify(booking),
        },
      });
    }
  };

  const handleCancel = () => {
    const cancelMessage = booking.isGrouped
      ? "Are you sure you want to cancel this entire appointment? All services will be cancelled."
      : "Are you sure you want to cancel this booking?";

    Alert.alert("Cancel Booking", cancelMessage, [
      {
        text: "No",
        style: "cancel",
      },
      {
        text: "Yes",
        style: "destructive",
        onPress: async () => {
          try {
            setCancelling(true);

            if (booking.isGrouped) {
              // Cancel all related bookings
              const promises = booking.relatedBookings.map((b) =>
                cancelBooking(b.bookingId)
              );
              const results = await Promise.all(promises);
              const hasError = results.some((result) => !result.success);

              if (hasError) {
                Alert.alert("Error", "Failed to cancel some bookings");
              } else {
                Alert.alert("Success", "All bookings cancelled successfully");
                router.back();
              }
            } else {
              // Single booking cancellation (existing logic)
              const result = await cancelBooking(booking.bookingId);
              if (result.success) {
                Alert.alert("Success", "Booking cancelled successfully");
                router.back();
              } else {
                Alert.alert(
                  "Error",
                  result.error || "Failed to cancel booking"
                );
              }
            }
          } catch (error) {
            Alert.alert("Error", "Failed to cancel booking");
          } finally {
            setCancelling(false);
          }
        },
      },
    ]);
  };

  const LoadingView = () => (
    <SafeAreaView style={styles.safeArea}>
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </ThemedView>
    </SafeAreaView>
  );

  const ErrorView = () => (
    <SafeAreaView style={styles.safeArea}>
      <ThemedView style={styles.loadingContainer}>
        <ThemedText style={styles.errorText}>No booking data found</ThemedText>
        <ThemedButton
          title="Go Back"
          onPress={() => router.back()}
          style={styles.errorButton}
        />
      </ThemedView>
    </SafeAreaView>
  );

  if (!params.booking) {
    return <ErrorView />;
  }

  if (loading || !booking) {
    return <LoadingView />;
  }

  // Check if booking is in the past
  const bookingDateTime = moment(
    `${booking.bookingDate} ${booking.bookingTime}`,
    "YYYY-MM-DD HH:mm"
  );
  const isBookingInPast = bookingDateTime.isBefore(moment());
  const canModifyBooking = booking.status !== "cancelled" && !isBookingInPast;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="chevron-back" size={24} color="#000" />
          </TouchableOpacity>
          <ThemedText style={styles.title}>Booking Details</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content}>
          {booking.status === "cancelled" && (
            <View style={styles.cancelledBanner}>
              <ThemedText style={styles.cancelledText}>
                This booking has been cancelled
              </ThemedText>
              <ThemedText style={styles.cancelledDate}>
                {moment(booking.cancelledAt).format("MMM D, YYYY [at] h:mm A")}
              </ThemedText>
            </View>
          )}

          {/* Past Booking Info Banner */}
          {isBookingInPast && booking.status !== "cancelled" && (
            <View style={styles.pastBookingBanner}>
              <Ionicons name="time-outline" size={20} color="#6B7280" />
              <ThemedText style={styles.pastBookingText}>
                This booking is in the past
              </ThemedText>
            </View>
          )}

          {/* Date & Time Card */}
          <View style={[styles.card, { borderColor: mainColor }]}>
            <ThemedText style={[styles.sectionTitle, { color: mainColor }]}>
              Date & Time
            </ThemedText>
            <ThemedText style={styles.dateText}>
              {moment(booking.bookingDate).format("dddd, MMMM D, YYYY")}
            </ThemedText>
            <ThemedText style={styles.timeText}>
              {moment(booking.bookingTime, "HH:mm").format("h:mm A")}
            </ThemedText>
          </View>

          {/* Service Card */}
          <View style={[styles.card, { borderColor: mainColor }]}>
            <ThemedText style={[styles.sectionTitle, { color: mainColor }]}>
              {booking.isGrouped ? "Services" : "Service"}
            </ThemedText>

            {booking.isGrouped ? (
              // Multiple services display
              booking.relatedBookings.map((relatedBooking, index) => (
                <View
                  key={index}
                  style={{
                    marginBottom:
                      index < booking.relatedBookings.length - 1 ? 12 : 0,
                  }}
                >
                  <ThemedText style={styles.serviceText}>
                    {relatedBooking.service.label}
                  </ThemedText>
                  <ThemedText style={styles.durationText}>
                    {relatedBooking.service.duration} minutes -{" "}
                    {relatedBooking.staff.name}
                  </ThemedText>
                  {index < booking.relatedBookings.length - 1 && (
                    <View
                      style={{
                        height: 1,
                        backgroundColor: "#E9ECEF",
                        marginTop: 8,
                      }}
                    />
                  )}
                </View>
              ))
            ) : (
              // Single service display (existing)
              <View>
                <ThemedText style={styles.serviceText}>
                  {booking.service.label}
                </ThemedText>
                <ThemedText style={styles.durationText}>
                  {booking.service.duration} minutes
                </ThemedText>
              </View>
            )}
          </View>

          {/* Staff Card - Only show for single bookings */}
          {!booking.isGrouped && (
            <View style={[styles.card, { borderColor: mainColor }]}>
              <ThemedText style={[styles.sectionTitle, { color: mainColor }]}>
                Staff
              </ThemedText>
              <ThemedText style={styles.staffText}>
                {booking.staff.name}
              </ThemedText>
              {booking.staff.role && (
                <ThemedText style={styles.roleText}>
                  {booking.staff.role}
                </ThemedText>
              )}
            </View>
          )}

          {/* Show drinks if any booking has selected drink */}
          {(booking.selectedDrink ||
            (booking.isGrouped &&
              booking.relatedBookings.some((b) => b.selectedDrink))) && (
            <View style={[styles.card, { borderColor: mainColor }]}>
              <ThemedText style={[styles.sectionTitle, { color: mainColor }]}>
                Drink
              </ThemedText>
              {booking.isGrouped ? (
                booking.relatedBookings.map(
                  (b, index) =>
                    b.selectedDrink && (
                      <View key={index}>
                        <ThemedText style={styles.serviceText}>
                          {b.selectedDrink.name}
                        </ThemedText>
                        <ThemedText style={styles.durationText}>
                          {b.selectedDrink.description}
                        </ThemedText>
                      </View>
                    )
                )
              ) : booking.selectedDrink ? (
                <View>
                  <ThemedText style={styles.serviceText}>
                    {booking.selectedDrink.name}
                  </ThemedText>
                  <ThemedText style={styles.durationText}>
                    {booking.selectedDrink.description}
                  </ThemedText>
                </View>
              ) : null}
            </View>
          )}

          {/* Bottom spacer to create scrollable space */}
          <View style={styles.bottomSpacer} />
        </ScrollView>

        {canModifyBooking && (
          <View style={styles.buttonContainer}>
            <ThemedButton
              title="Edit Booking"
              onPress={handleEdit}
              style={styles.editButton}
            />
            <ThemedButton
              title="Cancel Booking"
              onPress={handleCancel}
              variant="secondary"
              loading={cancelling}
              disabled={cancelling}
            />
          </View>
        )}
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "white",
  },
  container: {
    flex: 1,
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E9ECEF",
  },
  backButton: {
    marginRight: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  card: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 12,
  },
  dateText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  timeText: {
    fontSize: 14,
    color: "#666",
  },
  serviceText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  durationText: {
    fontSize: 14,
    color: "#666",
  },
  staffText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  roleText: {
    fontSize: 14,
    color: "#666",
  },
  buttonContainer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#E9ECEF",
  },
  editButton: {
    marginBottom: 12,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 20,
    color: "#6C757D",
  },
  errorButton: {
    marginTop: 12,
    minWidth: 120,
  },
  cancelledBanner: {
    backgroundColor: "#FFEBEE",
    marginBottom: 16,
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  cancelledText: {
    color: "#C62828",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  cancelledDate: {
    color: "#C62828",
    fontSize: 12,
    opacity: 0.8,
  },
  pastBookingBanner: {
    backgroundColor: "#F3F4F6",
    marginBottom: 16,
    padding: 12,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#D1D5DB",
  },
  pastBookingText: {
    color: "#6B7280",
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 8,
  },
  bottomSpacer: {
    height: 50, // Creates scrollable space at the bottom
  },
});
