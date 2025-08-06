import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import moment from "moment";
import { useThemeColor } from "@/hooks/useThemeColor";
import { AuthPrompt } from "@/components/AuthPrompt";
import {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  cleanupExpiredNotifications,
} from "@/utils/notificationService";

export default function Notifications() {
  const { user, isGuest } = useAuth();
  const router = useRouter();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);

  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");

  const loadNotifications = useCallback(async () => {
    if (!user?.uid || isGuest) {
      setLoading(false);
      setNotifications([]);
      return;
    }

    try {
      setLoading(true);
      // Clean up expired notifications first
      await cleanupExpiredNotifications(user.uid);

      // Get current notifications
      const result = await getUserNotifications(user.uid);

      if (result.success) {
        setNotifications(result.data);
      }
    } catch (error) {
      console.error("Error loading notifications:", error);
    } finally {
      setLoading(false);
    }
  }, [user, isGuest]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  }, [loadNotifications]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Refresh when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications])
  );

  const handleNotificationPress = async (notification) => {
    // Mark as read if not already
    if (!notification.read) {
      await markNotificationAsRead(user.uid, notification.id);
      // Update local state
      setNotifications((prev) =>
        prev.map((n) => (n.id === notification.id ? { ...n, read: true } : n))
      );
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsAsRead(user.uid);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (error) {
      Alert.alert("Error", "Failed to mark all notifications as read");
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case "booking_reminder":
        return { name: "time-outline", color: mainColor };
      case "booking_confirmed":
        return { name: "checkmark-circle-outline", color: mainColor };
      case "booking_cancelled":
        return { name: "close-circle-outline", color: mainColor };
      case "promo":
        return { name: "gift-outline", color: mainColor };
      default:
        return { name: "notifications-outline", color: mainColor };
    }
  };

  const formatNotificationTime = (timestamp) => {
    const now = moment();
    const time = moment(timestamp);

    if (now.diff(time, "minutes") < 1) {
      return "Just now";
    } else if (now.diff(time, "hours") < 1) {
      return `${now.diff(time, "minutes")}m ago`;
    } else if (now.diff(time, "days") < 1) {
      return `${now.diff(time, "hours")}h ago`;
    } else if (now.diff(time, "days") < 7) {
      return `${now.diff(time, "days")}d ago`;
    } else {
      return time.format("MMM D");
    }
  };

  const renderNotification = (notification) => {
    const icon = getNotificationIcon(notification.type);
    const isUnread = !notification.read;

    return (
      <TouchableOpacity
        key={notification.id}
        style={[
          styles.notificationCard,
          isUnread && [styles.unreadNotification, { borderColor: mainColor }],
        ]}
        onPress={() => handleNotificationPress(notification)}
        activeOpacity={0.8}
      >
        <View style={styles.notificationContent}>
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: `${icon.color}15` },
            ]}
          >
            <Ionicons name={icon.name} size={20} color={icon.color} />
          </View>

          <View style={styles.textContent}>
            <ThemedText style={[styles.title, isUnread && styles.unreadTitle]}>
              {notification.title}
            </ThemedText>
            <ThemedText style={styles.body} numberOfLines={2}>
              {notification.body}
            </ThemedText>
            <ThemedText style={styles.timestamp}>
              {formatNotificationTime(notification.createdAt)}
            </ThemedText>
          </View>

          {isUnread && (
            <View style={[styles.unreadDot, { backgroundColor: mainColor }]} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View
        style={[styles.emptyIconContainer, { backgroundColor: lightColor }]}
      >
        <Ionicons name="notifications-outline" size={48} color={mainColor} />
      </View>
      <ThemedText style={styles.emptyTitle}>No Notifications</ThemedText>
      <ThemedText style={styles.emptyDescription}>
        You'll receive notifications here for appointment reminders,
        confirmations, and special offers.
      </ThemedText>
    </View>
  );

  const renderGuestState = () => (
    <View style={styles.emptyState}>
      <View
        style={[styles.emptyIconContainer, { backgroundColor: lightColor }]}
      >
        <Ionicons name="notifications-outline" size={48} color={mainColor} />
      </View>
      <ThemedText style={styles.emptyTitle}>
        Sign in for Notifications
      </ThemedText>
      <ThemedText style={styles.emptyDescription}>
        Sign in to receive appointment reminders, confirmations, and special
        offers.
      </ThemedText>
      <ThemedButton
        title="Sign In"
        onPress={() => setShowAuthPrompt(true)}
        style={styles.signInButton}
      />
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={mainColor} />
        </ThemedView>
      </SafeAreaView>
    );
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        Platform.OS === "android" && { paddingTop: StatusBar.currentHeight },
      ]}
    >
      <ThemedView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <ThemedText style={styles.headerTitle}>Notifications</ThemedText>
          {unreadCount > 0 && (
            <TouchableOpacity
              style={styles.markAllButton}
              onPress={handleMarkAllAsRead}
            >
              <ThemedText style={[styles.markAllText, { color: mainColor }]}>
                Mark all read
              </ThemedText>
            </TouchableOpacity>
          )}
        </View>

        {notifications.length === 0 ? (
          <ScrollView
            contentContainerStyle={styles.emptyStateContainer}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[mainColor]}
                tintColor={mainColor}
              />
            }
            showsVerticalScrollIndicator={false}
          >
            {isGuest ? renderGuestState() : renderEmptyState()}
          </ScrollView>
        ) : (
          <ScrollView
            style={styles.notificationsList}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[mainColor]}
                tintColor={mainColor}
              />
            }
            showsVerticalScrollIndicator={false}
          >
            {notifications.map(renderNotification)}
          </ScrollView>
        )}

        {/* Auth Prompt for Guest Users */}
        <AuthPrompt
          visible={showAuthPrompt}
          onClose={() => setShowAuthPrompt(false)}
          title="Sign in for Notifications"
          message="Sign in or create an account to receive notifications about your appointments."
        />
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E9ECEF",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "600",
  },
  markAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  markAllText: {
    fontSize: 14,
    fontWeight: "500",
  },
  notificationsList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  notificationCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: "#E9ECEF",
  },
  unreadNotification: {
    backgroundColor: "#FFFFFF",
  },
  notificationContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 16,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  textContent: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 4,
    color: "#1F2937",
  },
  unreadTitle: {
    fontWeight: "600",
    color: "#000",
  },
  body: {
    fontSize: 14,
    color: "#6B7280",
    lineHeight: 20,
    marginBottom: 8,
  },
  timestamp: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: "600",
    marginBottom: 12,
    color: "#1F2937",
  },
  emptyDescription: {
    fontSize: 16,
    textAlign: "center",
    color: "#6B7280",
    lineHeight: 24,
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  signInButton: {
    marginTop: 20,
  },
});
