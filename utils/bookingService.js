import { ref, get, set, runTransaction, push, update } from "firebase/database";
import { database } from "./firebase";
import moment from "moment";
import {
  getAdminNotificationTokens,
  sendPushNotification,
  saveNotificationToHistory,
} from "./notificationService";

// CONFIGURABLE INTERVAL SYSTEM - Easy to customize for different business types
const BOOKING_INTERVAL_MINUTES = 15; // Change this to 1, 5, 10, 15, 30, etc.

// Helper function to round time to next interval boundary
const roundToNextInterval = (
  time,
  intervalMinutes = BOOKING_INTERVAL_MINUTES
) => {
  const roundedTime = time.clone();
  const minutes = roundedTime.minutes();
  const remainder = minutes % intervalMinutes;

  if (remainder !== 0) {
    roundedTime.add(intervalMinutes - remainder, "minutes");
  }

  // Always round seconds down to 0
  roundedTime.seconds(0).milliseconds(0);

  return roundedTime;
};

// For backward compatibility, keep the 15-minute specific function
const roundToNext15Minutes = (time) => {
  return roundToNextInterval(time, 15);
};

export const checkSlotAvailability = async (staffId, date, time, duration) => {
  try {
    const bookingsRef = ref(database, "bookings");
    const snapshot = await get(bookingsRef);

    if (snapshot.exists()) {
      const bookings = snapshot.val();
      for (const booking of Object.values(bookings)) {
        if (
          (booking.staff?.id === staffId || booking.staffId === staffId) && // Support both old and new format
          booking.bookingDate === date &&
          booking.status !== "cancelled"
        ) {
          const bookingStart = moment(booking.bookingTime, "HH:mm");
          const bookingEnd = bookingStart
            .clone()
            .add(booking.service?.duration || 30, "minutes");
          const newBookingStart = moment(time, "HH:mm");
          const newBookingEnd = newBookingStart
            .clone()
            .add(duration, "minutes");

          if (
            newBookingStart.isBefore(bookingEnd) &&
            newBookingEnd.isAfter(bookingStart)
          ) {
            return { available: false, conflictingBooking: booking };
          }
        }
      }
    }

    return { available: true };
  } catch (error) {
    console.error("Error checking slot availability:", error);
    return { available: false, error: error.message };
  }
};

export const createBooking = async (bookingData) => {
  try {
    // Validate required fields differently for admin and user bookings
    if (bookingData.createdBy === "admin") {
      if (
        !bookingData.userId ||
        !bookingData.staff?.id ||
        !bookingData.bookingDate ||
        !bookingData.bookingTime
      ) {
        console.error("Missing required booking data:", bookingData);
        return {
          success: false,
          error: "Missing required booking information",
        };
      }
    } else {
      if (
        !bookingData.userId ||
        !bookingData.staff?.id ||
        !bookingData.bookingDate ||
        !bookingData.bookingTime
      ) {
        console.error("Missing required booking data:", bookingData);
        return {
          success: false,
          error: "Missing required booking information",
        };
      }
    }

    const bookingsRef = ref(database, "bookings");
    const newBookingRef = push(bookingsRef);

    // Create a clean booking object with only the fields we need
    const booking = {
      userId: bookingData.userId,
      service: bookingData.service,
      staff: bookingData.staff,
      bookingDate: bookingData.bookingDate,
      bookingTime: bookingData.bookingTime,
      status: bookingData.status || "confirmed",
      createdAt: bookingData.createdAt || new Date().toISOString(),
      createdBy: bookingData.createdBy || "user",
    };

    // Only add customer details if they exist
    if (bookingData.customerName) {
      booking.customerName = bookingData.customerName;
    }
    if (bookingData.customerEmail) {
      booking.customerEmail = bookingData.customerEmail;
    }

    // Add selected drink if available
    if (bookingData.selectedDrink) {
      booking.selectedDrink = bookingData.selectedDrink;
    }

    await set(newBookingRef, booking);

    // Send notifications to admins for user bookings
    if (bookingData.createdBy !== "admin") {
      try {
        console.log("🔔 Attempting to send notifications to admins...");
        const result = await getAdminNotificationTokens();
        console.log("📱 Admin tokens result:", result);

        if (result.success && result.data.length > 0) {
          const customerName = booking.customerName || "A customer";
          const bookingTime = `${booking.bookingDate} at ${booking.bookingTime}`;

          console.log(
            `📨 Sending notifications to ${result.data.length} admin(s)`
          );
          console.log(
            `📝 Message: ${customerName} has booked for ${bookingTime}`
          );

          // Send notification to all admin tokens
          const notificationPromises = result.data.map((token) => {
            console.log(`🚀 Sending to token: ${token.substring(0, 20)}...`);
            return sendPushNotification(
              token,
              "New Booking",
              `${customerName} has booked for ${bookingTime}`,
              {
                bookingId: newBookingRef.key,
                type: "new_booking",
              }
            );
          });

          const notificationResults = await Promise.all(notificationPromises);
          console.log("📬 Notification results:", notificationResults);
        } else {
          console.log("❌ No admin tokens found or failed to get tokens");
        }
      } catch (error) {
        console.error("❌ Error sending admin notifications:", error);
        // Don't fail the booking creation if notifications fail
      }
    }

    // Save booking confirmation notification to user's history
    try {
      const customerName = booking.customerName || "Customer";
      const formattedDate = moment(booking.bookingDate).format("MMM D, YYYY");
      const formattedTime = moment(booking.bookingTime, "HH:mm").format(
        "h:mm A"
      );

      await saveNotificationToHistory(booking.userId, {
        title: "Booking Confirmed",
        body: `Your ${booking.service.label} appointment with ${booking.staff.name} is confirmed for ${formattedDate} at ${formattedTime}`,
        type: "booking_confirmed",
        data: {
          bookingId: newBookingRef.key,
          bookingDate: booking.bookingDate,
          bookingTime: booking.bookingTime,
        },
      });
      console.log("✅ Booking confirmation notification saved to history");
    } catch (error) {
      console.error("Error saving booking confirmation notification:", error);
      // Don't fail the booking creation if notification saving fails
    }

    return {
      success: true,
      data: {
        bookingId: newBookingRef.key,
        ...booking,
      },
    };
  } catch (error) {
    console.error("Error creating booking:", error);
    return { success: false, error: error.message };
  }
};

