import { ref, push, set, get } from "firebase/database";
import { database } from "./firebase";

export const createCustomer = async (customerData) => {
  try {
    // Only check if email already exists if email is provided
    if (customerData.email && customerData.email.trim()) {
      const usersRef = ref(database, "users");
      const snapshot = await get(usersRef);

      if (snapshot.exists()) {
        const usersData = snapshot.val();
        const existingUser = Object.values(usersData).find(
          (user) =>
            user.email &&
            user.email.toLowerCase() === customerData.email.toLowerCase()
        );

        if (existingUser) {
          return {
            success: false,
            error: "A user with this email already exists",
          };
        }
      }
    }

    // Create a new customer reference
    const customersRef = ref(database, "users");
    const newCustomerRef = push(customersRef);

    const customerToSave = {
      ...customerData,
      role: "user",
      createdAt: new Date().toISOString(),
      createdBy: "admin",
      status: "active",
    };

    await set(newCustomerRef, customerToSave);

    return {
      success: true,
      data: {
        uid: newCustomerRef.key,
        ...customerToSave,
      },
    };
  } catch (error) {
    console.error("Error creating customer:", error);
    return { success: false, error: error.message };
  }
};

export const searchCustomers = async (query) => {
  try {
    const usersRef = ref(database, "users");
    const snapshot = await get(usersRef);

    if (snapshot.exists()) {
      const usersData = snapshot.val();
      const allUsers = Object.entries(usersData).map(([uid, data]) => ({
        uid,
        ...data,
        // Ensure firstName and lastName exist even if they're not in the data (backward compatibility)
        firstName: data.firstName || "",
        lastName: data.lastName || "",
        fullName: data.fullName || "",
        phone: data.phone || "",
      }));

      if (!query) {
        return { success: true, data: allUsers };
      }

      const searchResults = allUsers.filter((user) => {
        const searchTerm = query.toLowerCase();
        const firstName = user.firstName || "";
        const lastName = user.lastName || "";
        const fullName = user.fullName || "";
        const legacyFullName = `${firstName} ${lastName}`.toLowerCase();
        const phone = user.phone || "";

        return (
          fullName.toLowerCase().includes(searchTerm) ||
          legacyFullName.includes(searchTerm) ||
          firstName.toLowerCase().includes(searchTerm) ||
          lastName.toLowerCase().includes(searchTerm) ||
          phone.includes(searchTerm) ||
          (user.email && user.email.toLowerCase().includes(searchTerm))
        );
      });

      return { success: true, data: searchResults };
    }

    return { success: true, data: [] };
  } catch (error) {
    console.error("Error searching customers:", error);
    return { success: false, error: error.message };
  }
};
