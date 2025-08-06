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
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "expo-router";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { getUserBookings } from "@/utils/bookingService";
import moment from "moment";
import { useFocusEffect } from "@react-navigation/native";
import { useThemeColor } from "@/hooks/useThemeColor";
import { AuthPrompt } from "@/components/AuthPrompt";

export default function Bookings() {
  const router = useRouter();
  const { user, isGuest } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);

  const mainColor = useThemeColor({}, "mainColor");
  const mediumColor = useThemeColor({}, "mediumColor");
  const lightColor = useThemeColor({}, "lightColor");

  const loadBookings = useCallback(async () => {
    // Skip loading bookings for guest users
    if (isGuest || !user) {
      setLoading(false);
      setBookings([]);
      return;
    }

    setLoading(true);
    try {
      const result = await getUserBookings(user.uid);
      if (result.success) {
        // Group related bookings together
        const groupedBookings = groupRelatedBookings(result.data);
        setBookings(groupedBookings);
      } else {
        Alert.alert("Error", "Failed to load bookings");
      }
    } catch (error) {
      console.error("Error loading bookings:", error);
      Alert.alert("Error", "An error occurred while loading bookings");
    } finally {
      setLoading(false);
    }
  }, [user, isGuest]);

  // Function to group related bookings (same appointment session)
  const groupRelatedBookings = (bookings) => {
    const grouped = [];
    const processed = new Set();

    bookings.forEach((booking) => {
      if (processed.has(booking.bookingId)) return;

      // Find all bookings that belong to the same session
      const relatedBookings = bookings.filter((b) => {
        if (processed.has(b.bookingId)) return false;

        // Group criteria: same date, created within 5 minutes of each other
        const sameDate = b.bookingDate === booking.bookingDate;
        const createdWithin5Min =
          Math.abs(new Date(b.createdAt) - new Date(booking.createdAt)) <=
          5 * 60 * 1000; // 5 minutes in milliseconds

        return sameDate && createdWithin5Min;
      });

      // Sort related bookings by time to maintain service order
      relatedBookings.sort((a, b) => {
        return moment(a.bookingTime, "HH:mm").diff(
          moment(b.bookingTime, "HH:mm")
        );
      });

      // Mark all related bookings as processed
      relatedBookings.forEach((b) => processed.add(b.bookingId));

      // Create a grouped booking object
      if (relatedBookings.length === 1) {
        // Single service booking - keep as is
        grouped.push(relatedBookings[0]);
      } else {
        // Multiple services - create grouped booking
        const mainBooking = relatedBookings[0];
        const groupedBooking = {
          ...mainBooking,
          bookingId: mainBooking.bookingId, // Use first booking ID as primary
          isGrouped: true,
          relatedBookings: relatedBookings,
        };
        grouped.push(groupedBooking);
      }
    });

    return grouped;
  };

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  // Refresh bookings when screen comes into focus (e.g., after creating a new booking)
  useFocusEffect(
    useCallback(() => {
      if (!isGuest) {
        loadBookings();
      }
    }, [loadBookings, isGuest])
  );

  // Separate bookings into upcoming and past
  const now = moment();
  const upcomingBookings = bookings.filter((booking) => {
    const bookingDateTime = moment(
      `${booking.bookingDate} ${booking.bookingTime}`,
      "YYYY-MM-DD HH:mm"
    );
    return bookingDateTime.isAfter(now) && booking.status !== "cancelled";
  });

  const pastBookings = bookings.filter((booking) => {
    const bookingDateTime = moment(
      `${booking.bookingDate} ${booking.bookingTime}`,
      "YYYY-MM-DD HH:mm"
    );
    return bookingDateTime.isBefore(now) || booking.status === "cancelled";
  });

  const renderBooking = (booking) => (
    <TouchableOpacity
      key={booking.bookingId}
      style={[styles.bookingCard, { backgroundColor: lightColor }]}
      onPress={() =>
        router.push({
          pathname: `/bookings/${booking.bookingId}`,
          params: { booking: JSON.stringify(booking) },
        })
      }
    >
      <View style={styles.bookingInfo}>
        <ThemedText style={styles.bookingDate}>
          {moment(booking.bookingDate).format("DD/MM/YYYY")},{" "}
          {moment(booking.bookingTime, "HH:mm").format("HH:mm A")}
        </ThemedText>

        {booking.isGrouped ? (
          // Multiple services - show all services
          <View>
            {booking.relatedBookings.map((relatedBooking, index) => (
              <ThemedText
                key={index}
                style={[styles.bookingDetails, { color: mainColor }]}
              >
                {relatedBooking.service?.label} - {relatedBooking.staff?.name}
                {index < booking.relatedBookings.length - 1 ? "" : ""}
              </ThemedText>
            ))}
          </View>
        ) : (
          // Single service - existing display
          <ThemedText style={[styles.bookingDetails, { color: mainColor }]}>
            {booking.service?.label} - {booking.staff?.name}
          </ThemedText>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderSection = (title, bookingsList) => {
    if (bookingsList.length === 0) return null;

    return (
      <View style={styles.section}>
        <ThemedText style={styles.sectionTitle}>{title}</ThemedText>
        {bookingsList.map(renderBooking)}
      </View>
    );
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
          <ThemedText style={styles.title}>
            {bookings.length > 0 ? "My Bookings" : "Bookings"}
          </ThemedText>
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
        >
          {bookings.length > 0 ? (
            <>
              {renderSection("Upcoming", upcomingBookings)}
              {renderSection("Past", pastBookings)}
            </>
          ) : (
            <View style={styles.emptyState}>
              <View
                style={[
                  styles.emptyIconContainer,
                  { backgroundColor: lightColor },
                ]}
              >
                <Ionicons name="calendar-outline" size={48} color={mainColor} />
              </View>
              <ThemedText style={styles.emptyText}>
                {isGuest ? "Sign in to view bookings" : "No bookings yet"}
              </ThemedText>
              <ThemedText style={styles.emptySubtext}>
                {isGuest
                  ? "Please sign in to view your booking history and manage your appointments."
                  : "You don't have any upcoming bookings. Schedule your next appointment now."}
              </ThemedText>
            </View>
          )}
        </ScrollView>

        <View style={styles.fixedButtonContainer}>
          <ThemedButton
            title="Book Now"
            onPress={() => router.push("/(tabs)/bookings/select-service")}
          />
        </View>

        {/* Auth Prompt for Guest Users */}
        <AuthPrompt
          visible={showAuthPrompt}
          onClose={() => setShowAuthPrompt(false)}
          title="Sign in to Book"
          message="Please sign in or create an account to make a booking."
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
  },
  scrollContent: {
    paddingBottom: 100, // Space for fixed button
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 16,
  },
  bookingCard: {
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  bookingInfo: {
    gap: 4,
  },
  bookingDate: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
  },
  bookingDetails: {
    fontSize: 14,
    color: "#666",
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
    paddingVertical: 60,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
    textAlign: "center",
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    lineHeight: 20,
  },
  fixedButtonContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "transparent",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: Platform.OS === "ios" ? 34 : 16, // Account for home indicator on iOS
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