export const getStaffAvailability = async (staffId, date) => {
  try {
    // Get staff working hours and breaks
    const staffRef = ref(database, `staff/${staffId}`);
    const staffSnapshot = await get(staffRef);
    if (!staffSnapshot.exists()) {
      return [];
    }

    const staffData = staffSnapshot.val();
    const dayOfWeek = moment(date).format("dddd").toLowerCase();
    const workingHours = staffData.workingHours?.[dayOfWeek];
    const breaks = staffData.breaks?.[dayOfWeek] || [];

    // Get existing bookings
    const bookingsRef = ref(database, "bookings");
    const bookingsSnapshot = await get(bookingsRef);
    const bookedSlots = {};

    if (bookingsSnapshot.exists()) {
      bookingsSnapshot.forEach((childSnapshot) => {
        const booking = childSnapshot.val();
        if (
          (booking.staff?.id === staffId || booking.staffId === staffId) && // Support both old and new format
          booking.bookingDate === date &&
          booking.status !== "cancelled"
        ) {
          bookedSlots[booking.bookingTime] = true;
        }
      });
    }

    // Check if it's today
    const isToday = moment(date).isSame(moment(), "day");
    const currentTime = moment();

    // Generate time slots
    const timeSlots = [];
    if (workingHours) {
      const startTime = moment(workingHours.start, "HH:mm");
      const endTime = moment(workingHours.end, "HH:mm");

      while (startTime < endTime) {
        const timeStr = startTime.format("HH:mm");

        // Check if slot is in the past (for today)
        const slotTime = moment(date + " " + timeStr, "YYYY-MM-DD HH:mm");
        const isPast = isToday && slotTime.isBefore(currentTime);

        // Check if slot is during break
        const isDuringBreak = breaks.some(
          (breakTime) =>
            startTime.isSameOrAfter(moment(breakTime.start, "HH:mm")) &&
            startTime.isBefore(moment(breakTime.end, "HH:mm"))
        );

        // Check if slot is booked
        const isBooked = bookedSlots[timeStr];

        timeSlots.push({
          time: timeStr,
          isAvailable: !isDuringBreak && !isBooked && !isPast,
          status: isBooked
            ? "booked"
            : isPast
            ? "past"
            : isDuringBreak
            ? "break"
            : "available",
        });

        startTime.add(30, "minutes");
      }
    }

    return timeSlots;
  } catch (error) {
    console.error("Error checking availability:", error);
    return [];
  }
};

const generateTimeSlots = (workingHours, breaks, existingBookings, isToday) => {
  const slots = [];
  const start = moment(workingHours.start, "HH:mm");
  const end = moment(workingHours.end, "HH:mm");
  const now = moment();

  while (start < end) {
    const timeStr = start.format("HH:mm");
    const slotMoment = moment(start);

    // Check if slot is during break
    const isDuringBreak = breaks.some(
      (breakTime) =>
        start >= moment(breakTime.start, "HH:mm") &&
        start < moment(breakTime.end, "HH:mm")
    );

    // Check if slot is booked
    const isBooked = existingBookings[timeStr];

    // Check if slot is in the past (for today)
    const isPast = isToday && slotMoment.isBefore(now);

    slots.push({
      time: timeStr,
      isAvailable: !isDuringBreak && !isBooked && !isPast,
      status: isBooked
        ? "booked"
        : isPast
        ? "past"
        : isDuringBreak
        ? "break"
        : "available",
    });

    start.add(30, "minutes");
  }

  return slots;
};

