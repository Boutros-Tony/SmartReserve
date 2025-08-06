// Utility to remove a test user from the database by phone number
const { database } = require("./firebase");
const { ref, get, remove } = require("firebase/database");
const { formatPhoneForWhatsApp } = require("./twilioWhatsApp");

// Remove user from database by phone number
export const removeUserByPhone = async (phoneNumber) => {
  try {
    // Format phone number consistently
    const formattedPhone = formatPhoneForWhatsApp(phoneNumber);

    console.log("🔍 Looking for user with phone:", formattedPhone);

    // Get all users from database
    const usersRef = ref(database, "users");
    const usersSnapshot = await get(usersRef);

    if (usersSnapshot.exists()) {
      const users = usersSnapshot.val();

      // Find user with matching phone number
      const userEntries = Object.entries(users);
      const foundUser = userEntries.find(
        ([userId, userData]) => userData.phone === formattedPhone
      );

      if (foundUser) {
        const [userId, userData] = foundUser;

        console.log("✅ Found user:", {
          userId,
          name: userData.fullName,
          phone: userData.phone,
          email: userData.email,
        });

        // Remove user from database
        const userRef = ref(database, `users/${userId}`);
        await remove(userRef);

        console.log("🗑️ User removed from database successfully!");
        return {
          success: true,
          message: "User removed successfully",
          removedUser: {
            userId,
            name: userData.fullName,
            phone: userData.phone,
          },
        };
      } else {
        console.log("❌ No user found with phone number:", formattedPhone);
        return {
          success: false,
          error: "No user found with this phone number",
        };
      }
    } else {
      console.log("❌ No users found in database");
      return {
        success: false,
        error: "No users found in database",
      };
    }
  } catch (error) {
    console.error("❌ Error removing user:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Quick function to remove user by Lebanese phone number
export const removeTestUser = async (phoneNumber) => {
  console.log("🚀 Removing test user...");

  // Add 961 prefix if not present
  let formattedInput = phoneNumber;
  if (!phoneNumber.startsWith("+961") && !phoneNumber.startsWith("961")) {
    formattedInput = `+961${phoneNumber}`;
  }

  const result = await removeUserByPhone(formattedInput);

  if (result.success) {
    console.log("✅ Test user removed successfully!");
    console.log("📱 You can now test signup with this phone number again");
  } else {
    console.log("❌ Failed to remove test user:", result.error);
  }

  return result;
};

// Example usage:
// removeTestUser("12345678"); // Just the 8-digit number
// removeTestUser("+96112345678"); // Full international format

module.exports = { removeUserByPhone, removeTestUser };
