import { database } from "./firebase";
import { ref, set, get, serverTimestamp } from "firebase/database";

// Track storage usage for monitoring
export const trackStorageUsage = async (
  action,
  fileSize,
  fileType,
  userId = null
) => {
  try {
    const usageRef = ref(database, "storage_usage");
    const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
    const hour = new Date().getHours();

    const usageData = {
      action, // 'download', 'upload', 'delete'
      fileSize,
      fileType, // 'image', 'video'
      userId,
      timestamp: serverTimestamp(),
      date: today,
      hour,
    };

    // Create unique key for this usage entry
    const usageKey = `${today}_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;
    await set(ref(database, `storage_usage/${usageKey}`), usageData);

    console.log(
      `📊 Tracked storage usage: ${action} ${fileType} (${Math.round(
        fileSize / 1024
      )}KB)`
    );
  } catch (error) {
    console.error("Error tracking storage usage:", error);
    // Don't throw error to avoid breaking main functionality
  }
};

// Get daily usage statistics
export const getDailyUsageStats = async (date = null) => {
  try {
    const targetDate = date || new Date().toISOString().split("T")[0];
    const usageRef = ref(database, "storage_usage");
    const snapshot = await get(usageRef);

    if (!snapshot.exists()) {
      return {
        success: true,
        data: { totalBytes: 0, downloads: 0, uploads: 0 },
      };
    }

    const usageData = snapshot.val();
    let totalBytes = 0;
    let downloads = 0;
    let uploads = 0;

    Object.values(usageData).forEach((entry) => {
      if (entry.date === targetDate) {
        totalBytes += entry.fileSize || 0;
        if (entry.action === "download") downloads++;
        if (entry.action === "upload") uploads++;
      }
    });

    return {
      success: true,
      data: {
        date: targetDate,
        totalBytes,
        totalMB: Math.round((totalBytes / (1024 * 1024)) * 100) / 100,
        downloads,
        uploads,
      },
    };
  } catch (error) {
    console.error("Error getting usage stats:", error);
    return { success: false, error: error.message };
  }
};

// Clean old usage data (keep last 30 days)
export const cleanOldUsageData = async () => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 30);
    const cutoffDateStr = cutoffDate.toISOString().split("T")[0];

    const usageRef = ref(database, "storage_usage");
    const snapshot = await get(usageRef);

    if (!snapshot.exists()) {
      return { success: true, message: "No data to clean" };
    }

    const usageData = snapshot.val();
    let deletedCount = 0;

    for (const [key, entry] of Object.entries(usageData)) {
      if (entry.date && entry.date < cutoffDateStr) {
        await set(ref(database, `storage_usage/${key}`), null);
        deletedCount++;
      }
    }

    return {
      success: true,
      message: `Cleaned ${deletedCount} old usage records`,
    };
  } catch (error) {
    console.error("Error cleaning usage data:", error);
    return { success: false, error: error.message };
  }
};
