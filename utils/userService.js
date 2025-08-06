import { ref, get } from "firebase/database";
import { database } from "@/utils/firebase";

export const getAllUsers = async () => {
  try {
    const usersRef = ref(database, "users");
    const snapshot = await get(usersRef);

    if (snapshot.exists()) {
      const usersData = snapshot.val();
      const users = Object.entries(usersData).map(([uid, userData]) => ({
        uid,
        ...userData,
      }));
      return { success: true, data: users };
    }

    return { success: true, data: [] };
  } catch (error) {
    console.error("Error fetching users:", error);
    return { success: false, error: error.message };
  }
};

export const getUserById = async (userId) => {
  try {
    const userRef = ref(database, `users/${userId}`);
    const snapshot = await get(userRef);

    if (snapshot.exists()) {
      const userData = snapshot.val();
      return { success: true, data: { uid: userId, ...userData } };
    }

    return { success: false, error: "User not found" };
  } catch (error) {
    console.error("Error fetching user:", error);
    return { success: false, error: error.message };
  }
};
