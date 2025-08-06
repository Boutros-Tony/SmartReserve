import { database, storage } from "@/utils/firebase";
import { ref as dbRef, push, set, serverTimestamp } from "firebase/database";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { Asset } from "expo-asset";

const SLIDER_COLLECTION = "sliderImages";

// Upload default slider images to Firebase
export const uploadDefaultSliderImages = async () => {
  console.log("🚀 Starting upload of default slider images...");

  try {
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

    const uploadResults = [];

    for (let i = 0; i < defaultImages.length; i++) {
      const imageData = defaultImages[i];
      console.log(`📤 Uploading image ${i + 1}: ${imageData.title}...`);

      try {
        // Get the asset URI
        const asset = Asset.fromModule(imageData.localPath);
        await asset.downloadAsync();

        console.log(`✅ Asset downloaded: ${asset.localUri}`);

        // Fetch the image as blob
        const response = await fetch(asset.localUri);
        const blob = await response.blob();

        console.log(`✅ Blob created, size: ${blob.size} bytes`);

        // Upload to Firebase Storage
        const timestamp = Date.now();
        const fileName = `default_styling_${i + 1}_${timestamp}.jpg`;
        const imageRef = ref(storage, `slider/${fileName}`);

        console.log(`📤 Uploading to Storage: ${fileName}...`);
        const uploadResult = await uploadBytes(imageRef, blob);
        const imageUrl = await getDownloadURL(uploadResult.ref);

        console.log(`✅ Upload complete! URL: ${imageUrl}`);

        // Add to Realtime Database
        const slidersRef = dbRef(database, SLIDER_COLLECTION);
        const newSlideRef = push(slidersRef);

        const slideData = {
          image: imageUrl,
          imagePath: uploadResult.ref.fullPath,
          title: imageData.title,
          subtitle: imageData.subtitle,
          order: imageData.order,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          isDefault: true,
        };

        console.log(`💾 Saving to database with ID: ${newSlideRef.key}...`);
        await set(newSlideRef, slideData);

        uploadResults.push({
          success: true,
          id: newSlideRef.key,
          url: imageUrl,
          title: imageData.title,
        });

        console.log(`✅ Image ${i + 1} uploaded successfully!`);
        console.log(`   - Title: ${imageData.title}`);
        console.log(`   - URL: ${imageUrl}`);
        console.log(`   - Database ID: ${newSlideRef.key}`);
        console.log("   ==========================================");
      } catch (error) {
        console.error(`❌ Failed to upload image ${i + 1}:`, error);
        uploadResults.push({
          success: false,
          error: error.message,
          title: imageData.title,
        });
      }
    }

    const successCount = uploadResults.filter((r) => r.success).length;

    console.log("🎉 UPLOAD COMPLETE!");
    console.log(
      `✅ Successfully uploaded: ${successCount}/${defaultImages.length} images`
    );
    console.log("📊 Results:");
    uploadResults.forEach((result, index) => {
      if (result.success) {
        console.log(`   ${index + 1}. ✅ ${result.title} - ${result.url}`);
      } else {
        console.log(`   ${index + 1}. ❌ ${result.title} - ${result.error}`);
      }
    });

    return {
      success: true,
      uploadedCount: successCount,
      totalCount: defaultImages.length,
      results: uploadResults,
    };
  } catch (error) {
    console.error("💥 Upload failed:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};
