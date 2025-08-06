import { ref, set, get, push, update } from "firebase/database";
import { database } from "./firebase";
import * as Notifications from "expo-notifications";

export const saveAdminNotificationToken = async (userId, token) => {
  try {
    const tokenRef = ref(database, `adminNotificationTokens/${userId}`);

    // Check if token already exists and is the same
    const existingSnapshot = await get(tokenRef);
    if (existingSnapshot.exists()) {
      const existingData = existingSnapshot.val();
      if (existingData.token === token) {
        // Token hasn't changed, no need to update
        return { success: true, unchanged: true };
      }
    }

    // Save new or updated token
    await set(tokenRef, {
      token,
      updatedAt: new Date().toISOString(),
    });

    return { success: true, updated: true };
  } catch (error) {
    console.error("Error saving admin notification token:", error);
    return { success: false, error: error.message };
  }
};

export const saveUserNotificationToken = async (userId, token) => {
  try {
    const tokenRef = ref(database, `userNotificationTokens/${userId}`);

    // Check if token already exists and is the same
    const existingSnapshot = await get(tokenRef);
    if (existingSnapshot.exists()) {
      const existingData = existingSnapshot.val();
      if (existingData.token === token) {
        // Token hasn't changed, no need to update
        return { success: true, unchanged: true };
      }
    }

    // Save new or updated token
    await set(tokenRef, {
      token,
      updatedAt: new Date().toISOString(),
    });

    return { success: true, updated: true };
  } catch (error) {
    console.error("Error saving user notification token:", error);
    return { success: false, error: error.message };
  }
};

export const getUserNotificationToken = async (userId) => {
  try {
    const tokenRef = ref(database, `userNotificationTokens/${userId}`);
    const snapshot = await get(tokenRef);

    if (snapshot.exists()) {
      const tokenData = snapshot.val();
      return { success: true, data: tokenData.token };
    }

    return { success: false, error: "No notification token found for user" };
  } catch (error) {
    console.error("Error getting user notification token:", error);
    return { success: false, error: error.message };
  }
};

export const getAdminNotificationTokens = async () => {
  try {
    // First check if there are any admin users
    const usersRef = ref(database, "users");
    const usersSnapshot = await get(usersRef);

    if (!usersSnapshot.exists()) {
      return { success: true, data: [] };
    }

    const adminUsers = Object.entries(usersSnapshot.val())
      .filter(([_, userData]) => userData.role === "admin")
      .map(([uid]) => uid);

    if (adminUsers.length === 0) {
      return { success: true, data: [] };
    }

    // Get tokens only for admin users
    const tokens = [];
    for (const adminUid of adminUsers) {
      const tokenRef = ref(database, `adminNotificationTokens/${adminUid}`);
      const tokenSnapshot = await get(tokenRef);
      if (tokenSnapshot.exists()) {
        const tokenData = tokenSnapshot.val();
        if (tokenData.token) {
          tokens.push(tokenData.token);
        }
      }
    }

    return { success: true, data: tokens };
  } catch (error) {
    // Don't throw error, just return empty array
    console.log("Error getting admin notification tokens:", error);
    return { success: true, data: [] };
  }
};

export const getAllUserNotificationTokens = async () => {
  try {
    // First check if there are any regular users (non-admin)
    const usersRef = ref(database, "users");
    const usersSnapshot = await get(usersRef);

    if (!usersSnapshot.exists()) {
      return { success: true, data: [] };
    }

    const regularUsers = Object.entries(usersSnapshot.val())
      .filter(([_, userData]) => userData.role !== "admin")
      .map(([uid]) => uid);

    if (regularUsers.length === 0) {
      return { success: true, data: [] };
    }

    // Get tokens only for regular users
    const tokens = [];
    for (const userUid of regularUsers) {
      const tokenRef = ref(database, `userNotificationTokens/${userUid}`);
      const tokenSnapshot = await get(tokenRef);
      if (tokenSnapshot.exists()) {
        const tokenData = tokenSnapshot.val();
        if (tokenData.token) {
          tokens.push({
            userId: userUid,
            token: tokenData.token,
          });
        }
      }
    }

    return { success: true, data: tokens };
  } catch (error) {
    console.error("Error getting user notification tokens:", error);
    return { success: false, error: error.message };
  }
};