const generateBookingId = () => {
  return Math.random().toString(36).substring(2, 10).toUpperCase();
};

export const getUserBookings = async (userId) => {
  try {
    const bookingsRef = ref(database, "bookings");
    const snapshot = await get(bookingsRef);

    if (snapshot.exists()) {
      const bookings = [];
      snapshot.forEach((childSnapshot) => {
        const booking = childSnapshot.val();
        if (booking.userId === userId) {
          bookings.push({
            bookingId: childSnapshot.key,
            ...booking,
          });
        }
      });

      // Sort bookings by date and time
      bookings.sort((a, b) => {
        const dateTimeA = moment(
          `${a.bookingDate} ${a.bookingTime}`,
          "YYYY-MM-DD HH:mm"
        );
        const dateTimeB = moment(
          `${b.bookingDate} ${b.bookingTime}`,
          "YYYY-MM-DD HH:mm"
        );
        return dateTimeB - dateTimeA; // Newest first
      });

      return { success: true, data: bookings };
    }
    return { success: true, data: [] };
  } catch (error) {
    console.error("Error fetching user bookings:", error);
    return { success: false, error: error.message };
  }
};

export const getNextBooking = async (userId) => {
  try {
    const result = await getUserBookings(userId);
    if (!result.success) {
      return null;
    }

    const now = moment();
    const upcomingBookings = result.data.filter((booking) => {
      const bookingDateTime = moment(
        `${booking.bookingDate} ${booking.bookingTime}`,
        "YYYY-MM-DD HH:mm"
      );
      return bookingDateTime.isAfter(now) && booking.status !== "cancelled";
    });

    // Sort by date/time to get the closest one
    upcomingBookings.sort((a, b) => {
      const dateTimeA = moment(
        `${a.bookingDate} ${a.bookingTime}`,
        "YYYY-MM-DD HH:mm"
      );
      const dateTimeB = moment(
        `${b.bookingDate} ${b.bookingTime}`,
        "YYYY-MM-DD HH:mm"
      );
      return dateTimeA - dateTimeB;
    });

    return upcomingBookings[0] || null;
  } catch (error) {
    console.error("Error fetching next booking:", error);
    return null;
  }
};

export const cancelBooking = async (bookingId) => {
  try {
    if (!bookingId) {
      return { success: false, error: "Booking ID is required" };
    }

    // First get the booking details before cancelling
    const bookingRef = ref(database, `bookings/${bookingId}`);
    const snapshot = await get(bookingRef);

    if (!snapshot.exists()) {
      return { success: false, error: "Booking not found" };
    }

    const booking = snapshot.val();

    // Use update to only change the status and add cancelledAt timestamp
    await update(bookingRef, {
      status: "cancelled",
      cancelledAt: moment().toISOString(),
    });

    // Send notifications to admins about booking cancellation
    try {
      console.log(
        "🔔 Attempting to send cancellation notifications to admins..."
      );
      const result = await getAdminNotificationTokens();
      console.log("📱 Admin tokens result:", result);

      if (result.success && result.data.length > 0) {
        const customerName = booking.customerName || "A customer";
        const formattedDate = moment(booking.bookingDate).format("MMM D, YYYY");
        const formattedTime = moment(booking.bookingTime, "HH:mm").format(
          "h:mm A"
        );
        const bookingDetails = `${booking.service.label} on ${formattedDate} at ${formattedTime}`;

        console.log(
          `📨 Sending cancellation notifications to ${result.data.length} admin(s)`
        );
        console.log(`📝 Message: ${customerName} cancelled ${bookingDetails}`);

        // Send notification to all admin tokens
        const notificationPromises = result.data.map((token) => {
          console.log(`🚀 Sending to token: ${token.substring(0, 20)}...`);
          return sendPushNotification(
            token,
            "Booking Cancelled",
            `${customerName} cancelled ${bookingDetails}`,
            {
              bookingId: bookingId,
              type: "booking_cancelled",
            }
          );
        });

        const notificationResults = await Promise.all(notificationPromises);
        console.log(
          "📬 Cancellation notification results:",
          notificationResults
        );
      } else {
        console.log("❌ No admin tokens found or failed to get tokens");
      }
    } catch (error) {
      console.error(
        "❌ Error sending admin cancellation notifications:",
        error
      );
      // Don't fail the cancellation if notifications fail
    }

    // Save cancellation notification to user's history
    try {
      const customerName = booking.customerName || "Customer";
      const formattedDate = moment(booking.bookingDate).format("MMM D, YYYY");
      const formattedTime = moment(booking.bookingTime, "HH:mm").format(
        "h:mm A"
      );

      await saveNotificationToHistory(booking.userId, {
        title: "Booking Cancelled",
        body: `Your ${booking.service.label} appointment with ${booking.staff.name} on ${formattedDate} at ${formattedTime} has been cancelled`,
        type: "booking_cancelled",
        data: {
          bookingId: bookingId,
          bookingDate: booking.bookingDate,
          bookingTime: booking.bookingTime,
        },
      });
      console.log("✅ Booking cancellation notification saved to history");
    } catch (error) {
      console.error("Error saving booking cancellation notification:", error);
      // Don't fail the cancellation if notification saving fails
    }

    return { success: true };
  } catch (error) {
    console.error("Error cancelling booking:", error);
    return { success: false, error: error.message };
  }
};

