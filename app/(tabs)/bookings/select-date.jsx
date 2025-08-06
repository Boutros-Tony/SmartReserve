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
import { useState, useEffect } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { Ionicons } from "@expo/vector-icons";
import CalendarStrip from "react-native-calendar-strip";
import moment from "moment";
import {
  getStaffAvailability,
  getDynamicStaffAvailabilityOptimized,
  getDynamicSequentialAvailabilityOptimized,
} from "@/utils/bookingService";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function SelectDate() {
  const params = useLocalSearchParams();
  const serviceStaffAssignments = JSON.parse(params.serviceStaffAssignments);
  const isEditing = params.isEditing === "true";
  const router = useRouter();

  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");

  const [selectedDate, setSelectedDate] = useState(
    params.currentDate ? moment(params.currentDate) : moment()
  );
  const [selectedTime, setSelectedTime] = useState(params.currentTime || null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loading, setLoading] = useState(true);

  // Calculate total duration and get unique staff
  const totalDuration = serviceStaffAssignments.reduce(
    (total, assignment) => total + assignment.service.duration,
    0
  );

  const uniqueStaff = serviceStaffAssignments.reduce((acc, assignment) => {
    if (!acc.find((s) => s.id === assignment.staff.id)) {
      acc.push({
        id: assignment.staff.id,
        name: assignment.staff.name,
        services: serviceStaffAssignments.filter(
          (a) => a.staff.id === assignment.staff.id
        ),
      });
    }
    return acc;
  }, []);

  useEffect(() => {
    loadAvailability();
  }, [selectedDate]);

  const loadAvailability = async () => {
    setLoading(true);
    try {
      if (uniqueStaff.length === 1) {
        // Same staff for all services - use dynamic availability
        await loadSingleStaffDynamicAvailability();
      } else {
        // Multiple staff - use dynamic sequential availability
        await loadMultipleStaffDynamicAvailability();
      }
    } catch (error) {
      console.error("Error loading availability:", error);
      Alert.alert("Error", "Failed to load available time slots");
    } finally {
      setLoading(false);
    }
  };

  const loadSingleStaffDynamicAvailability = async () => {
    const staff = uniqueStaff[0];

    // Get dynamic availability based on total service duration
    const slots = await getDynamicStaffAvailabilityOptimized(
      staff.id,
      selectedDate.format("YYYY-MM-DD"),
      totalDuration
    );

    setAvailableSlots(slots);
  };

  const loadMultipleStaffDynamicAvailability = async () => {
    // Use the optimized dynamic sequential availability function
    const slots = await getDynamicSequentialAvailabilityOptimized(
      serviceStaffAssignments,
      selectedDate.format("YYYY-MM-DD")
    );

    setAvailableSlots(slots);
  };

  const getServiceSequenceText = () => {
    return uniqueStaff
      .map((staff) => {
        const serviceNames = staff.services
          .map((s) => s.service.label)
          .join(" + ");
        return `${serviceNames} (${staff.name})`;
      })
      .join(" → ");
  };

  const handleContinue = () => {
    if (!selectedTime) {
      Alert.alert("Error", "Please select a time slot");
      return;
    }

    // Check if this is a schedule-only edit
    const isScheduleEditOnly = params.scheduleEditOnly === "true";

    if (isScheduleEditOnly) {
      // Go back to review screen for schedule-only edits
      router.push({
        pathname: "/(tabs)/bookings/review",
        params: {
          serviceStaffAssignments: JSON.stringify(serviceStaffAssignments),
          date: selectedDate.format("YYYY-MM-DD"),
          time: selectedTime,
          selectedDrink: params.selectedDrink || null,
          isEditing: isEditing,
          ...(params.originalBooking && {
            originalBooking: params.originalBooking,
          }),
        },
      });
    } else {
      // Normal flow - go to drink selection
      router.push({
        pathname: "/(tabs)/bookings/select-drink",
        params: {
          serviceStaffAssignments: JSON.stringify(serviceStaffAssignments),
          date: selectedDate.format("YYYY-MM-DD"),
          time: selectedTime,
          isEditing: isEditing,
          ...(params.originalBooking && {
            originalBooking: params.originalBooking,
          }),
        },
      });
    }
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
          <ThemedText style={styles.title}>Select Date & Time</ThemedText>
        </View>

        {/* Month Header */}
        <View style={styles.monthHeader}>
          <ThemedText style={styles.monthText}>
            {selectedDate.format("MMMM YYYY")}
          </ThemedText>
        </View>

        {/* Calendar Strip */}
        <View style={styles.calendarContainer}>
          <CalendarStrip
            scrollable
            style={styles.calendar}
            calendarColor={"white"}
            calendarHeaderStyle={{ display: "none" }}
            dateNumberStyle={styles.dateNumber}
            dateNameStyle={styles.dateName}
            highlightDateNumberStyle={[
              styles.highlightDateNumber,
              { color: mainColor },
            ]}
            highlightDateNameStyle={[
              styles.highlightDateName,
              { color: mainColor },
            ]}
            disabledDateNameStyle={styles.disabledDateName}
            disabledDateNumberStyle={styles.disabledDateNumber}
            iconContainer={{ flex: 0.1 }}
            minDate={moment()}
            maxDate={moment().add(30, "days")}
            selectedDate={selectedDate}
            onDateSelected={setSelectedDate}
            daySelectionAnimation={{
              type: "background",
              duration: 200,
              highlightColor: lightColor,
            }}
            customDatesStyles={[
              {
                startDate: selectedDate,
                dateContainerStyle: { backgroundColor: lightColor },
                dateNumberStyle: { color: mainColor, fontWeight: "600" },
                dateNameStyle: { color: mainColor },
              },
            ]}
            useIsoWeekday={false}
          />
        </View>

        {/* Service Sequence Info */}
        <View style={styles.sequenceInfo}>
          <ThemedText style={styles.sequenceTitle}>Booking Details</ThemedText>
          <ThemedText style={styles.sequenceText}>
            {getServiceSequenceText()}
          </ThemedText>
          <ThemedText style={styles.totalDuration}>
            Total Duration: {totalDuration} minutes
          </ThemedText>
        </View>

        {/* Available Times */}
        <ScrollView
          style={styles.timeContainer}
          showsVerticalScrollIndicator={false}
        >
          <ThemedText style={styles.sectionTitle}>Available Times</ThemedText>
          <View style={styles.timeGrid}>
            {availableSlots.map((slot) => (
              <TouchableOpacity
                key={slot.time}
                style={[
                  styles.timeSlot,
                  { backgroundColor: lightColor },
                  !slot.isAvailable && styles.unavailableSlot,
                  selectedTime === slot.time &&
                    slot.isAvailable && {
                      backgroundColor: mainColor,
                      borderColor: mainColor,
                    },
                ]}
                onPress={() => {
                  if (slot.isAvailable) {
                    setSelectedTime(slot.time);
                  }
                }}
                disabled={!slot.isAvailable}
              >
                <ThemedText
                  style={[
                    styles.timeText,
                    !slot.isAvailable && styles.unavailableTimeText,
                    selectedTime === slot.time &&
                      slot.isAvailable &&
                      styles.selectedTimeText,
                  ]}
                >
                  {moment(slot.time, "HH:mm").format("h:mm A")}
                </ThemedText>
                {slot.endTime && (
                  <ThemedText
                    style={[
                      styles.endTimeText,
                      selectedTime === slot.time &&
                        slot.isAvailable &&
                        styles.selectedEndTimeText,
                    ]}
                  >
                    Until {moment(slot.endTime, "HH:mm").format("h:mm A")}
                  </ThemedText>
                )}
              </TouchableOpacity>
            ))}
          </View>

          {availableSlots.length === 0 && (
            <View style={styles.noSlotsContainer}>
              <ThemedText style={styles.noSlotsText}>
                No available time slots for this date
              </ThemedText>
              <ThemedText style={styles.noSlotsSubtext}>
                Please try selecting a different date
              </ThemedText>
            </View>
          )}
        </ScrollView>

        {/* Continue Button */}
        <View style={styles.fixedButtonContainer}>
          <ThemedButton
            title="Continue"
            onPress={handleContinue}
            disabled={!selectedTime}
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
  monthHeader: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    alignItems: "center",
  },
  monthText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  calendarContainer: {
    height: 100,
    paddingHorizontal: 10,
  },
  calendar: {
    height: 100,
  },
  dateNumber: {
    color: "#000",
    fontSize: 16,
    fontWeight: "500",
  },
  dateName: {
    color: "#666",
    fontSize: 12,
  },
  highlightDateNumber: {
    fontSize: 16,
    fontWeight: "600",
  },
  highlightDateName: {
    fontSize: 12,
  },
  disabledDateName: {
    color: "#CED4DA",
    fontSize: 12,
  },
  disabledDateNumber: {
    color: "#CED4DA",
    fontSize: 16,
  },
  sequenceInfo: {
    margin: 20,
    padding: 16,
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
  },
  sequenceTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
    color: "#000",
  },
  sequenceText: {
    fontSize: 12,
    color: "#666",
    marginBottom: 4,
    lineHeight: 16,
  },
  totalDuration: {
    fontSize: 12,
    fontWeight: "500",
    color: "#000",
  },
  timeContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 16,
    color: "#000",
  },
  timeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingBottom: 100,
  },
  timeSlot: {
    width: "31%",
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "transparent",
  },
  timeText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#000",
  },
  selectedTimeText: {
    color: "#FFF",
    fontWeight: "600",
  },
  unavailableSlot: {
    backgroundColor: "#F0F0F0",
    opacity: 0.6,
  },
  unavailableTimeText: {
    color: "#999",
  },
  endTimeText: {
    fontSize: 10,
    fontWeight: "400",
    color: "#666",
    marginTop: 2,
    textAlign: "center",
  },
  selectedEndTimeText: {
    color: "#FFF",
  },
  noSlotsContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  noSlotsText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#666",
    textAlign: "center",
    marginBottom: 8,
  },
  noSlotsSubtext: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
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
