import { ref, get, set } from "firebase/database";
import { database, storage } from "@/utils/firebase";
import {
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";

export const getStaff = async () => {
  try {
    const staffRef = ref(database, "staff");
    const snapshot = await get(staffRef);

    if (snapshot.exists()) {
      const staffData = snapshot.val();
      const staff = Object.entries(staffData).map(([id, data]) => ({
        id,
        ...data,
      }));
      return { success: true, data: staff };
    }

    return { success: true, data: [] };
  } catch (error) {
    console.error("Error fetching staff:", error);
    return { success: false, error: error.message };
  }
};

// New function to get staff who can perform specific services
export const getStaffByServices = async (serviceIds) => {
  try {
    const staffRef = ref(database, "staff");
    const snapshot = await get(staffRef);

    if (snapshot.exists()) {
      const staffData = snapshot.val();
      const staff = Object.entries(staffData).map(([id, data]) => ({
        id,
        ...data,
      }));

      // Filter staff who can perform ALL selected services
      const availableStaff = staff.filter((staffMember) => {
        if (!staffMember.services) return false;

        return serviceIds.every(
          (serviceId) =>
            staffMember.services[serviceId] &&
            staffMember.services[serviceId].available
        );
      });

      return { success: true, data: availableStaff };
    }

    return { success: true, data: [] };
  } catch (error) {
    console.error("Error fetching staff by services:", error);
    return { success: false, error: error.message };
  }
};

export const getStaffById = async (staffId) => {
  try {
    const staffRef = ref(database, `staff/${staffId}`);
    const snapshot = await get(staffRef);

    if (snapshot.exists()) {
      const staffData = snapshot.val();
      return { success: true, data: { id: staffId, ...staffData } };
    }

    return { success: false, error: "Staff member not found" };
  } catch (error) {
    console.error("Error fetching staff member:", error);
    return { success: false, error: error.message };
  }
};

export const addStaff = async (staffData) => {
  try {
    const staffRef = ref(database, `staff/${Date.now()}`); // Using timestamp as ID

    await set(staffRef, {
      ...staffData,
      createdAt: new Date().toISOString(),
    });

    return { success: true };
  } catch (error) {
    console.error("Error adding staff:", error);
    return { success: false, error: error.message };
  }
};

// Upload staff profile image
export const uploadStaffProfileImage = async (imageFile, staffId) => {
  try {
    // Create a unique filename
    const timestamp = Date.now();
    const fileName = `staff_${staffId}_${timestamp}.jpg`;
    const imageRef = storageRef(storage, `staff/${fileName}`);

    // Upload image to Firebase Storage
    const uploadResult = await uploadBytes(imageRef, imageFile);
    const imageUrl = await getDownloadURL(uploadResult.ref);

    return {
      success: true,
      data: {
        imageUrl,
        imagePath: uploadResult.ref.fullPath,
      },
    };
  } catch (error) {
    console.error("Error uploading staff profile image:", error);
    return { success: false, error: error.message };
  }
};

// Delete staff profile image
export const deleteStaffProfileImage = async (imagePath) => {
  try {
    if (imagePath) {
      const imageRef = storageRef(storage, imagePath);
      await deleteObject(imageRef);
    }
    return { success: true };
  } catch (error) {
    console.error("Error deleting staff profile image:", error);
    return { success: false, error: error.message };
  }
};

// Update staff with profile image
export const updateStaffWithImage = async (
  staffId,
  staffData,
  imageFile = null,
  shouldDeleteImage = false
) => {
  try {
    let imageData = {};

    // If new image is provided, upload it
    if (imageFile) {
      const uploadResult = await uploadStaffProfileImage(imageFile, staffId);
      if (uploadResult.success) {
        imageData = {
          profileImage: uploadResult.data.imageUrl,
          profileImagePath: uploadResult.data.imagePath,
        };

        // Delete old image if it exists
        if (staffData.profileImagePath) {
          await deleteStaffProfileImage(staffData.profileImagePath);
        }
      }
    } else if (shouldDeleteImage) {
      // If we want to delete the image, remove it from storage and set fields to null
      if (staffData.profileImagePath) {
        await deleteStaffProfileImage(staffData.profileImagePath);
      }
      imageData = {
        profileImage: null,
        profileImagePath: null,
      };
    }

    const staffRef = ref(database, `staff/${staffId}`);

    // Create update data without the image fields first
    const updateData = {
      ...staffData,
      updatedAt: new Date().toISOString(),
    };

    // Remove image fields from staffData if we're handling them separately
    if (imageFile || shouldDeleteImage) {
      delete updateData.profileImage;
      delete updateData.profileImagePath;
    }

    // Apply image data changes
    await set(staffRef, {
      ...updateData,
      ...imageData,
    });

    return { success: true };
  } catch (error) {
    console.error("Error updating staff:", error);
    return { success: false, error: error.message };
  }
};

export const deleteStaff = async (staffId) => {
  try {
    const staffRef = ref(database, `staff/${staffId}`);
    await set(staffRef, null); // Firebase way to delete a node
    return { success: true };
  } catch (error) {
    console.error("Error deleting staff:", error);
    return { success: false, error: error.message };
  }
};

export const updateStaff = async (staffId, staffData) => {
  try {
    const staffRef = ref(database, `staff/${staffId}`);

    await set(staffRef, {
      ...staffData,
      updatedAt: new Date().toISOString(),
    });

    return { success: true };
  } catch (error) {
    console.error("Error updating staff:", error);
    return { success: false, error: error.message };
  }
};

// New function to update staff services with individual pricing
export const updateStaffServices = async (staffId, services) => {
  try {
    const staffRef = ref(database, `staff/${staffId}/services`);
    await set(staffRef, services);
    return { success: true };
  } catch (error) {
    console.error("Error updating staff services:", error);
    return { success: false, error: error.message };
  }
};

// Helper function to add initial staff with service relationships
export const addInitialStaffWithServices = async () => {
  const initialStaff = [
    {
      id: "staff_1",
      name: "Salah Salameh",
      role: "Senior Barber",
      experience: "5+ years",
      workingHours: {
        monday: { start: "09:00", end: "18:00" },
        tuesday: { start: "09:00", end: "18:00" },
        wednesday: { start: "09:00", end: "18:00" },
        thursday: { start: "09:00", end: "18:00" },
        friday: { start: "09:00", end: "18:00" },
        saturday: { start: "10:00", end: "16:00" },
      },
      services: {
        // Hair Cut service
        service_1: {
          available: true,
          price: 20, // Different price than base service
        },
        // Beard Trim service
        service_2: {
          available: true,
          price: 15,
        },
        // Hair & Beard service
        service_3: {
          available: true,
          price: 30,
        },
      },
    },
    {
      id: "staff_2",
      name: "Ahmad Expert",
      role: "Junior Barber",
      experience: "2+ years",
      workingHours: {
        monday: { start: "10:00", end: "19:00" },
        tuesday: { start: "10:00", end: "19:00" },
        wednesday: { start: "10:00", end: "19:00" },
        thursday: { start: "10:00", end: "19:00" },
        friday: { start: "10:00", end: "19:00" },
      },
      services: {
        // Only Beard Trim
        service_2: {
          available: true,
          price: 12, // Cheaper than senior
        },
        // Hair & Beard
        service_3: {
          available: true,
          price: 25,
        },
      },
    },
  ];

  try {
    // Clear existing staff first (optional)
    const staffRef = ref(database, "staff");
    await set(staffRef, null);

    // Add new staff with services
    for (const staff of initialStaff) {
      const staffRef = ref(database, `staff/${staff.id}`);
      await set(staffRef, {
        ...staff,
        createdAt: new Date().toISOString(),
      });
    }
    return { success: true };
  } catch (error) {
    console.error("Error adding initial staff with services:", error);
    return { success: false, error: error.message };
  }
};