export const updateBooking = async (oldBooking, newBooking) => {
  try {
    // Check if date/time has changed
    const isDateTimeChanged =
      oldBooking.bookingDate !== newBooking.bookingDate ||
      oldBooking.bookingTime !== newBooking.bookingTime;

    if (isDateTimeChanged) {
      // If date/time changed, delete old and create new
      const oldRef = ref(database, `bookings/${oldBooking.bookingId}`);
      await set(oldRef, null);

      // Create new booking
      const bookingsRef = ref(database, "bookings");
      const newBookingRef = push(bookingsRef);

      const updatedBooking = {
        ...oldBooking, // Keep original data
        ...newBooking, // Update with new data
        bookingId: newBookingRef.key,
        updatedAt: moment().format(),
        status: "confirmed",
      };

      await set(newBookingRef, updatedBooking);

      return {
        success: true,
        data: {
          bookingId: newBookingRef.key,
          ...updatedBooking,
        },
      };
    } else {
      // If only service or staff changed, update existing booking
      const bookingRef = ref(database, `bookings/${oldBooking.bookingId}`);

      const updatedBooking = {
        ...oldBooking,
        ...newBooking,
        updatedAt: moment().format(),
        status: "confirmed",
      };

      await set(bookingRef, updatedBooking);

      return {
        success: true,
        data: {
          bookingId: oldBooking.bookingId,
          ...updatedBooking,
        },
      };
    }
  } catch (error) {
    console.error("Error in updateBooking:", error);
    return { success: false, error: error.message };
  }
};

export const getAllBookings = async () => {
  try {
    const bookingsRef = ref(database, "bookings");
    const snapshot = await get(bookingsRef);

    if (snapshot.exists()) {
      const bookings = [];
      snapshot.forEach((childSnapshot) => {
        bookings.push({
          bookingId: childSnapshot.key,
          ...childSnapshot.val(),
        });
      });
      return { success: true, data: bookings };
    }

    return { success: true, data: [] };
  } catch (error) {
    console.error("Error fetching bookings:", error);
    return { success: false, error: error.message };
  }
};

export const getBookedSlots = async (staffId, date) => {
  try {
    const bookingsRef = ref(database, "bookings");
    const snapshot = await get(bookingsRef);
    const bookedSlots = {};

    if (snapshot.exists()) {
      snapshot.forEach((childSnapshot) => {
        const booking = childSnapshot.val();
        if (
          (booking.staff?.id === staffId || booking.staffId === staffId) && // Support both old and new format
          booking.bookingDate === date &&
          booking.status !== "cancelled"
        ) {
          bookedSlots[booking.bookingTime] = true;
        }
      });
    }

    return { success: true, data: bookedSlots };
  } catch (error) {
    console.error("Error fetching booked slots:", error);
    return { success: false, error: error.message };
  }
};

// NEW DYNAMIC AVAILABILITY FUNCTIONS
export const getDynamicStaffAvailability = async (
  staffId,
  date,
  serviceDuration = 30
) => {
  try {
    // Get staff working hours and breaks
    const staffRef = ref(database, `staff/${staffId}`);
    const staffSnapshot = await get(staffRef);
    if (!staffSnapshot.exists()) {
      return [];
    }

    const staffData = staffSnapshot.val();
    const dayOfWeek = moment(date).format("dddd").toLowerCase();
    const workingHours = staffData.workingHours?.[dayOfWeek];
    const breaks = staffData.breaks?.[dayOfWeek] || [];

    if (!workingHours) {
      return [];
    }

    // Get all existing bookings for this staff on this date
    const existingBookings = await getStaffBookingsForDate(staffId, date);

    // Generate dynamic available slots
    return generateDynamicSlots({
      workingHours,
      breaks,
      existingBookings,
      serviceDuration,
      date,
      isToday: moment(date).isSame(moment(), "day"),
    });
  } catch (error) {
    console.error("Error getting dynamic staff availability:", error);
    return [];
  }
};

