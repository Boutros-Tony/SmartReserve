import {
  ref,
  push,
  set,
  get,
  remove,
  query,
  orderByChild,
  serverTimestamp,
} from "firebase/database";
import {
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import * as ImageManipulator from "expo-image-manipulator";
import { database, storage } from "./firebase";

// Get all products (optimized for Realtime Database)
export const getAllProducts = async () => {
  try {
    console.log("🔄 Fetching products from Realtime Database...");
    const productsRef = ref(database, "products");
    const snapshot = await get(productsRef);

    if (!snapshot.exists()) {
      return {
        success: true,
        data: [],
      };
    }

    const productsData = snapshot.val();
    const products = Object.entries(productsData).map(([id, data]) => ({
      id,
      ...data,
    }));

    // Sort by createdAt (most recent first)
    products.sort((a, b) => {
      if (!a.createdAt || !b.createdAt) return 0;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    console.log(`✅ Loaded ${products.length} products from Realtime Database`);
    return {
      success: true,
      data: products,
    };
  } catch (error) {
    console.error("❌ Error getting products from Realtime Database:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Get product by ID
export const getProductById = async (productId) => {
  try {
    const productRef = ref(database, `products/${productId}`);
    const snapshot = await get(productRef);

    if (!snapshot.exists()) {
      return {
        success: false,
        error: "Product not found",
      };
    }

    return {
      success: true,
      data: {
        id: productId,
        ...snapshot.val(),
      },
    };
  } catch (error) {
    console.error("Error getting product:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Compress image before upload
const compressImage = async (imageUri) => {
  try {
    console.log("🔄 Compressing image...");

    const manipulatedImage = await ImageManipulator.manipulateAsync(
      imageUri,
      [
        // Resize to max width/height of 800px to reduce file size
        { resize: { width: 800 } },
      ],
      {
        compress: 0.7, // 70% quality - good balance of quality vs size
        format: ImageManipulator.SaveFormat.JPEG,
      }
    );

    console.log("✅ Image compressed successfully");
    return manipulatedImage.uri;
  } catch (error) {
    console.error("❌ Error compressing image:", error);
    // Return original image if compression fails
    return imageUri;
  }
};

// Upload image to Firebase Storage (optimized)
export const uploadProductImage = async (imageUri, productId) => {
  try {
    console.log("🔄 Starting image upload...");
    // Compress image first
    const compressedUri = await compressImage(imageUri);

    const response = await fetch(compressedUri);
    const blob = await response.blob();

    // Limit file size (optional check)
    if (blob.size > 5 * 1024 * 1024) {
      // 5MB limit
      throw new Error("Image size too large. Please choose a smaller image.");
    }

    const imageName = `${productId}_${Date.now()}.jpg`;
    const imageRef = storageRef(storage, `products/${imageName}`);

    console.log("⬆️ Uploading compressed image to storage...");
    await uploadBytes(imageRef, blob);
    const downloadURL = await getDownloadURL(imageRef);

    console.log("✅ Image uploaded successfully");
    return {
      success: true,
      data: {
        url: downloadURL,
        path: `products/${imageName}`,
      },
    };
  } catch (error) {
    console.error("❌ Error uploading image:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Delete image from Firebase Storage
export const deleteProductImage = async (imagePath) => {
  try {
    if (!imagePath) return { success: true };

    const imageRef = storageRef(storage, imagePath);
    await deleteObject(imageRef);

    return { success: true };
  } catch (error) {
    console.error("Error deleting image:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Add new product (optimized for Realtime Database)
export const addProduct = async (productData, imageUri = null) => {
  try {
    console.log("🚀 Starting product creation in Realtime Database...");

    // Create product with push to get auto-generated ID
    const productsRef = ref(database, "products");
    const newProductRef = push(productsRef);
    const productId = newProductRef.key;

    let imageUrl = "";
    let imagePath = "";

    // Upload image if provided
    if (imageUri) {
      console.log("📸 Uploading product image...");
      const imageResult = await uploadProductImage(imageUri, productId);
      if (imageResult.success) {
        imageUrl = imageResult.data.url;
        imagePath = imageResult.data.path;
        console.log("✅ Image uploaded successfully");
      } else {
        console.error("❌ Image upload failed:", imageResult.error);
      }
    }

    // Save product data to Realtime Database
    const productToSave = {
      title: productData.title,
      description: productData.description,
      price: parseFloat(productData.price),
      imageUrl,
      imagePath,
      available: productData.available !== false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    console.log("💾 Saving product to Realtime Database...");
    await set(newProductRef, productToSave);

    console.log("✅ Product created successfully in Realtime Database");
    return {
      success: true,
      data: {
        id: productId,
        ...productToSave,
      },
    };
  } catch (error) {
    console.error("❌ Error adding product to Realtime Database:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Update product (optimized for Realtime Database)
export const updateProduct = async (
  productId,
  productData,
  newImageUri = null
) => {
  try {
    console.log("🔄 Updating product in Realtime Database...");
    const productRef = ref(database, `products/${productId}`);

    // Get current product data
    const snapshot = await get(productRef);
    if (!snapshot.exists()) {
      return {
        success: false,
        error: "Product not found",
      };
    }

    const currentData = snapshot.val();
    let imageUrl = currentData.imageUrl || "";
    let imagePath = currentData.imagePath || "";

    // Handle image update
    if (newImageUri) {
      console.log("📸 Updating product image...");
      // Upload new image first
      const imageResult = await uploadProductImage(newImageUri, productId);
      if (imageResult.success) {
        // Delete old image after successful upload
        if (currentData.imagePath) {
          await deleteProductImage(currentData.imagePath);
        }

        imageUrl = imageResult.data.url;
        imagePath = imageResult.data.path;
        console.log("✅ Image updated successfully");
      }
    }

    // Update product data in Realtime Database
    const updateData = {
      title: productData.title,
      description: productData.description,
      price: parseFloat(productData.price),
      available: productData.available !== false,
      imageUrl,
      imagePath,
      updatedAt: new Date().toISOString(),
      // Keep original createdAt
      createdAt: currentData.createdAt,
    };

    await set(productRef, updateData);

    console.log("✅ Product updated successfully in Realtime Database");
    return {
      success: true,
      data: {
        id: productId,
        ...updateData,
      },
    };
  } catch (error) {
    console.error("❌ Error updating product in Realtime Database:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Delete product
export const deleteProduct = async (productId) => {
  try {
    console.log("🗑️ Deleting product from Realtime Database...");
    const productRef = ref(database, `products/${productId}`);

    // Get product data first to delete image
    const snapshot = await get(productRef);

    if (snapshot.exists()) {
      const productData = snapshot.val();

      // Delete image if exists
      if (productData.imagePath) {
        console.log("🗑️ Deleting product image...");
        await deleteProductImage(productData.imagePath);
      }
    }

    // Delete product from Realtime Database
    await remove(productRef);

    console.log("✅ Product deleted successfully from Realtime Database");
    return { success: true };
  } catch (error) {
    console.error("❌ Error deleting product from Realtime Database:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Toggle product availability
export const toggleProductAvailability = async (productId) => {
  try {
    const productRef = ref(database, `products/${productId}`);
    const snapshot = await get(productRef);

    if (!snapshot.exists()) {
      return {
        success: false,
        error: "Product not found",
      };
    }

    const currentData = snapshot.val();
    const newAvailability = !currentData.available;

    // Update only the availability and updatedAt fields
    await set(productRef, {
      ...currentData,
      available: newAvailability,
      updatedAt: new Date().toISOString(),
    });

    return {
      success: true,
      data: { available: newAvailability },
    };
  } catch (error) {
    console.error("Error toggling product availability:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};
