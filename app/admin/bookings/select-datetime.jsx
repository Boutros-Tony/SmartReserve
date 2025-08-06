import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect } from "react";
import { Calendar } from "react-native-calendars";
import moment from "moment";
import { getBookedSlots } from "@/utils/bookingService";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function SelectDateTime() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [selectedDate, setSelectedDate] = useState(
    moment().format("YYYY-MM-DD")
  );
  const [selectedTime, setSelectedTime] = useState(null);
  const [bookedSlots, setBookedSlots] = useState({});
  const [loading, setLoading] = useState(true);

  const customer = JSON.parse(params.customer);
  const service = JSON.parse(params.service);
  const staff = JSON.parse(params.staff);

  const mainColor = useThemeColor({}, "mainColor");

  // Time slots from 9 AM to 8 PM
  const timeSlots = Array.from({ length: 22 }, (_, i) => {
    const hour = Math.floor(i / 2) + 9;
    const minute = i % 2 === 0 ? "00" : "30";
    return `${hour.toString().padStart(2, "0")}:${minute}`;
  });

  useEffect(() => {
    loadBookedSlots();
  }, [selectedDate]);

  const loadBookedSlots = async () => {
    setLoading(true);
    try {
      const result = await getBookedSlots(staff.id, selectedDate);
      if (result.success) {
        setBookedSlots(result.data || {});
      }
    } catch (error) {
      console.error("Error loading booked slots:", error);
    } finally {
      setLoading(false);
    }
  };

  const isSlotAvailable = (time) => {
    // Check if slot is already booked
    if (bookedSlots[time]) return false;

    // Check if slot is in the past
    if (selectedDate === moment().format("YYYY-MM-DD")) {
      const now = moment();
      const slotTime = moment(time, "HH:mm");
      if (slotTime.isBefore(now)) return false;
    }

    // Check if there's enough time for the service
    const endTime = moment(time, "HH:mm").add(service.duration, "minutes");
    const lastSlot = moment("20:00", "HH:mm");
    if (endTime.isAfter(lastSlot)) return false;

    return true;
  };

  const handleDateSelect = (date) => {
    setSelectedDate(date.dateString);
    setSelectedTime(null);
  };

  const handleTimeSelect = (time) => {
    setSelectedTime(time);
  };

  const handleContinue = () => {
    if (!selectedTime) return;

    router.push({
      pathname: "/admin/bookings/review",
      params: {
        ...params,
        date: selectedDate,
        time: selectedTime,
      },
    });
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
          <ThemedText style={styles.title}>Select Date & Time</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.bookingInfo}>
          <ThemedText style={styles.customerName}>
            Booking for:{" "}
            {customer.fullName ||
              `${customer.firstName || ""} ${customer.lastName || ""}`.trim()}
          </ThemedText>
          <ThemedText style={styles.serviceInfo}>
            {service.label} with {staff.name} • ${service.price} •{" "}
            {service.duration} mins
          </ThemedText>
        </View>

        <Calendar
          style={styles.calendar}
          minDate={moment().format("YYYY-MM-DD")}
          onDayPress={handleDateSelect}
          markedDates={{
            [selectedDate]: {
              selected: true,
              selectedColor: mainColor,
            },
          }}
          theme={{
            selectedDayBackgroundColor: mainColor,
            todayTextColor: mainColor,
            arrowColor: mainColor,
          }}
        />

        <View style={styles.timeContainer}>
          <ThemedText style={styles.timeTitle}>
            Available Times - {moment(selectedDate).format("MMM D, YYYY")}
          </ThemedText>
          <ScrollView style={styles.timeSlots}>
            <View style={styles.timeSlotsGrid}>
              {timeSlots.map((time) => (
                <TouchableOpacity
                  key={time}
                  style={[
                    styles.timeSlot,
                    selectedTime === time && { backgroundColor: mainColor },
                    !isSlotAvailable(time) && styles.unavailableTimeSlot,
                  ]}
                  onPress={() =>
                    isSlotAvailable(time) && handleTimeSelect(time)
                  }
                  disabled={!isSlotAvailable(time)}
                >
                  <ThemedText
                    style={[
                      styles.timeText,
                      selectedTime === time && styles.selectedTimeText,
                      !isSlotAvailable(time) && styles.unavailableTimeText,
                    ]}
                  >
                    {moment(time, "HH:mm").format("h:mm A")}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[
              styles.continueButton,
              { backgroundColor: mainColor },
              !selectedTime && styles.disabledButton,
            ]}
            onPress={handleContinue}
            disabled={!selectedTime}
          >
            <ThemedText style={styles.continueButtonText}>Continue</ThemedText>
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
  bookingInfo: {
    padding: 20,
    backgroundColor: "#F8F9FA",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  customerName: {
    fontSize: 16,
    color: "#6B7280",
    fontWeight: "500",
    marginBottom: 4,
  },
  serviceInfo: {
    fontSize: 14,
    color: "#6B7280",
  },
  calendar: {
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  timeContainer: {
    flex: 1,
    padding: 20,
  },
  timeTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 16,
  },
  timeSlots: {
    flex: 1,
  },
  timeSlotsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  timeSlot: {
    width: "31%",
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#F8F9FA",
    marginBottom: 10,
    alignItems: "center",
  },
  unavailableTimeSlot: {
    backgroundColor: "#F3F4F6",
    opacity: 0.5,
  },
  timeText: {
    fontSize: 14,
    color: "#1F2937",
  },
  selectedTimeText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  unavailableTimeText: {
    color: "#9CA3AF",
  },
  continueButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  disabledButton: {
    backgroundColor: "#9CA3AF",
  },
  continueButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
});