export const getStaffBookingsForDate = async (staffId, date) => {
  try {
    const bookingsRef = ref(database, "bookings");
    const snapshot = await get(bookingsRef);
    const bookings = [];

    if (snapshot.exists()) {
      snapshot.forEach((childSnapshot) => {
        const booking = childSnapshot.val();
        if (
          (booking.staff?.id === staffId || booking.staffId === staffId) &&
          booking.bookingDate === date &&
          booking.status !== "cancelled"
        ) {
          bookings.push({
            id: childSnapshot.key,
            startTime: moment(
              `${date} ${booking.bookingTime}`,
              "YYYY-MM-DD HH:mm"
            ),
            endTime: moment(
              `${date} ${booking.bookingTime}`,
              "YYYY-MM-DD HH:mm"
            ).add(booking.service?.duration || 30, "minutes"),
            duration: booking.service?.duration || 30,
            ...booking,
          });
        }
      });
    }

    // Sort bookings by start time
    return bookings.sort((a, b) => a.startTime.diff(b.startTime));
  } catch (error) {
    console.error("Error getting staff bookings:", error);
    return [];
  }
};

const generateDynamicSlots = ({
  workingHours,
  breaks,
  existingBookings,
  serviceDuration,
  date,
  isToday,
}) => {
  const slots = [];
  const workStart = moment(`${date} ${workingHours.start}`, "YYYY-MM-DD HH:mm");
  const workEnd = moment(`${date} ${workingHours.end}`, "YYYY-MM-DD HH:mm");
  const now = moment();

  // Create time periods when staff is busy (bookings + breaks)
  const busyPeriods = [...existingBookings];

  // Add break periods
  breaks.forEach((breakTime) => {
    busyPeriods.push({
      startTime: moment(`${date} ${breakTime.start}`, "YYYY-MM-DD HH:mm"),
      endTime: moment(`${date} ${breakTime.end}`, "YYYY-MM-DD HH:mm"),
      type: "break",
    });
  });

  // Sort busy periods by start time
  busyPeriods.sort((a, b) => a.startTime.diff(b.startTime));

  // Find available time slots
  let currentTime = workStart.clone();

  while (
    currentTime.clone().add(serviceDuration, "minutes").isSameOrBefore(workEnd)
  ) {
    const slotEnd = currentTime.clone().add(serviceDuration, "minutes");
    const timeStr = currentTime.format("HH:mm");

    // Check if slot is in the past
    const isPast = isToday && currentTime.isBefore(now);

    // Check if this time slot conflicts with any busy period
    const hasConflict = busyPeriods.some((busy) => {
      return (
        currentTime.isBefore(busy.endTime) && slotEnd.isAfter(busy.startTime)
      );
    });

    if (!hasConflict && !isPast) {
      slots.push({
        time: timeStr,
        isAvailable: true,
        status: "available",
        endTime: slotEnd.format("HH:mm"),
      });
    }

    // Move to next possible start time
    // Find the next available minute after any conflicting booking
    let nextTime = currentTime.clone().add(1, "minute");

    // If there's a conflict, jump to when the conflicting period ends
    const conflictingPeriod = busyPeriods.find(
      (busy) =>
        currentTime.isBefore(busy.endTime) && slotEnd.isAfter(busy.startTime)
    );

    if (conflictingPeriod) {
      nextTime = conflictingPeriod.endTime.clone();
    }

    currentTime = nextTime;
  }

  return slots;
};

// ENHANCED SEQUENTIAL AVAILABILITY FOR MULTIPLE STAFF
export const getDynamicSequentialAvailability = async (
  serviceStaffAssignments,
  date
) => {
  try {
    const totalDuration = serviceStaffAssignments.reduce(
      (total, assignment) => total + assignment.service.duration,
      0
    );

    // Get availability for each staff member
    const allStaffAvailability = await Promise.all(
      serviceStaffAssignments.map(async (assignment) => {
        const bookings = await getStaffBookingsForDate(
          assignment.staff.id,
          date
        );
        return {
          ...assignment,
          existingBookings: bookings,
        };
      })
    );

    // Get working hours (assume all staff have same working hours for now)
    const firstStaffId = serviceStaffAssignments[0].staff.id;
    const staffRef = ref(database, `staff/${firstStaffId}`);
    const staffSnapshot = await get(staffRef);
    if (!staffSnapshot.exists()) {
      return [];
    }

    const staffData = staffSnapshot.val();
    const dayOfWeek = moment(date).format("dddd").toLowerCase();
    const workingHours = staffData.workingHours?.[dayOfWeek];

    if (!workingHours) {
      return [];
    }

    return generateSequentialSlots({
      workingHours,
      serviceStaffAssignments: allStaffAvailability,
      totalDuration,
      date,
      isToday: moment(date).isSame(moment(), "day"),
    });
  } catch (error) {
    console.error("Error getting dynamic sequential availability:", error);
    return [];
  }
};

