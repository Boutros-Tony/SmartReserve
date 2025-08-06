import { View, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { ThemedText } from "@/components/ThemedText";
import { Ionicons } from "@expo/vector-icons";
import { Calendar } from "react-native-calendars";
import moment from "moment";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "expo-router";
import { useThemeColor } from "@/hooks/useThemeColor";

const HOURS = Array.from({ length: 10 }, (_, i) => i + 9); // 9 AM to 7 PM
const TIME_SLOTS = HOURS.reduce((acc, hour) => {
  acc.push(`${hour}:00`, `${hour}:15`, `${hour}:30`, `${hour}:45`);
  return acc;
}, []);

export default function CalendarView({
  bookings,
  staff,
  selectedDate,
  onDateChange,
}) {
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState("all");
  const router = useRouter();

  // Ref for horizontal scroll view
  const tableScrollRef = useRef(null);

  const mainColor = useThemeColor({}, "mainColor");

  // Reset scroll position when staff filter changes
  useEffect(() => {
    if (tableScrollRef.current) {
      tableScrollRef.current.scrollTo({ x: 0, animated: false });
    }
  }, [selectedStaff]);

  const filteredStaff =
    selectedStaff === "all"
      ? staff
      : staff.filter((s) => s.id === selectedStaff);

  const getBookingsForTimeSlot = (staffMember, timeSlot) => {
    return bookings.filter((booking) => {
      const bookingTime = booking.bookingTime; // assuming format "HH:mm"
      const [hour, minute] = bookingTime.split(":");
      const slotHour = timeSlot.split(":")[0];
      const slotMinute = timeSlot.split(":")[1];

      // For staff filtering, check if booking belongs to this staff member
      const isBookingForStaff =
        booking.staff?.id === staffMember.id ||
        booking.staffId === staffMember.id;

      // For date filtering
      const isBookingForDate = booking.bookingDate === selectedDate;

      // For status filtering - only show confirmed bookings
      const isConfirmedBooking = booking.status !== "cancelled";

      // For time filtering - check if this time slot falls within the booking duration
      const bookingStartTime = moment(
        `${selectedDate} ${booking.bookingTime}`,
        "YYYY-MM-DD HH:mm"
      );
      const slotTime = moment(
        `${selectedDate} ${timeSlot}`,
        "YYYY-MM-DD HH:mm"
      );
      const bookingDuration = booking.service?.duration || 30;
      const bookingEndTime = bookingStartTime
        .clone()
        .add(bookingDuration, "minutes");

      // Check if this time slot falls within the booking's duration
      const isTimeSlotInBooking =
        slotTime.isSameOrAfter(bookingStartTime) &&
        slotTime.isBefore(bookingEndTime);

      return (
        isBookingForStaff &&
        isBookingForDate &&
        isConfirmedBooking &&
        isTimeSlotInBooking
      );
    });
  };

  const handleBookingPress = (booking) => {
    router.push(`/admin/bookings/${booking.bookingId}`);
  };

  return (
    <View style={styles.container}>
      {/* Date and Staff Filter Header */}
      <View style={styles.filterHeader}>
        <TouchableOpacity
          style={styles.dateSelector}
          onPress={() => setShowCalendar(!showCalendar)}
        >
          <ThemedText style={styles.dateText}>
            {moment(selectedDate).format("MMM D, YYYY")}
          </ThemedText>
          <Ionicons
            name={showCalendar ? "chevron-up" : "chevron-down"}
            size={20}
            color="#4B5563"
          />
        </TouchableOpacity>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.staffFilter}
        >
          <TouchableOpacity
            key="all-staff"
            style={[
              styles.staffChip,
              selectedStaff === "all" && styles.selectedStaffChip,
              selectedStaff === "all" && { backgroundColor: mainColor },
            ]}
            onPress={() => setSelectedStaff("all")}
          >
            <ThemedText
              style={[
                styles.staffChipText,
                selectedStaff === "all" && styles.selectedStaffChipText,
              ]}
            >
              All Staff
            </ThemedText>
          </TouchableOpacity>

          {staff.map((member) => (
            <TouchableOpacity
              key={member.id}
              style={[
                styles.staffChip,
                selectedStaff === member.id && styles.selectedStaffChip,
                selectedStaff === member.id && { backgroundColor: mainColor },
              ]}
              onPress={() => setSelectedStaff(member.id)}
            >
              <ThemedText
                style={[
                  styles.staffChipText,
                  selectedStaff === member.id && styles.selectedStaffChipText,
                ]}
              >
                {member.name}
              </ThemedText>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Calendar Popup */}
      {showCalendar && (
        <View style={styles.calendarContainer}>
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
              [selectedDate]: { selected: true, selectedColor: mainColor },
            }}
            onDayPress={(day) => {
              onDateChange(day.dateString);
              setShowCalendar(false);
            }}
          />
        </View>
      )}

      {/* Timeline View */}
      <ScrollView style={styles.timelineContainer}>
        <View style={styles.tableWrapper}>
          {/* Fixed Time Column */}
          <View style={styles.timeColumnWrapper}>
            <View style={styles.timeColumn}>
              <ThemedText style={styles.headerText}>Time</ThemedText>
            </View>
            {TIME_SLOTS.map((timeSlot) => (
              <View key={timeSlot} style={styles.timeCell}>
                <ThemedText style={styles.timeText}>{timeSlot}</ThemedText>
              </View>
            ))}
          </View>

          {/* Scrollable Table Content */}
          <ScrollView
            ref={tableScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            scrollEnabled={selectedStaff === "all"}
            style={styles.tableContentScrollView}
          >
            <View style={styles.tableContent}>
              {/* Staff Header */}
              <View style={styles.staffHeaderRow}>
                {filteredStaff.map((staffMember) => (
                  <View
                    key={staffMember.id}
                    style={[
                      styles.staffColumn,
                      selectedStaff === "all" && styles.fixedStaffColumn,
                    ]}
                  >
                    <View style={styles.staffHeader}>
                      <ThemedText style={styles.staffName}>
                        {staffMember.name}
                      </ThemedText>
                    </View>
                  </View>
                ))}
              </View>

              {/* Booking Rows */}
              {TIME_SLOTS.map((timeSlot) => (
                <View key={timeSlot} style={styles.bookingRow}>
                  {filteredStaff.map((staffMember) => {
                    const slotBookings = getBookingsForTimeSlot(
                      staffMember,
                      timeSlot
                    );
                    return (
                      <View
                        key={`${staffMember.id}-${timeSlot}`}
                        style={[
                          styles.bookingCell,
                          selectedStaff === "all" && styles.fixedBookingCell,
                        ]}
                      >
                        {slotBookings.map((booking) => {
                          // Only render the booking in its starting time slot to avoid duplicates
                          const bookingStartTime = moment(
                            `${selectedDate} ${booking.bookingTime}`,
                            "YYYY-MM-DD HH:mm"
                          );
                          const slotTime = moment(
                            `${selectedDate} ${timeSlot}`,
                            "YYYY-MM-DD HH:mm"
                          );
                          const isStartingSlot =
                            bookingStartTime.isSame(slotTime);

                          if (!isStartingSlot) {
                            // Show a visual continuation block for occupied slots
                            return (
                              <View
                                key={`${booking.bookingId}-continuation`}
                                style={[
                                  styles.bookingContinuation,
                                  {
                                    backgroundColor: `${mainColor}20`,
                                    borderLeftColor: mainColor,
                                  },
                                ]}
                              />
                            );
                          }

                          // Calculate booking duration and visual height
                          const bookingDuration =
                            booking.service?.duration || 30;
                          const slotsSpanned = Math.ceil(bookingDuration / 15);
                          const blockHeight = slotsSpanned * 40 - 6; // Account for margins

                          return (
                            <TouchableOpacity
                              key={booking.bookingId}
                              style={[
                                styles.bookingBlock,
                                {
                                  backgroundColor: `${mainColor}15`,
                                  borderLeftColor: mainColor,
                                  height: blockHeight,
                                },
                              ]}
                              onPress={() => handleBookingPress(booking)}
                              activeOpacity={0.8}
                            >
                              <View style={styles.bookingHeader}>
                                <ThemedText style={styles.bookingTimeRange}>
                                  {moment(booking.bookingTime, "HH:mm").format(
                                    "HH:mm"
                                  )}{" "}
                                  -{" "}
                                  {moment(booking.bookingTime, "HH:mm")
                                    .add(bookingDuration, "minutes")
                                    .format("HH:mm")}
                                </ThemedText>
                                <ThemedText style={styles.bookingDurationChip}>
                                  {bookingDuration}min
                                </ThemedText>
                              </View>

                              <ThemedText style={styles.bookingDetails}>
                                {booking.service?.label || "Unknown Service"} -{" "}
                                {booking.customerName}
                              </ThemedText>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  headerText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4B5563",
  },
  staffColumn: {
    flex: 1,
    minWidth: 120,
    borderLeftWidth: 1,
    borderLeftColor: "#E5E7EB",
  },
  staffHeader: {
    padding: 8,
    alignItems: "center",
  },
  staffName: {
    fontSize: 14,
    fontWeight: "600",
  },
  bookingCell: {
    flex: 1,
    minWidth: 120,
    borderLeftWidth: 1,
    borderLeftColor: "#E5E7EB",
  },
  bookingItem: {
    padding: 4,
    margin: 2,
    borderLeftWidth: 4,
    backgroundColor: "#F8F9FA",
    borderRadius: 4,
    position: "absolute",
    left: 2,
    right: 2,
    zIndex: 1,
  },
  bookingText: {
    fontSize: 12,
    fontWeight: "500",
  },
  bookingService: {
    fontSize: 10,
    color: "#6B7280",
  },
  bookingDuration: {
    fontSize: 10,
    color: "#6B7280",
  },
  filterHeader: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
  },
  dateSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    marginBottom: 12,
  },
  dateText: {
    fontSize: 16,
    fontWeight: "600",
  },
  staffFilter: {
    flexDirection: "row",
    paddingVertical: 8,
  },
  staffChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    marginRight: 8,
  },
  selectedStaffChip: {},
  staffChipText: {
    fontSize: 14,
    color: "#4B5563",
  },
  selectedStaffChipText: {
    color: "#FFFFFF",
  },
  calendarContainer: {
    position: "absolute",
    top: 80,
    left: 16,
    right: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    zIndex: 1000,
  },
  timelineContainer: {
    flex: 1,
  },
  tableWrapper: {
    flexDirection: "row",
  },
  timeColumnWrapper: {
    borderRightWidth: 1,
    borderRightColor: "#E5E7EB",
    backgroundColor: "#F9FAFB",
  },
  timeColumn: {
    width: 60,
    padding: 8,
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  timeCell: {
    width: 60,
    height: 40,
    paddingHorizontal: 8,
    justifyContent: "center",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  tableContentScrollView: {
    flex: 1,
  },
  tableContent: {
    flex: 1,
  },
  staffHeaderRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    backgroundColor: "#F9FAFB",
  },
  bookingRow: {
    flexDirection: "row",
    height: 40,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  fixedStaffColumn: {
    width: 150,
    flex: 0,
  },
  fixedBookingCell: {
    width: 150,
    flex: 0,
  },
  calendar: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
  },
  occupiedSlot: {
    flex: 1,
    height: 36,
    margin: 2,
    borderLeftWidth: 4,
    borderRadius: 4,
  },
  bookingBlock: {
    margin: 2,
    padding: 8,
    borderLeftWidth: 4,
    borderRadius: 6,
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  bookingContinuation: {
    flex: 1,
    height: 36,
    margin: 2,
    borderLeftWidth: 4,
    borderRadius: 4,
  },
  bookingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  bookingTimeRange: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1F2937",
  },
  bookingDurationChip: {
    fontSize: 9,
    fontWeight: "600",
    color: "#6B7280",
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  bookingDetails: {
    fontSize: 12,
    color: "#4B5563",
    fontWeight: "500",
  },
});
