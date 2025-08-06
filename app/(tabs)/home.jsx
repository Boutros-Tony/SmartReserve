import { View, StyleSheet } from "react-native";

import { useRouter } from "expo-router";

import { useState, useEffect, useCallback, useRef } from "react";

import { useAuth } from "@/contexts/AuthContext";
import { getNextBooking } from "@/utils/bookingService";

import { useFocusEffect } from "@react-navigation/native";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { saveUserNotificationToken } from "@/utils/notificationService";
import { initializeDefaultSliderImages } from "@/utils/sliderService";
import HomeSlider from "@/components/HomeSlider";

export default function Home() {
  const { user, isGuest } = useAuth();

  const [nextBooking, setNextBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Add flag to prevent repeated initialization
  const hasInitializedImages = useRef(false);

  const registerForPushNotifications = async () => {
    try {
      // Skip notifications for guest users
      if (!user?.uid || isGuest) {
        return;
      }

      const { status } = await Notifications.getPermissionsAsync();
      let finalStatus = status;

      if (status !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== "granted") {
        console.log("Push notification permission denied");
        return;
      }

      const token = await Notifications.getExpoPushTokenAsync({
        projectId: Constants.expoConfig.extra.eas.projectId,
      });

      // Save the user's notification token
      const result = await saveUserNotificationToken(user.uid, token.data);
      if (result.success) {
        if (result.updated) {
          console.log("✅ User notification token updated");
        } else if (result.unchanged) {
          console.log("ℹ️ User notification token unchanged");
        }
      } else {
        console.error("❌ Failed to save notification token:", result.error);
      }
    } catch (error) {
      console.error("Error registering for push notifications:", error);
    }
  };

  const initializeDefaultImages = async () => {
    // Prevent repeated initialization
    if (hasInitializedImages.current) {
      console.log("ℹ️ Default slider images already initialized, skipping...");
      return;
    }

    try {
      console.log("🖼️ Initializing default slider images...");
      const result = await initializeDefaultSliderImages();
      if (result.success) {
        console.log("✅ Default slider images initialized:", result.message);
        hasInitializedImages.current = true; // Mark as initialized
      } else {
        console.error(
          "❌ Failed to initialize default slider images:",
          result.error
        );
      }
    } catch (error) {
      console.error("Error initializing default slider images:", error);
    }
  };

  const loadNextBooking = useCallback(async () => {
    // Skip loading bookings for guest users
    if (isGuest || !user) {
      setLoading(false);
      setNextBooking(null);
      return;
    }

    console.log("Loading next booking for user:", user.uid);
    setLoading(true);
    try {
      const booking = await getNextBooking(user.uid);
      console.log("Next booking loaded:", booking);
      setNextBooking(booking);
    } catch (error) {
      console.error("Error loading next booking:", error);
    } finally {
      setLoading(false);
    }
  }, [user, isGuest]);

  useEffect(() => {
    // Initialize default slider images
    initializeDefaultImages();

    loadNextBooking();

    // Register for push notifications (only for authenticated users)
    if (user && !isGuest) {
      registerForPushNotifications();
    }
  }, [loadNextBooking, user, isGuest]);

  // Refresh when screen comes into focus (only for authenticated users)
  useFocusEffect(
    useCallback(() => {
      if (!isGuest) {
        loadNextBooking();
      }
    }, [loadNextBooking, isGuest])
  );

  return (
    <View style={styles.container}>
      {/* Home Slider - Pass booking (null for guests) */}
      <HomeSlider booking={nextBooking} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000", // Dark background for the slider
  },
});