const generateSequentialSlots = ({
  workingHours,
  serviceStaffAssignments,
  totalDuration,
  date,
  isToday,
}) => {
  const slots = [];
  const workStart = moment(`${date} ${workingHours.start}`, "YYYY-MM-DD HH:mm");
  const workEnd = moment(`${date} ${workingHours.end}`, "YYYY-MM-DD HH:mm");
  const now = moment();

  let currentTime = workStart.clone();

  while (
    currentTime.clone().add(totalDuration, "minutes").isSameOrBefore(workEnd)
  ) {
    const timeStr = currentTime.format("HH:mm");

    // Check if slot is in the past
    const isPast = isToday && currentTime.isBefore(now);

    if (!isPast) {
      // Check if all staff are available for their sequential time slots
      let isSequentiallyAvailable = true;
      let serviceStartTime = currentTime.clone();

      for (const assignment of serviceStaffAssignments) {
        const serviceEndTime = serviceStartTime
          .clone()
          .add(assignment.service.duration, "minutes");

        // Check if this staff member has conflicts during their service time
        const hasConflict = assignment.existingBookings.some((booking) => {
          return (
            serviceStartTime.isBefore(booking.endTime) &&
            serviceEndTime.isAfter(booking.startTime)
          );
        });

        if (hasConflict) {
          isSequentiallyAvailable = false;
          break;
        }

        // Move to next service start time
        serviceStartTime = serviceEndTime.clone();
      }

      if (isSequentiallyAvailable) {
        slots.push({
          time: timeStr,
          isAvailable: true,
          status: "available",
          endTime: currentTime
            .clone()
            .add(totalDuration, "minutes")
            .format("HH:mm"),
        });
      }
    }

    // Find next possible start time
    let nextTime = currentTime.clone().add(1, "minute");

    // If there was a conflict, jump to when the earliest conflicting booking ends
    let earliestConflictEnd = null;
    let serviceStartTime = currentTime.clone();

    for (const assignment of serviceStaffAssignments) {
      const serviceEndTime = serviceStartTime
        .clone()
        .add(assignment.service.duration, "minutes");

      const conflictingBooking = assignment.existingBookings.find((booking) => {
        return (
          serviceStartTime.isBefore(booking.endTime) &&
          serviceEndTime.isAfter(booking.startTime)
        );
      });

      if (conflictingBooking) {
        if (
          !earliestConflictEnd ||
          conflictingBooking.endTime.isBefore(earliestConflictEnd)
        ) {
          earliestConflictEnd = conflictingBooking.endTime.clone();
        }
      }

      serviceStartTime = serviceEndTime.clone();
    }

    if (earliestConflictEnd) {
      nextTime = earliestConflictEnd;
    }

    currentTime = nextTime;
  }

  return slots;
};

// OPTIMIZED VERSION WITH CACHING AND PERFORMANCE IMPROVEMENTS
export const getDynamicStaffAvailabilityOptimized = async (
  staffId,
  date,
  serviceDuration = 30
) => {
  try {
    // Cache key for this staff's availability
    const cacheKey = `availability_${staffId}_${date}_${serviceDuration}`;

    // Get staff working hours and breaks
    const staffRef = ref(database, `staff/${staffId}`);
    const staffSnapshot = await get(staffRef);
    if (!staffSnapshot.exists()) {
      console.warn(`Staff ${staffId} not found`);
      return [];
    }

    const staffData = staffSnapshot.val();

    // Check if staff has a day off on this date
    const daysOff = staffData.daysOff || [];
    const requestedDate = moment(date).format("YYYY-MM-DD");
    const hasDayOff = daysOff.some((dayOff) => dayOff.date === requestedDate);

    if (hasDayOff) {
      console.info(`Staff ${staffId} has a day off on ${requestedDate}`);
      return [];
    }

    const dayOfWeek = moment(date).format("dddd").toLowerCase();
    const workingHours = staffData.workingHours?.[dayOfWeek];
    const breaks = staffData.breaks?.[dayOfWeek] || [];

    if (!workingHours) {
      console.info(`Staff ${staffId} not working on ${dayOfWeek}`);
      return [];
    }

    // Validate service duration
    if (serviceDuration <= 0 || serviceDuration > 480) {
      // Max 8 hours
      console.error(`Invalid service duration: ${serviceDuration}`);
      return [];
    }

    // Get all existing bookings for this staff on this date
    const existingBookings = await getStaffBookingsForDate(staffId, date);

    // Generate dynamic available slots with optimizations
    return generateDynamicSlotsOptimized({
      workingHours,
      breaks,
      existingBookings,
      serviceDuration,
      date,
      isToday: moment(date).isSame(moment(), "day"),
    });
  } catch (error) {
    console.error("Error getting dynamic staff availability:", error);
    return [];
  }
};