export const sendBroadcastNotification = async (title, body, data = {}) => {
  try {
    console.log("🔔 Attempting to send broadcast notification to all users...");

    // Get all user tokens
    const result = await getAllUserNotificationTokens();
    console.log("📱 User tokens result:", result);

    if (!result.success) {
      return { success: false, error: "Failed to get user tokens" };
    }

    if (result.data.length === 0) {
      return {
        success: true,
        message: "No users to send notifications to",
        sentCount: 0,
      };
    }

    console.log(
      `📨 Sending broadcast notification to ${result.data.length} user(s)`
    );
    console.log(`📝 Title: ${title}`);
    console.log(`📝 Message: ${body}`);

    // Send notification to all user tokens
    const notificationPromises = result.data.map((userInfo) => {
      console.log(
        `🚀 Sending to user ${userInfo.userId}: ${userInfo.token.substring(
          0,
          20
        )}...`
      );
      return sendPushNotification(userInfo.token, title, body, {
        ...data,
        type: "broadcast",
      });
    });

    const notificationResults = await Promise.all(notificationPromises);
    console.log("📬 Broadcast notification results:", notificationResults);

    // Count successful sends
    const successfulSends = notificationResults.filter(
      (result) => result.success
    ).length;

    // Save notification to each user's history
    try {
      const historyPromises = result.data.map((userInfo) => {
        return saveNotificationToHistory(userInfo.userId, {
          title,
          body,
          type: "broadcast",
          data: {
            ...data,
            sentAt: new Date().toISOString(),
          },
        });
      });

      await Promise.all(historyPromises);
      console.log("✅ Broadcast notification saved to all user histories");
    } catch (error) {
      console.error("Error saving broadcast notification to histories:", error);
      // Don't fail the broadcast if history saving fails
    }

    return {
      success: true,
      message: `Broadcast notification sent successfully`,
      sentCount: successfulSends,
      totalUsers: result.data.length,
    };
  } catch (error) {
    console.error("❌ Error sending broadcast notification:", error);
    return { success: false, error: error.message };
  }
};

export const sendPushNotification = async (
  expoPushToken,
  title,
  body,
  data = {}
) => {
  try {
    // Use high-priority channel for booking notifications
    const isBookingNotification = data.type === "new_booking";
    const channelId = isBookingNotification ? "bookings" : "default";

    const message = {
      to: expoPushToken,
      sound: "default",
      title,
      body,
      data,
      priority: "high",
      channelId: channelId,
      // Add badge for iOS
      badge: 1,
      // Add subtitle for booking notifications to increase visibility
      subtitle: isBookingNotification ? "New customer booking" : undefined,
    };

    const response = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(message),
    });

    // Safe JSON parsing with error handling
    let responseData;
    try {
      responseData = await response.json();
    } catch (jsonError) {
      console.error(
        "❌ Failed to parse notification response JSON:",
        jsonError
      );
      return {
        success: false,
        error: "Invalid response format from notification service",
      };
    }

    return { success: true, data: responseData };
  } catch (error) {
    // Don't throw error for notification failures
    console.log("Error sending push notification:", error);
    return { success: false, error: error.message };
  }
};

// Add this function for development testing
export const testNotification = async (token) => {
  try {
    const message = {
      to: token,
      sound: "default",
      title: "Test Notification",
      body: "This is a test notification",
      data: { testData: "test" },
    };

    const response = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(message),
    });

    // Safe JSON parsing with error handling
    let result;
    try {
      result = await response.json();
    } catch (jsonError) {
      console.error(
        "❌ Failed to parse test notification response JSON:",
        jsonError
      );
      return {
        success: false,
        error: "Invalid response format from notification service",
      };
    }

    console.log("Test notification result:", result);
    return { success: true, data: result };
  } catch (error) {
    console.error("Error sending test notification:", error);
    return { success: false, error: error.message };
  }
};

export const sendBookingReminder = async (booking) => {
  try {
    // Get user's notification token
    const tokenResult = await getUserNotificationToken(booking.userId);

    if (!tokenResult.success) {
      return {
        success: false,
        error: "User doesn't have notifications enabled",
      };
    }

    // Format the reminder message
    const title = "Appointment Reminder";
    const body = `Reminder: Your ${booking.service.label} appointment is coming up at ${booking.bookingTime} with ${booking.staff.name}`;

    // Send the notification
    const result = await sendPushNotification(tokenResult.data, title, body, {
      type: "booking_reminder",
      bookingId: booking.id || booking.bookingId,
      bookingDate: booking.bookingDate,
      bookingTime: booking.bookingTime,
    });

    if (result.success) {
      // Save notification to history
      await saveNotificationToHistory(booking.userId, {
        title,
        body,
        type: "booking_reminder",
        data: {
          bookingId: booking.id || booking.bookingId,
          bookingDate: booking.bookingDate,
          bookingTime: booking.bookingTime,
        },
      });

      return { success: true, message: "Reminder sent successfully" };
    } else {
      return { success: false, error: "Failed to send notification" };
    }
  } catch (error) {
    console.error("Error sending booking reminder:", error);
    return { success: false, error: error.message };
  }
};

