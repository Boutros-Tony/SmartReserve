import { database, storage } from "@/utils/firebase";
import {
  ref as dbRef,
  push,
  get,
  remove,
  set,
  update,
  serverTimestamp,
  query,
  orderByChild,
} from "firebase/database";
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { Asset } from "expo-asset";
import { trackStorageUsage } from "./storageMonitoring";

const SLIDER_COLLECTION = "sliderImages";

// Initialize default slider images
export const initializeDefaultSliderImages = async () => {
  try {
    console.log("🔍 Checking for existing slider images...");

    // Check if slider images already exist
    const existingSlides = await getSliderImages();
    if (existingSlides.success && existingSlides.data.length > 0) {
      console.log(
        `ℹ️ Found ${existingSlides.data.length} existing slider images, skipping initialization`
      );
      return {
        success: true,
        message: "Already initialized",
        existing: existingSlides.data.length,
      };
    }

    console.log("🆕 No existing slider images found, initializing defaults...");

    // Default images to upload
    const defaultImages = [
      {
        localPath: require("../assets/images/styling-1.png"),
        title: "Professional Styling",
        subtitle: "Expert cuts & fresh fades",
        order: 0,
      },
      {
        localPath: require("../assets/images/styling-2.png"),
        title: "Premium Experience",
        subtitle: "Quality service & style",
        order: 1,
      },
    ];

    const uploadPromises = defaultImages.map(async (imageData, index) => {
      try {
        // Get the asset URI
        const asset = Asset.fromModule(imageData.localPath);
        await asset.downloadAsync();

        // Fetch the image as blob
        const response = await fetch(asset.localUri);
        const blob = await response.blob();

        console.log(
          `📤 Uploading default image ${index + 1}, size: ${Math.round(
            blob.size / 1024
          )}KB`
        );

        // Upload to Firebase Storage
        const fileName = `default_${Date.now()}_${index}.jpg`;
        const imageRef = ref(storage, `slider/${fileName}`);
        const uploadResult = await uploadBytes(imageRef, blob);
        const imageUrl = await getDownloadURL(uploadResult.ref);

        // Track storage usage for monitoring
        await trackStorageUsage("upload", blob.size, "image", "system");

        // Add to Realtime Database
        const slidersRef = dbRef(database, SLIDER_COLLECTION);
        const newSlideRef = push(slidersRef);

        const slideData = {
          image: imageUrl,
          mediaPath: uploadResult.ref.fullPath, // Use consistent naming
          type: "image", // Explicitly set type for consistency
          title: imageData.title,
          subtitle: imageData.subtitle,
          order: imageData.order,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          isDefault: true, // Mark as default image
        };

        await set(newSlideRef, slideData);

        console.log(
          `✅ Uploaded default image ${index + 1}: ${imageData.title}`
        );
        return { success: true, id: newSlideRef.key };
      } catch (error) {
        console.error(`❌ Failed to upload default image ${index + 1}:`, error);
        return { success: false, error: error.message };
      }
    });

    const results = await Promise.all(uploadPromises);
    const successCount = results.filter((r) => r.success).length;

    console.log(
      `✅ Successfully initialized ${successCount}/${defaultImages.length} default slider images`
    );

    return {
      success: true,
      message: `Initialized ${successCount} default images`,
      results,
    };
  } catch (error) {
    console.error("❌ Error initializing default slider images:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Get all slider images
export const getSliderImages = async () => {
  try {
    const slidersRef = dbRef(database, SLIDER_COLLECTION);
    const snapshot = await get(slidersRef);

    if (!snapshot.exists()) {
      return {
        success: true,
        data: [],
      };
    }

    const slidersData = snapshot.val();
    const slides = [];

    // Convert object to array and sort by order
    Object.keys(slidersData).forEach((key) => {
      slides.push({
        id: key,
        ...slidersData[key],
      });
    });

    // Sort by order, then by createdAt
    slides.sort((a, b) => {
      if (a.order !== b.order) {
        return (a.order || 0) - (b.order || 0);
      }
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

    return {
      success: true,
      data: slides,
    };
  } catch (error) {
    console.error("Error fetching slider images:", error);
    return {
      success: false,
      error: error.message,
      data: [],
    };
  }
};

// Add new slider media (image or video)
export const addSliderMedia = async (
  mediaFile,
  title = "",
  subtitle = "",
  order = 0,
  type = "image"
) => {
  try {
    // Upload media to Firebase Storage
    const timestamp = Date.now();
    const fileExtension = type === "video" ? "mp4" : "jpg";
    const fileName = `slider_${timestamp}.${fileExtension}`;
    const mediaRef = ref(storage, `slider/${fileName}`);
    const uploadResult = await uploadBytes(mediaRef, mediaFile);
    const mediaUrl = await getDownloadURL(uploadResult.ref);

    // Add document to Realtime Database
    const slidersRef = dbRef(database, SLIDER_COLLECTION);
    const newSlideRef = push(slidersRef);

    const slideData = {
      [type === "video" ? "video" : "image"]: mediaUrl,
      mediaPath: uploadResult.ref.fullPath,
      type: type, // "image" or "video"
      title: title || "",
      subtitle: subtitle || "",
      order: order,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await set(newSlideRef, slideData);

    return {
      success: true,
      data: {
        id: newSlideRef.key,
        [type === "video" ? "video" : "image"]: mediaUrl,
        type,
        title,
        subtitle,
        order,
      },
    };
  } catch (error) {
    console.error("Error adding slider image:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Backward compatibility function for existing code
export const addSliderImage = async (
  imageFile,
  title = "",
  subtitle = "",
  order = 0
) => {
  return await addSliderMedia(imageFile, title, subtitle, order, "image");
};

// Delete slider media (image or video)
export const deleteSliderMedia = async (slideId, mediaPath) => {
  try {
    // Delete from Realtime Database
    const slideRef = dbRef(database, `${SLIDER_COLLECTION}/${slideId}`);
    await remove(slideRef);

    // Delete media from Storage if path provided
    if (mediaPath) {
      try {
        const mediaRef = ref(storage, mediaPath);
        await deleteObject(mediaRef);
      } catch (storageError) {
        console.warn(
          "Could not delete media from storage:",
          storageError.message
        );
        // Continue execution even if storage deletion fails
      }
    }

    return {
      success: true,
    };
  } catch (error) {
    console.error("Error deleting slider media:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Backward compatibility function
export const deleteSliderImage = async (slideId, imagePath) => {
  return await deleteSliderMedia(slideId, imagePath);
};

// Update slider image order
export const updateSliderImageOrder = async (slideId, newOrder) => {
  try {
    const slideRef = dbRef(database, `${SLIDER_COLLECTION}/${slideId}`);

    // Use update instead of set to preserve existing data
    const updates = {
      order: newOrder,
      updatedAt: serverTimestamp(),
    };

    await update(slideRef, updates);

    return {
      success: true,
    };
  } catch (error) {
    console.error("Error updating slider image order:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Update slider image details
export const updateSliderImage = async (slideId, updates) => {
  try {
    const slideRef = dbRef(database, `${SLIDER_COLLECTION}/${slideId}`);
    const updateData = {
      ...updates,
      updatedAt: serverTimestamp(),
    };

    // Use update instead of set to preserve existing data
    await update(slideRef, updateData);

    return {
      success: true,
    };
  } catch (error) {
    console.error("Error updating slider image:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};