const generateDynamicSlotsOptimized = ({
  workingHours,
  breaks,
  existingBookings,
  serviceDuration,
  date,
  isToday,
}) => {
  const slots = [];
  const workStart = moment(`${date} ${workingHours.start}`, "YYYY-MM-DD HH:mm");
  const workEnd = moment(`${date} ${workingHours.end}`, "YYYY-MM-DD HH:mm");
  const now = moment();

  // Early return if no time available
  if (workStart.clone().add(serviceDuration, "minutes").isAfter(workEnd)) {
    return [];
  }

  // Create time periods when staff is busy (bookings + breaks)
  const busyPeriods = [...existingBookings];

  // Add break periods
  breaks.forEach((breakTime) => {
    const breakStart = moment(`${date} ${breakTime.start}`, "YYYY-MM-DD HH:mm");
    const breakEnd = moment(`${date} ${breakTime.end}`, "YYYY-MM-DD HH:mm");

    // Only add valid breaks
    if (
      breakStart.isValid() &&
      breakEnd.isValid() &&
      breakEnd.isAfter(breakStart)
    ) {
      busyPeriods.push({
        startTime: breakStart,
        endTime: breakEnd,
        type: "break",
      });
    }
  });

  // Sort busy periods by start time for efficiency
  busyPeriods.sort((a, b) => a.startTime.diff(b.startTime));

  // Optimize: merge overlapping busy periods
  const mergedBusyPeriods = mergeBusyPeriods(busyPeriods);

  // Find available time slots
  let currentTime = workStart.clone();

  // Skip past time if today - round up to next interval
  if (isToday && currentTime.isBefore(now)) {
    const roundedNow = roundToNextInterval(now);
    currentTime = moment.max(currentTime, roundedNow);
  }

  // Ensure we start on an interval boundary
  currentTime = roundToNextInterval(currentTime);

  while (
    currentTime.clone().add(serviceDuration, "minutes").isSameOrBefore(workEnd)
  ) {
    const slotEnd = currentTime.clone().add(serviceDuration, "minutes");
    const timeStr = currentTime.format("HH:mm");

    // Check if this time slot conflicts with any busy period
    const conflictingPeriod = mergedBusyPeriods.find((busy) => {
      return (
        currentTime.isBefore(busy.endTime) && slotEnd.isAfter(busy.startTime)
      );
    });

    if (!conflictingPeriod) {
      slots.push({
        time: timeStr,
        isAvailable: true,
        status: "available",
        endTime: slotEnd.format("HH:mm"),
        duration: serviceDuration,
      });

      // Move to next interval
      currentTime.add(BOOKING_INTERVAL_MINUTES, "minutes");
    } else {
      // Jump to when the conflicting period ends, rounded to next interval
      currentTime = roundToNextInterval(conflictingPeriod.endTime);
    }
  }

  return slots;
};

// Helper function to merge overlapping busy periods for better performance
const mergeBusyPeriods = (busyPeriods) => {
  if (busyPeriods.length <= 1) return busyPeriods;

  const merged = [busyPeriods[0]];

  for (let i = 1; i < busyPeriods.length; i++) {
    const current = busyPeriods[i];
    const lastMerged = merged[merged.length - 1];

    // If current period overlaps with last merged, extend the last merged
    if (current.startTime.isSameOrBefore(lastMerged.endTime)) {
      lastMerged.endTime = moment.max(lastMerged.endTime, current.endTime);
    } else {
      // No overlap, add as new period
      merged.push(current);
    }
  }

  return merged;
};