// Notification History Functions
export const saveNotificationToHistory = async (userId, notificationData) => {
  try {
    const notificationsRef = ref(database, `notifications/${userId}`);
    const newNotificationRef = push(notificationsRef);

    const notification = {
      ...notificationData,
      id: newNotificationRef.key,
      read: false,
      createdAt: new Date().toISOString(),
      expiresAt: getExpirationDate(notificationData.type),
    };

    await set(newNotificationRef, notification);
    return { success: true, data: notification };
  } catch (error) {
    console.error("Error saving notification to history:", error);
    return { success: false, error: error.message };
  }
};

export const getUserNotifications = async (userId) => {
  try {
    const notificationsRef = ref(database, `notifications/${userId}`);
    const snapshot = await get(notificationsRef);

    if (snapshot.exists()) {
      const notifications = [];
      snapshot.forEach((childSnapshot) => {
        const notification = {
          id: childSnapshot.key,
          ...childSnapshot.val(),
        };

        // Only include non-expired notifications
        if (notification.expiresAt) {
          const expiryDate = new Date(notification.expiresAt);
          const currentDate = new Date();

          if (expiryDate > currentDate) {
            notifications.push(notification);
          }
        } else {
          notifications.push(notification);
        }
      });

      // Sort by creation date (newest first)
      notifications.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );

      return { success: true, data: notifications };
    }

    return { success: true, data: [] };
  } catch (error) {
    console.error("Error getting user notifications:", error);
    return { success: false, error: error.message };
  }
};

export const markNotificationAsRead = async (userId, notificationId) => {
  try {
    const notificationRef = ref(
      database,
      `notifications/${userId}/${notificationId}`
    );
    await update(notificationRef, {
      read: true,
      readAt: new Date().toISOString(),
    });

    return { success: true };
  } catch (error) {
    console.error("Error marking notification as read:", error);
    return { success: false, error: error.message };
  }
};

export const markAllNotificationsAsRead = async (userId) => {
  try {
    const notificationsRef = ref(database, `notifications/${userId}`);
    const snapshot = await get(notificationsRef);

    if (snapshot.exists()) {
      const updates = {};
      snapshot.forEach((childSnapshot) => {
        const notification = childSnapshot.val();
        if (!notification.read) {
          updates[`${childSnapshot.key}/read`] = true;
          updates[`${childSnapshot.key}/readAt`] = new Date().toISOString();
        }
      });

      if (Object.keys(updates).length > 0) {
        await update(notificationsRef, updates);
      }
    }

    return { success: true };
  } catch (error) {
    console.error("Error marking all notifications as read:", error);
    return { success: false, error: error.message };
  }
};

export const getUnreadNotificationCount = async (userId) => {
  try {
    const result = await getUserNotifications(userId);
    if (result.success) {
      const unreadCount = result.data.filter(
        (notification) => !notification.read
      ).length;
      return { success: true, data: unreadCount };
    }
    return { success: false, error: "Failed to get notifications" };
  } catch (error) {
    console.error("Error getting unread notification count:", error);
    return { success: false, error: error.message };
  }
};

export const cleanupExpiredNotifications = async (userId) => {
  try {
    const notificationsRef = ref(database, `notifications/${userId}`);
    const snapshot = await get(notificationsRef);

    if (snapshot.exists()) {
      const now = new Date();
      const deletions = [];

      snapshot.forEach((childSnapshot) => {
        const notification = childSnapshot.val();
        if (new Date(notification.expiresAt) <= now) {
          deletions.push(
            set(
              ref(database, `notifications/${userId}/${childSnapshot.key}`),
              null
            )
          );
        }
      });

      if (deletions.length > 0) {
        await Promise.all(deletions);
      }
    }

    return { success: true };
  } catch (error) {
    console.error("Error cleaning up expired notifications:", error);
    return { success: false, error: error.message };
  }
};

// Helper function to determine expiration date based on notification type
const getExpirationDate = (type) => {
  const now = new Date();
  switch (type) {
    case "booking_reminder":
      return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days
    case "booking_confirmed":
      return new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000); // 90 days
    case "booking_cancelled":
      return new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000); // 60 days
    case "promo":
      return new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000); // 14 days
    default:
      return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // Default 30 days
  }
};
