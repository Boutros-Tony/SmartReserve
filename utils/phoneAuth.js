import auth from "@react-native-firebase/auth";
import { ref, set, get, update } from "firebase/database";
import { database } from "./firebase"; // Your existing web SDK database
import { requestNotificationPermission } from "./permissions";

// Phone number formatting for Lebanon
export const formatPhoneNumber = (phoneNumber) => {
  const cleaned = phoneNumber.replace(/\D/g, "");

  if (cleaned.length === 8) {
    return `+961${cleaned}`;
  }

  if (cleaned.startsWith("961") && cleaned.length === 11) {
    return `+${cleaned}`;
  }

  return phoneNumber;
};

// Validate phone number
export const validatePhoneNumber = (phoneNumber) => {
  const cleaned = phoneNumber.replace(/\D/g, "");

  if (!cleaned || cleaned.length < 8) {
    return "Please enter a valid phone number (minimum 8 digits)";
  }

  if (cleaned.length > 15) {
    return "Phone number too long (maximum 15 digits)";
  }

  return null; // Valid for any international number between 8-15 digits
};

// Send OTP using native Firebase (no reCAPTCHA!)
export const sendPhoneOTP = async (phoneNumber) => {
  try {
    const phoneError = validatePhoneNumber(phoneNumber);
    if (phoneError) {
      return {
        success: false,
        error: phoneError,
      };
    }

    const formattedPhone = formatPhoneNumber(phoneNumber);
    console.log("Sending OTP to:", formattedPhone);

    // Check if user already exists with this phone number
    const existingUser = await findUserByPhone(formattedPhone);
    if (existingUser) {
      return {
        success: false,
        error:
          "An account with this phone number already exists. Please sign in instead.",
      };
    }

    // Using native Firebase auth - no reCAPTCHA needed!
    console.log("Calling Firebase signInWithPhoneNumber...");
    const confirmation = await auth().signInWithPhoneNumber(formattedPhone);
    console.log(
      "Firebase confirmation received:",
      confirmation ? "success" : "failed"
    );

    return {
      success: true,
      confirmation,
      verificationId: confirmation.verificationId,
    };
  } catch (error) {
    console.error("Error sending OTP:", error);
    console.error("Error code:", error.code);
    console.error("Error message:", error.message);
    return {
      success: false,
      error: getPhoneAuthErrorMessage(error),
    };
  }
};

// Verify OTP and create user in your existing system
export const verifyPhoneOTP = async (
  confirmation,
  otpCode,
  userData = null
) => {
  try {
    const result = await confirmation.confirm(otpCode);

    if (result.user) {
      const nativeUser = result.user;

      // For new user registration
      if (userData) {
        const userDataToSave = {
          fullName: userData.fullName || "",
          phoneNumber: nativeUser.phoneNumber,
          email: userData.email || "",
          dateOfBirth: userData.dateOfBirth || "",
          createdAt: new Date().toISOString(),
          emailVerified: true, // Phone verified users are considered verified
          authMethod: "phone",
          role: "user",
        };

        await set(ref(database, `users/${nativeUser.uid}`), userDataToSave);

        // Request notification permission for new users
        await requestNotificationPermission();
      }

      // Sign out from native Firebase (we'll use web SDK for session management)
      await auth().signOut();

      // Get user data from database
      const userDataSnapshot = await get(
        ref(database, `users/${nativeUser.uid}`)
      );
      const savedUserData = userDataSnapshot.val();

      return {
        success: true,
        user: {
          uid: nativeUser.uid,
          phoneNumber: nativeUser.phoneNumber,
          ...savedUserData,
        },
      };
    }
  } catch (error) {
    console.error("Error verifying OTP:", error);
    return {
      success: false,
      error: getPhoneAuthErrorMessage(error),
    };
  }
};

// Find user by phone number
export const findUserByPhone = async (phoneNumber) => {
  try {
    const usersRef = ref(database, "users");
    const snapshot = await get(usersRef);
    const users = snapshot.val();

    if (users) {
      const userEntry = Object.entries(users).find(
        ([uid, user]) => user.phoneNumber === phoneNumber
      );

      if (userEntry) {
        return {
          uid: userEntry[0],
          ...userEntry[1],
        };
      }
    }

    return null;
  } catch (error) {
    console.error("Error finding user by phone:", error);
    return null;
  }
};

// Phone auth sign in for existing users
export const signInWithPhone = async (phoneNumber) => {
  try {
    const phoneError = validatePhoneNumber(phoneNumber);
    if (phoneError) {
      return {
        success: false,
        error: phoneError,
      };
    }

    const formattedPhone = formatPhoneNumber(phoneNumber);

    // Check if user exists
    const existingUser = await findUserByPhone(formattedPhone);
    if (!existingUser) {
      return {
        success: false,
        error: "No account found with this phone number. Please sign up first.",
      };
    }

    // Send OTP
    const confirmation = await auth().signInWithPhoneNumber(formattedPhone);

    return {
      success: true,
      confirmation,
      verificationId: confirmation.verificationId,
      existingUser,
    };
  } catch (error) {
    console.error("Error signing in with phone:", error);
    return {
      success: false,
      error: getPhoneAuthErrorMessage(error),
    };
  }
};

// Confirm phone sign in
export const confirmPhoneSignIn = async (
  confirmation,
  otpCode,
  existingUser
) => {
  try {
    const result = await verifyPhoneOTP(confirmation, otpCode);

    if (result.success) {
      // Update last login
      await update(ref(database, `users/${existingUser.uid}`), {
        lastLogin: new Date().toISOString(),
      });

      // Request notification permission
      await requestNotificationPermission();

      return {
        success: true,
        user: {
          ...existingUser,
          lastLogin: new Date().toISOString(),
        },
      };
    } else {
      return result;
    }
  } catch (error) {
    console.error("Error confirming phone sign in:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Error message mapping
const getPhoneAuthErrorMessage = (error) => {
  switch (error.code) {
    case "auth/invalid-phone-number":
      return "Invalid phone number format. Please check and try again.";
    case "auth/missing-phone-number":
      return "Phone number is required.";
    case "auth/quota-exceeded":
      return "Too many requests. Please try again later.";
    case "auth/user-disabled":
      return "This phone number has been disabled.";
    case "auth/invalid-verification-code":
      return "Invalid verification code. Please check and try again.";
    case "auth/invalid-verification-id":
      return "Invalid verification session. Please try again.";
    case "auth/code-expired":
      return "Verification code has expired. Please request a new one.";
    case "auth/too-many-requests":
      return "Too many attempts. Please try again later.";
    case "auth/network-request-failed":
      return "Network error. Please check your connection and try again.";
    case "auth/internal-error":
      return "Phone authentication not configured. Please add your phone number as a test number in Firebase Console.";
    default:
      return error.message || "An error occurred during phone verification.";
  }
};