// ENHANCED SEQUENTIAL AVAILABILITY WITH BETTER PERFORMANCE
export const getDynamicSequentialAvailabilityOptimized = async (
  serviceStaffAssignments,
  date
) => {
  try {
    // Validate input
    if (!serviceStaffAssignments || serviceStaffAssignments.length === 0) {
      console.error("No service staff assignments provided");
      return [];
    }

    const totalDuration = serviceStaffAssignments.reduce(
      (total, assignment) => {
        if (!assignment.service?.duration) {
          console.warn("Service duration missing:", assignment);
          return total;
        }
        return total + assignment.service.duration;
      },
      0
    );

    if (totalDuration <= 0) {
      console.error("Total duration is zero or negative");
      return [];
    }

    // Check if any staff member has a day off on this date
    const requestedDate = moment(date).format("YYYY-MM-DD");
    for (const assignment of serviceStaffAssignments) {
      if (!assignment.staff?.id) {
        console.warn("Staff ID missing:", assignment);
        continue;
      }

      const staffRef = ref(database, `staff/${assignment.staff.id}`);
      const staffSnapshot = await get(staffRef);
      if (staffSnapshot.exists()) {
        const staffData = staffSnapshot.val();
        const daysOff = staffData.daysOff || [];
        const hasDayOff = daysOff.some(
          (dayOff) => dayOff.date === requestedDate
        );

        if (hasDayOff) {
          console.info(
            `Staff ${assignment.staff.id} has a day off on ${requestedDate}`
          );
          return [];
        }
      }
    }

    // Get availability for each staff member in parallel
    const allStaffAvailability = await Promise.all(
      serviceStaffAssignments.map(async (assignment) => {
        if (!assignment.staff?.id) {
          console.warn("Staff ID missing:", assignment);
          return { ...assignment, existingBookings: [] };
        }

        const bookings = await getStaffBookingsForDate(
          assignment.staff.id,
          date
        );
        return {
          ...assignment,
          existingBookings: bookings,
        };
      })
    );

    // Get working hours from first staff (assume same for all)
    const firstStaffId = serviceStaffAssignments[0]?.staff?.id;
    if (!firstStaffId) {
      console.error("No valid staff ID found");
      return [];
    }

    const staffRef = ref(database, `staff/${firstStaffId}`);
    const staffSnapshot = await get(staffRef);
    if (!staffSnapshot.exists()) {
      console.error(`Staff ${firstStaffId} not found`);
      return [];
    }

    const staffData = staffSnapshot.val();
    const dayOfWeek = moment(date).format("dddd").toLowerCase();
    const workingHours = staffData.workingHours?.[dayOfWeek];

    if (!workingHours) {
      console.info(`No working hours for ${dayOfWeek}`);
      return [];
    }

    return generateSequentialSlotsOptimized({
      workingHours,
      serviceStaffAssignments: allStaffAvailability,
      totalDuration,
      date,
      isToday: moment(date).isSame(moment(), "day"),
    });
  } catch (error) {
    console.error("Error getting dynamic sequential availability:", error);
    return [];
  }
};

const generateSequentialSlotsOptimized = ({
  workingHours,
  serviceStaffAssignments,
  totalDuration,
  date,
  isToday,
}) => {
  const slots = [];
  const workStart = moment(`${date} ${workingHours.start}`, "YYYY-MM-DD HH:mm");
  const workEnd = moment(`${date} ${workingHours.end}`, "YYYY-MM-DD HH:mm");
  const now = moment();

  // Early return if not enough time in the day
  if (workStart.clone().add(totalDuration, "minutes").isAfter(workEnd)) {
    return [];
  }

  let currentTime = workStart.clone();

  // Skip past time if today - round up to next interval
  if (isToday && currentTime.isBefore(now)) {
    const roundedNow = roundToNextInterval(now);
    currentTime = moment.max(currentTime, roundedNow);
  }

  // Ensure we start on an interval boundary
  currentTime = roundToNextInterval(currentTime);

  while (
    currentTime.clone().add(totalDuration, "minutes").isSameOrBefore(workEnd)
  ) {
    const timeStr = currentTime.format("HH:mm");

    // Check if all staff are available for their sequential time slots
    const { isAvailable, nextAvailableTime } = checkSequentialAvailability(
      currentTime,
      serviceStaffAssignments
    );

    if (isAvailable) {
      slots.push({
        time: timeStr,
        isAvailable: true,
        status: "available",
        endTime: currentTime
          .clone()
          .add(totalDuration, "minutes")
          .format("HH:mm"),
        totalDuration: totalDuration,
      });

      // Move to next interval
      currentTime.add(BOOKING_INTERVAL_MINUTES, "minutes");
    } else if (nextAvailableTime) {
      // Jump to the next possible time, rounded to interval boundary
      currentTime = roundToNextInterval(nextAvailableTime);
    } else {
      // No more availability today
      break;
    }
  }

  return slots;
};

// Helper function to check if all staff are available sequentially
const checkSequentialAvailability = (startTime, serviceStaffAssignments) => {
  let serviceStartTime = startTime.clone();
  let earliestConflictEnd = null;

  for (const assignment of serviceStaffAssignments) {
    const serviceEndTime = serviceStartTime
      .clone()
      .add(assignment.service.duration, "minutes");

    // Check if this staff member has conflicts during their service time
    const conflictingBooking = assignment.existingBookings.find((booking) => {
      return (
        serviceStartTime.isBefore(booking.endTime) &&
        serviceEndTime.isAfter(booking.startTime)
      );
    });

    if (conflictingBooking) {
      if (
        !earliestConflictEnd ||
        conflictingBooking.endTime.isBefore(earliestConflictEnd)
      ) {
        earliestConflictEnd = conflictingBooking.endTime.clone();
      }
      return { isAvailable: false, nextAvailableTime: earliestConflictEnd };
    }

    // Move to next service start time
    serviceStartTime = serviceEndTime.clone();
  }

  return { isAvailable: true, nextAvailableTime: null };
};
