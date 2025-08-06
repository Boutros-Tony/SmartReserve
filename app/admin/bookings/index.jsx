import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Animated,
  ActivityIndicator,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Calendar } from "react-native-calendars";
import { useState, useEffect } from "react";
import moment from "moment";
import { getAllBookings } from "@/utils/bookingService"; // We'll create this
import { getStaff } from "@/utils/staffUtils";
import CalendarView from "./CalendarView";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function ManageBookings() {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState(
    moment().format("YYYY-MM-DD")
  );
  const [bookings, setBookings] = useState({});
  const [dayBookings, setDayBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCalendarView, setIsCalendarView] = useState(false);
  const [staff, setStaff] = useState([]);

  const mainColor = useThemeColor({}, "mainColor");

  // Load all bookings
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [bookingsResult, staffResult] = await Promise.all([
        getAllBookings(),
        getStaff(),
      ]);

      if (bookingsResult.success) {
        // Format bookings for calendar marking - only include confirmed bookings
        const markedDates = {};
        const bookingsByDate = {};

        // Filter out cancelled bookings
        const confirmedBookings = bookingsResult.data.filter(
          (booking) => booking.status !== "cancelled"
        );

        confirmedBookings.forEach((booking) => {
          const date = booking.bookingDate;
          if (!bookingsByDate[date]) {
            bookingsByDate[date] = [];
          }
          bookingsByDate[date].push(booking);

          markedDates[date] = {
            marked: true,
            dotColor: mainColor,
            selected: date === selectedDate,
          };
        });

        setBookings(bookingsByDate);
        updateDayBookings(selectedDate, bookingsByDate);
      }
      if (staffResult.success) {
        setStaff(staffResult.data);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateDayBookings = (date, bookingData = bookings) => {
    setDayBookings(bookingData[date] || []);
  };

  const handleDayPress = (day) => {
    setSelectedDate(day.dateString);
    updateDayBookings(day.dateString);
  };

  const renderBooking = (booking) => (
    <TouchableOpacity
      key={booking.bookingId}
      style={styles.bookingCard}
      onPress={() => router.push(`/admin/bookings/${booking.bookingId}`)}
    >
      <View style={styles.bookingTime}>
        <ThemedText style={[styles.timeText, { color: mainColor }]}>
          {moment(booking.bookingTime, "HH:mm").format("h:mm A")}
        </ThemedText>
      </View>
      <View style={styles.bookingDetails}>
        <ThemedText style={styles.customerName}>
          {booking.customerName}
        </ThemedText>
        <ThemedText style={styles.serviceText}>
          {booking.service.label} with {booking.staff.name}
        </ThemedText>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#6B7280" />
    </TouchableOpacity>
  );

  const toggleView = () => {
    setIsCalendarView(!isCalendarView);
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
          <ThemedText style={styles.title}>Manage Bookings</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        {isCalendarView ? (
          <CalendarView
            bookings={dayBookings || []}
            staff={staff}
            selectedDate={selectedDate}
            onDateChange={(date) => {
              setSelectedDate(date);
              updateDayBookings(date);
            }}
          />
        ) : (
          <>
            <Calendar
              style={styles.calendar}
              theme={{
                backgroundColor: "#ffffff",
                calendarBackground: "#ffffff",
                textSectionTitleColor: "#b6c1cd",
                selectedDayBackgroundColor: mainColor,
                selectedDayTextColor: "#FFFFFF",
                todayTextColor: mainColor,
                dayTextColor: "#2d4150",
                textDisabledColor: "#d9e1e8",
                dotColor: mainColor,
                selectedDotColor: "#FFFFFF",
                arrowColor: mainColor,
                disabledArrowColor: "#d9e1e8",
                indicatorColor: mainColor,
              }}
              markedDates={{
                [selectedDate]: {
                  selected: true,
                  marked: bookings[selectedDate]?.length > 0,
                  dotColor: "white",
                },
                ...Object.keys(bookings).reduce(
                  (acc, date) => ({
                    ...acc,
                    [date]: {
                      marked: true,
                      dotColor: mainColor,
                      selected: date === selectedDate,
                    },
                  }),
                  {}
                ),
              }}
              onDayPress={handleDayPress}
            />

            <View style={styles.bookingsList}>
              <ThemedText style={styles.dateHeader}>
                {moment(selectedDate).format("MMMM D, YYYY")}
              </ThemedText>
              <ScrollView style={styles.scrollView}>
                {dayBookings.length > 0 ? (
                  dayBookings
                    .sort((a, b) =>
                      moment(a.bookingTime, "HH:mm").diff(
                        moment(b.bookingTime, "HH:mm")
                      )
                    )
                    .map(renderBooking)
                ) : (
                  <View style={styles.emptyState}>
                    <ThemedText style={styles.emptyText}>
                      No bookings for this date
                    </ThemedText>
                  </View>
                )}
              </ScrollView>
            </View>
          </>
        )}

        {/* Add Booking Button */}
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: mainColor }]}
          onPress={() =>
            router.push({
              pathname: "/admin/bookings/select-customer",
              params: { selectedDate },
            })
          }
        >
          <Ionicons name="add" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        {/* View Toggle Button */}
        <TouchableOpacity
          style={[styles.viewToggleButton, { backgroundColor: mainColor }]}
          onPress={toggleView}
        >
          <Ionicons
            name={isCalendarView ? "list" : "calendar"}
            size={24}
            color="#FFFFFF"
          />
        </TouchableOpacity>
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
  calendar: {
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    paddingBottom: 10,
  },
  bookingsList: {
    flex: 1,
    padding: 20,
  },
  dateHeader: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
  },
  scrollView: {
    flex: 1,
  },
  bookingCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    marginBottom: 12,
  },
  bookingTime: {
    marginRight: 16,
  },
  timeText: {
    fontSize: 14,
    fontWeight: "600",
  },
  bookingDetails: {
    flex: 1,
  },
  customerName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  serviceText: {
    fontSize: 14,
    color: "#6B7280",
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: "#6B7280",
  },
  addButton: {
    position: "absolute",
    left: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  viewToggleButton: {
    position: "absolute",
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
});
