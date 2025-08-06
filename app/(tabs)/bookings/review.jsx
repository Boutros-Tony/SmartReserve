import {
  View,
  StyleSheet,
  TouchableOpacity,
  Alert,
  SafeAreaView,
  Platform,
  StatusBar,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { Ionicons } from "@expo/vector-icons";
import moment from "moment";
import { createBooking, updateBooking } from "@/utils/bookingService";
import { useAuth } from "@/contexts/AuthContext";
import { useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import { AuthPrompt } from "@/components/AuthPrompt";

export default function ReviewBooking() {
  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");
  const params = useLocalSearchParams();
  const isEditing = params.isEditing === "true";
  const [loading, setLoading] = useState(false);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const serviceStaffAssignments = JSON.parse(params.serviceStaffAssignments);
  const { date, time } = params;
  const selectedDrink = params.selectedDrink
    ? JSON.parse(params.selectedDrink)
    : null;
  const router = useRouter();
  const { user, isGuest, loading: authLoading } = useAuth();

  if (authLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={mainColor} />
        </ThemedView>
      </SafeAreaView>
    );
  }

  // Allow guests to access this screen, but show auth prompt when they try to confirm
  // if (!user && !isGuest) {
  //   router.replace("/signup");
  //   return null;
  // }

  // Get the original booking if editing
  let originalBooking = null;
  if (isEditing && params.originalBooking) {
    try {
      originalBooking = JSON.parse(params.originalBooking);
    } catch (error) {
      console.error("Error parsing original booking:", error);
    }
  }

  const handleConfirm = async () => {
    // Show auth prompt for guest users
    if (isGuest || !user) {
      setShowAuthPrompt(true);
      return;
    }

    setLoading(true);
    try {
      if (isEditing && originalBooking) {
        // Handle editing logic - simplified for now
        Alert.alert("Update", "Booking update functionality to be implemented");
      } else {
        // Create new booking with multiple services
        const bookingPromises = serviceStaffAssignments.map(
          async (assignment, index) => {
            const bookingTime = moment(time, "HH:mm")
              .add(
                serviceStaffAssignments
                  .slice(0, index)
                  .reduce((total, prev) => total + prev.service.duration, 0),
                "minutes"
              )
              .format("HH:mm");

            const bookingData = {
              userId: user.uid,
              // Store only essential service information
              service: {
                id: assignment.service.id,
                label: assignment.service.label,
                price: assignment.customPrice, // Use the custom price from staff assignment
                duration: assignment.service.duration,
              },
              // Store only essential staff information
              staff: {
                id: assignment.staff.id,
                name: assignment.staff.name,
              },
              bookingDate: date,
              bookingTime: bookingTime,
              status: "confirmed",
              createdBy: "user",
              createdAt: moment().toISOString(),
            };

            // Include selected drink if available
            if (selectedDrink) {
              bookingData.selectedDrink = {
                id: selectedDrink.id,
                name: selectedDrink.name,
                description: selectedDrink.description,
              };
            }

            // Add user details if they exist
            if (user.fullName) {
              bookingData.customerName = user.fullName.trim();
            } else if (user.firstName || user.lastName) {
              // Fallback for legacy users
              bookingData.customerName = `${user.firstName || ""} ${
                user.lastName || ""
              }`.trim();
            }
            if (user.email) {
              bookingData.customerEmail = user.email;
            }

            return createBooking(bookingData);
          }
        );

        const results = await Promise.all(bookingPromises);
        const hasError = results.some((result) => !result.success);

        if (hasError) {
          Alert.alert("Error", "Failed to create some bookings");
        } else {
          router.push({
            pathname: "/(tabs)/bookings/confirmation",
            params: {
              bookingIds: JSON.stringify(results.map((r) => r.data.bookingId)),
              serviceStaffAssignments: JSON.stringify(serviceStaffAssignments),
              date: date,
              time: time,
              selectedDrink: selectedDrink
                ? JSON.stringify(selectedDrink)
                : null,
            },
          });
        }
      }
    } catch (error) {
      console.error("Error creating booking:", error);
      Alert.alert("Error", "An error occurred while creating the booking");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (type) => {
    const baseParams = {
      isEditing: "true",
      serviceStaffAssignments: JSON.stringify(serviceStaffAssignments),
      date: date,
      time: time,
      selectedDrink: selectedDrink ? JSON.stringify(selectedDrink) : null,
      originalBooking: JSON.stringify(originalBooking),
    };

    switch (type) {
      case "services":
        // Editing services requires going through the full flow: services -> staff -> date -> drink -> review
        router.push({
          pathname: "/(tabs)/bookings/select-service",
          params: baseParams,
        });
        break;
      case "datetime":
        // Editing schedule only requires: date -> back to review (skip drink selection)
        router.push({
          pathname: "/(tabs)/bookings/select-date",
          params: {
            ...baseParams,
            scheduleEditOnly: "true", // Flag to indicate this is only schedule edit
          },
        });
        break;
      case "drink":
        // Editing drink only requires: drink -> back to review
        router.push({
          pathname: "/(tabs)/bookings/select-drink",
          params: {
            ...baseParams,
            currentDrink: selectedDrink ? JSON.stringify(selectedDrink) : null,
          },
        });
        break;
    }
  };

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
          <ThemedText style={styles.title}>Review & Confirm</ThemedText>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Service & Staff Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText style={styles.sectionTitle}>
                Service & Staff
              </ThemedText>
              <TouchableOpacity
                onPress={() => handleEdit("services")}
                style={styles.editButton}
              >
                <ThemedText
                  style={[styles.editButtonText, { color: mainColor }]}
                >
                  Edit
                </ThemedText>
              </TouchableOpacity>
            </View>

            {serviceStaffAssignments.map((assignment, index) => (
              <View
                key={index}
                style={[styles.serviceCard, { backgroundColor: lightColor }]}
              >
                <View style={styles.serviceInfo}>
                  <ThemedText style={styles.serviceName}>
                    {assignment.service.label} | ${assignment.customPrice}
                  </ThemedText>
                  <ThemedText style={styles.serviceDetails}>
                    Approximately {assignment.service.duration} min
                  </ThemedText>
                  <View style={styles.staffContainer}>
                    <ThemedText style={styles.staffName}>
                      {assignment.staff.name}
                    </ThemedText>
                  </View>
                </View>
              </View>
            ))}
          </View>

          {/* Schedule Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText style={styles.sectionTitle}>Schedule</ThemedText>
              <TouchableOpacity
                onPress={() => handleEdit("datetime")}
                style={styles.editButton}
              >
                <ThemedText
                  style={[styles.editButtonText, { color: mainColor }]}
                >
                  Edit
                </ThemedText>
              </TouchableOpacity>
            </View>

            <View
              style={[styles.scheduleCard, { backgroundColor: lightColor }]}
            >
              <ThemedText style={styles.scheduleDate}>
                {moment(date).format("dddd, MMMM D")}
              </ThemedText>
              <ThemedText style={styles.scheduleTime}>
                {moment(time, "HH:mm").format("h:mm A")}
              </ThemedText>
            </View>
          </View>

          {/* Drink Section */}
          {selectedDrink && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <ThemedText style={styles.sectionTitle}>Drink</ThemedText>
                <TouchableOpacity
                  onPress={() => handleEdit("drink")}
                  style={styles.editButton}
                >
                  <ThemedText
                    style={[styles.editButtonText, { color: mainColor }]}
                  >
                    Edit
                  </ThemedText>
                </TouchableOpacity>
              </View>

              <View style={[styles.drinkCard, { backgroundColor: lightColor }]}>
                <ThemedText style={styles.drinkName}>
                  {selectedDrink.name}
                </ThemedText>
                <ThemedText style={styles.drinkDescription}>
                  {selectedDrink.description}
                </ThemedText>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Continue Button */}
        <View style={styles.fixedButtonContainer}>
          <ThemedButton
            title="Book Now"
            onPress={handleConfirm}
            loading={loading}
          />
        </View>

        {/* Auth Prompt for Guest Users */}
        <AuthPrompt
          visible={showAuthPrompt}
          onClose={() => setShowAuthPrompt(false)}
          title="Sign in to Complete Booking"
          message="To confirm your booking, please sign in or create an account."
          redirectPath="/(tabs)/bookings/review"
          redirectParams={{
            serviceStaffAssignments: JSON.stringify(serviceStaffAssignments),
            date: date,
            time: time,
            selectedDrink: selectedDrink ? JSON.stringify(selectedDrink) : null,
            isEditing: isEditing ? "true" : "false",
            originalBooking: params.originalBooking || null,
          }}
        />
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#E9ECEF",
  },
  backButton: {
    marginRight: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  section: {
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  editButton: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: "500",
  },
  serviceCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  serviceInfo: {
    flex: 1,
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
    marginBottom: 8,
  },
  staffContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  staffName: {
    fontSize: 14,
    fontWeight: "500",
    color: "#000",
  },
  scheduleCard: {
    borderRadius: 12,
    padding: 16,
  },
  scheduleDate: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  scheduleTime: {
    fontSize: 14,
    color: "#666",
  },
  drinkCard: {
    borderRadius: 12,
    padding: 16,
  },
  drinkName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  drinkDescription: {
    fontSize: 14,
    color: "#666",
  },
  fixedButtonContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "white",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: Platform.OS === "ios" ? 34 : 16,
  },
});
