import { auth, database, functions } from "./firebase";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updatePassword,
  updateEmail,
  reauthenticateWithCredential,
  EmailAuthProvider,
  deleteUser,
} from "firebase/auth";
import { httpsCallable } from "firebase/functions";
import { ref, set, get, update, remove } from "firebase/database";
import { requestNotificationPermission } from "./permissions";
import {
  sendWhatsAppOTP,
  verifyOTP,
  validatePhoneNumber,
  formatPhoneForWhatsApp,
  generateOTP,
} from "./twilioWhatsApp";

// Password validation function
const validatePassword = (password) => {
  const minLength = 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSymbols = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  if (password.length < minLength) {
    return "Password must be at least 8 characters long";
  }
  if (!hasUpperCase) {
    return "Password must contain at least one uppercase letter";
  }
  if (!hasLowerCase) {
    return "Password must contain at least one lowercase letter";
  }
  if (!hasNumbers) {
    return "Password must contain at least one number";
  }
  if (!hasSymbols) {
    return 'Password must contain at least one symbol (!@#$%^&*(),.?":{}|<>)';
  }
  return null; // Password is valid
};

// Temporary OTP storage (in production, use Redis or similar)
const otpStorage = new Map();

// Phone number signup - Primary method with WhatsApp OTP + User Password
export const signUpWithPhone = async (userData) => {
  try {
    // Basic validation
    if (!userData.fullName) {
      return {
        success: false,
        error: "Full name is required",
      };
    }

    if (!userData.phone) {
      return {
        success: false,
        error: "Phone number is required",
      };
    }

    if (!userData.password) {
      return {
        success: false,
        error: "Password is required",
      };
    }

    if (userData.password !== userData.confirmPassword) {
      return {
        success: false,
        error: "Passwords do not match",
      };
    }

    // Validate password strength
    const passwordError = validatePassword(userData.password);
    if (passwordError) {
      return {
        success: false,
        error: passwordError,
      };
    }

    // Validate phone number
    const phoneError = validatePhoneNumber(userData.phone);
    if (phoneError) {
      return {
        success: false,
        error: phoneError,
      };
    }

    // Format phone number for WhatsApp
    const formattedPhone = formatPhoneForWhatsApp(userData.phone);

    // Check if user already exists
    const existingUserRef = ref(database, "users");
    const existingUserSnapshot = await get(existingUserRef);

    if (existingUserSnapshot.exists()) {
      const users = existingUserSnapshot.val();
      const existingUser = Object.values(users).find(
        (user) => user.phone === formattedPhone
      );

      if (existingUser) {
        return {
          success: false,
          error:
            "An account with this phone number already exists. Please sign in instead.",
        };
      }
    }

    // Generate OTP
    const otpCode = generateOTP();

    // Send OTP via WhatsApp
    const result = await sendWhatsAppOTP(formattedPhone, otpCode);

    if (result.success) {
      // Store OTP temporarily (expires in 5 minutes)
      const otpKey = `${formattedPhone}_signup`;
      otpStorage.set(otpKey, {
        otp: otpCode,
        userData: userData,
        timestamp: Date.now(),
        expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutes
      });

      return {
        success: true,
        confirmation: { otpKey }, // Custom confirmation object
        verificationId: otpKey,
        pendingUserData: userData,
      };
    } else {
      return result;
    }
  } catch (error) {
    console.error("Error in signUpWithPhone:", error);
    return {
      success: false,
      error: error.message || "An error occurred during phone signup",
    };
  }
};

// Confirm phone signup with WhatsApp OTP
export const confirmPhoneSignUp = async (confirmation, otpCode, userData) => {
  try {
    const otpKey = confirmation.otpKey;

    // Get stored OTP data
    const storedData = otpStorage.get(otpKey);

    if (!storedData) {
      return {
        success: false,
        error: "OTP has expired or is invalid. Please request a new code.",
      };
    }

    // Check if OTP has expired
    if (Date.now() > storedData.expiresAt) {
      otpStorage.delete(otpKey);
      return {
        success: false,
        error: "OTP has expired. Please request a new code.",
      };
    }

    // Verify OTP
    const isOTPValid = verifyOTP(otpCode, storedData.otp);

    if (!isOTPValid) {
      return {
        success: false,
        error: "Invalid verification code. Please try again.",
      };
    }

    // OTP is valid, create Firebase user account
    const formattedPhone = formatPhoneForWhatsApp(userData.phone);

    // Create a temporary email for Firebase Auth (required) with new domain
    const tempEmail = `${formattedPhone
      .replace(/\+/g, "")
      .replace(/\s/g, "")}@salahsalame.app`;

    // Use the user's password instead of generating a random one
    const userPassword = userData.password;

    // Create Firebase user
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      tempEmail,
      userPassword
    );

    const user = userCredential.user;

    // Create user profile in database
    const userProfile = {
      uid: user.uid,
      fullName: userData.fullName,
      phone: formattedPhone,
      email: userData.email || "", // Optional email
      dateOfBirth: userData.dateOfBirth || "",
      createdAt: new Date().toISOString(),
      emailVerified: false,
      phoneVerified: true, // Phone is verified via WhatsApp
      authMethod: "phone",
      tempEmail: tempEmail, // Store temp email for reference
      // Note: We don't store the user's actual password for security
    };

    // Save user profile
    await set(ref(database, `users/${user.uid}`), userProfile);

    // Clean up OTP storage
    otpStorage.delete(otpKey);

    // Request notification permission
    try {
      await requestNotificationPermission(user.uid);
    } catch (error) {
      console.log("Notification permission not granted:", error);
    }

    return {
      success: true,
      user: user,
      userId: user.uid,
    };
  } catch (error) {
    console.error("Error in confirmPhoneSignUp:", error);

    // Clean up OTP storage on error
    if (confirmation?.otpKey) {
      otpStorage.delete(confirmation.otpKey);
    }

    let errorMessage = "An error occurred during phone verification";

    if (error.code === "auth/email-already-in-use") {
      errorMessage = "Account creation failed. Please try again.";
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
};

// Phone number signin - Direct login with phone + password (NO OTP)
export const signInWithPhonePassword = async (phoneNumber, password) => {
  try {
    // Validate inputs
    if (!phoneNumber) {
      return {
        success: false,
        error: "Phone number is required",
      };
    }

    if (!password) {
      return {
        success: false,
        error: "Password is required",
      };
    }

    // Validate phone number format
    const phoneError = validatePhoneNumber(phoneNumber);
    if (phoneError) {
      return {
        success: false,
        error: phoneError,
      };
    }

    // Format phone number
    const formattedPhone = formatPhoneForWhatsApp(phoneNumber);

    // Check if user exists in database
    const existingUserRef = ref(database, "users");
    const existingUserSnapshot = await get(existingUserRef);

    if (!existingUserSnapshot.exists()) {
      return {
        success: false,
        error: "No account found with this phone number. Please sign up first.",
      };
    }

    const users = existingUserSnapshot.val();
    const existingUser = Object.values(users).find(
      (user) => user.phone === formattedPhone
    );

    if (!existingUser) {
      return {
        success: false,
        error: "No account found with this phone number. Please sign up first.",
      };
    }

    // Create temp email for Firebase Auth sign-in
    const tempEmail = `${formattedPhone
      .replace(/\+/g, "")
      .replace(/\s/g, "")}@salahsalame.app`;

    // Sign in with Firebase Auth
    const userCredential = await signInWithEmailAndPassword(
      auth,
      tempEmail,
      password
    );

    // Request notification permission after successful sign-in
    try {
      await requestNotificationPermission(userCredential.user.uid);
    } catch (error) {
      console.log("Notification permission not granted:", error);
    }

    // Get user data from database (same as signInUser function)
    const userDataSnapshot = await get(
      ref(database, `users/${userCredential.user.uid}`)
    );
    const userData = userDataSnapshot.val();

    // Sync phone verification status from database to ensure consistency
    if (userData && userData.phoneVerified !== undefined) {
      await update(ref(database, `users/${userCredential.user.uid}`), {
        phoneVerified: userData.phoneVerified,
        updatedAt: new Date().toISOString(),
      });
    }

    return {
      success: true,
      user: {
        ...userData,
        uid: userCredential.user.uid,
        emailVerified: userCredential.user.emailVerified,
      },
    };
  } catch (error) {
    console.error("Error in signInWithPhonePassword:", error);

    let errorMessage = "An error occurred during sign in";

    switch (error.code) {
      case "auth/invalid-email":
        errorMessage = "Invalid phone number format";
        break;
      case "auth/user-disabled":
        errorMessage = "This account has been disabled. Please contact support";
        break;
      case "auth/user-not-found":
        errorMessage = "No account found with this phone number";
        break;
      case "auth/wrong-password":
        errorMessage = "Incorrect password. Please try again";
        break;
      case "auth/invalid-credential":
        errorMessage = "Invalid phone number or password. Please try again";
        break;
      case "auth/network-request-failed":
        errorMessage =
          "Network error. Please check your connection and try again";
        break;
      case "auth/too-many-requests":
        errorMessage = "Too many failed attempts. Please try again later";
        break;
      default:
        errorMessage = error.message;
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
};

// Email signup - Keep as fallback option
export const signUpUser = async (userData) => {
  try {
    // Validate passwords match
    if (userData.password !== userData.confirmPassword) {
      return {
        success: false,
        error: "Passwords do not match",
      };
    }

    // Validate password strength
    const passwordError = validatePassword(userData.password);
    if (passwordError) {
      return {
        success: false,
        error: passwordError,
      };
    }

    // Create user with email and password
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      userData.email,
      userData.password
    );

    // Send email verification
    await sendEmailVerification(userCredential.user);

    // Save user data to Realtime Database
    const userDataToSave = {
      fullName: userData.fullName,
      email: userData.email,
      phone: userData.phone || "",
      dateOfBirth: userData.dateOfBirth || "",
      authMethod: "email",
    };

    await saveUserData(userCredential.user.uid, userDataToSave);

    // Get the complete user data from database (similar to signInUser)
    const userDataSnapshot = await get(
      ref(database, `users/${userCredential.user.uid}`)
    );
    const savedUserData = userDataSnapshot.val();

    return {
      success: true,
      userId: userCredential.user.uid,
      user: {
        ...savedUserData,
        uid: userCredential.user.uid,
        emailVerified: userCredential.user.emailVerified,
      },
    };
  } catch (error) {
    console.error("Error in signUpUser:", error);
    let errorMessage = "An error occurred during account creation";

    switch (error.code) {
      case "auth/email-already-in-use":
        errorMessage = "An account with this email already exists";
        break;
      case "auth/invalid-email":
        errorMessage = "Please enter a valid email address";
        break;
      case "auth/weak-password":
        errorMessage = "Password is too weak";
        break;
      case "auth/network-request-failed":
        errorMessage =
          "Network error. Please check your connection and try again";
        break;
      case "auth/too-many-requests":
        errorMessage = "Too many attempts. Please try again later";
        break;
      default:
        errorMessage = error.message;
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
};

const saveUserData = async (userId, userData) => {
  try {
    await set(ref(database, `users/${userId}`), {
      ...userData,
      createdAt: new Date().toISOString(),
      emailVerified: false,
    });
  } catch (error) {
    console.error("Error saving user data:", error);
    throw error;
  }
};

// DEPRECATED: Phone number signin with OTP - keeping for backward compatibility
export const signInWithPhoneNumber = async (phoneNumber) => {
  try {
    // Validate phone number
    const phoneError = validatePhoneNumber(phoneNumber);
    if (phoneError) {
      return {
        success: false,
        error: phoneError,
      };
    }

    // Format phone number for WhatsApp
    const formattedPhone = formatPhoneForWhatsApp(phoneNumber);

    // Check if user exists
    const existingUserRef = ref(database, "users");
    const existingUserSnapshot = await get(existingUserRef);

    if (!existingUserSnapshot.exists()) {
      return {
        success: false,
        error: "No account found with this phone number. Please sign up first.",
      };
    }

    const users = existingUserSnapshot.val();
    const existingUser = Object.values(users).find(
      (user) => user.phone === formattedPhone
    );

    if (!existingUser) {
      return {
        success: false,
        error: "No account found with this phone number. Please sign up first.",
      };
    }

    // Generate OTP
    const otpCode = generateOTP();

    // Send OTP via WhatsApp
    const result = await sendWhatsAppOTP(formattedPhone, otpCode);

    if (result.success) {
      // Store OTP temporarily (expires in 5 minutes)
      const otpKey = `${formattedPhone}_signin`;
      otpStorage.set(otpKey, {
        otp: otpCode,
        existingUser: existingUser,
        timestamp: Date.now(),
        expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutes
      });

      return {
        success: true,
        confirmation: { otpKey },
        verificationId: otpKey,
        existingUser: existingUser,
      };
    } else {
      return result;
    }
  } catch (error) {
    console.error("Error in signInWithPhoneNumber:", error);
    return {
      success: false,
      error: error.message || "An error occurred during phone signin",
    };
  }
};

// DEPRECATED: Confirm phone signin with WhatsApp OTP - keeping for backward compatibility
export const confirmPhoneSignIn = async (
  confirmation,
  otpCode,
  existingUser
) => {
  try {
    const otpKey = confirmation.otpKey;

    // Get stored OTP data
    const storedData = otpStorage.get(otpKey);

    if (!storedData) {
      return {
        success: false,
        error: "OTP has expired or is invalid. Please request a new code.",
      };
    }

    // Check if OTP has expired
    if (Date.now() > storedData.expiresAt) {
      otpStorage.delete(otpKey);
      return {
        success: false,
        error: "OTP has expired. Please request a new code.",
      };
    }

    // Verify OTP
    const isOTPValid = verifyOTP(otpCode, storedData.otp);

    if (!isOTPValid) {
      return {
        success: false,
        error: "Invalid verification code. Please try again.",
      };
    }

    // OTP is valid, sign in user
    const userData = storedData.existingUser;

    // Sign in with temporary email and password
    const userCredential = await signInWithEmailAndPassword(
      auth,
      userData.tempEmail,
      userData.tempPassword || "TempPass123!" // Use stored temp password
    );

    // Clean up OTP storage
    otpStorage.delete(otpKey);

    // Request notification permission
    try {
      await requestNotificationPermission(userCredential.user.uid);
    } catch (error) {
      console.log("Notification permission not granted:", error);
    }

    return {
      success: true,
      user: userCredential.user,
    };
  } catch (error) {
    console.error("Error in confirmPhoneSignIn:", error);

    // Clean up OTP storage on error
    if (confirmation?.otpKey) {
      otpStorage.delete(confirmation.otpKey);
    }

    return {
      success: false,
      error: error.message || "An error occurred during phone verification",
    };
  }
};

// Email signin - Keep as fallback option
export const signInUser = async (email, password) => {
  try {
    // Sign in user with email and password
    const userCredential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    // Request notification permission after successful sign-in
    await requestNotificationPermission();

    // Get user data from database
    const userDataSnapshot = await get(
      ref(database, `users/${userCredential.user.uid}`)
    );
    const userData = userDataSnapshot.val();

    // Sync email verification status from Firebase Auth to database
    if (
      userData &&
      userData.emailVerified !== userCredential.user.emailVerified
    ) {
      await update(ref(database, `users/${userCredential.user.uid}`), {
        emailVerified: userCredential.user.emailVerified,
        updatedAt: new Date().toISOString(),
      });
    }

    return {
      success: true,
      user: {
        ...userData,
        uid: userCredential.user.uid,
        emailVerified: userCredential.user.emailVerified,
      },
    };
  } catch (error) {
    console.error("Error in signInUser:", error);
    let errorMessage = "An error occurred during sign in";

    switch (error.code) {
      case "auth/invalid-email":
        errorMessage = "Please enter a valid email address";
        break;
      case "auth/user-disabled":
        errorMessage = "This account has been disabled. Please contact support";
        break;
      case "auth/user-not-found":
        errorMessage = "No account found with this email address";
        break;
      case "auth/wrong-password":
        errorMessage = "Incorrect password. Please try again";
        break;
      case "auth/invalid-credential":
        errorMessage = "Invalid email or password. Please try again";
        break;
      case "auth/network-request-failed":
        errorMessage =
          "Network error. Please check your connection and try again";
        break;
      case "auth/too-many-requests":
        errorMessage = "Too many failed attempts. Please try again later";
        break;
      case "auth/operation-not-allowed":
        errorMessage =
          "Email/password sign-in is not enabled. Please contact support";
        break;
      default:
        errorMessage = error.message;
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
};

export const signOutUser = async () => {
  try {
    await signOut(auth);
    return { success: true };
  } catch (error) {
    console.error("Error signing out:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Password Reset Functions
export const sendPasswordReset = async (email) => {
  try {
    await sendPasswordResetEmail(auth, email);
    return {
      success: true,
      message:
        "Password reset email sent successfully. Please check your inbox",
    };
  } catch (error) {
    console.error("Error sending password reset email:", error);
    let errorMessage = "An error occurred while sending password reset email";

    switch (error.code) {
      case "auth/invalid-email":
        errorMessage = "Please enter a valid email address";
        break;
      case "auth/user-not-found":
        errorMessage = "No account found with this email address";
        break;
      case "auth/network-request-failed":
        errorMessage =
          "Network error. Please check your connection and try again";
        break;
      case "auth/too-many-requests":
        errorMessage = "Too many requests. Please wait before trying again";
        break;
      default:
        errorMessage = error.message;
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
};

// Update user profile information
export const updateUserProfile = async (userId, profileData) => {
  try {
    const userRef = ref(database, `users/${userId}`);
    await update(userRef, {
      ...profileData,
      updatedAt: new Date().toISOString(),
    });

    return {
      success: true,
      message: "Profile updated successfully",
    };
  } catch (error) {
    console.error("Error updating user profile:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Change user password
export const changeUserPassword = async (currentPassword, newPassword) => {
  try {
    const user = auth.currentUser;
    if (!user) {
      return {
        success: false,
        error: "No user is currently signed in",
      };
    }

    // Re-authenticate user with current password
    const credential = EmailAuthProvider.credential(
      user.email,
      currentPassword
    );
    await reauthenticateWithCredential(user, credential);

    // Update password
    await updatePassword(user, newPassword);

    return {
      success: true,
      message: "Password changed successfully",
    };
  } catch (error) {
    console.error("Error changing password:", error);
    let errorMessage = "An error occurred while changing password";

    switch (error.code) {
      case "auth/wrong-password":
        errorMessage = "Current password is incorrect";
        break;
      case "auth/weak-password":
        errorMessage = "New password is too weak";
        break;
      default:
        errorMessage = error.message;
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
};

// Update user email
export const changeUserEmail = async (currentPassword, newEmail) => {
  try {
    const user = auth.currentUser;
    if (!user) {
      return {
        success: false,
        error: "No user is currently signed in",
      };
    }

    // Re-authenticate user with current password
    const credential = EmailAuthProvider.credential(
      user.email,
      currentPassword
    );
    await reauthenticateWithCredential(user, credential);

    // Update email in Firebase Auth
    await updateEmail(user, newEmail);

    // Update email in database
    await updateUserProfile(user.uid, { email: newEmail });

    return {
      success: true,
      message: "Email updated successfully",
    };
  } catch (error) {
    console.error("Error changing email:", error);
    let errorMessage = "An error occurred while changing email";

    switch (error.code) {
      case "auth/wrong-password":
        errorMessage = "Current password is incorrect";
        break;
      case "auth/email-already-in-use":
        errorMessage = "This email is already in use";
        break;
      case "auth/invalid-email":
        errorMessage = "Invalid email address";
        break;
      default:
        errorMessage = error.message;
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
};

// Resend email verification
export const resendEmailVerification = async () => {
  try {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
      return {
        success: true,
        message: "Verification email sent successfully",
      };
    } else {
      return {
        success: false,
        error: "No user is currently signed in",
      };
    }
  } catch (error) {
    console.error("Error sending verification email:", error);
    let errorMessage = "Failed to send verification email";

    switch (error.code) {
      case "auth/too-many-requests":
        errorMessage = "Too many requests. Please try again later";
        break;
      case "auth/user-not-found":
        errorMessage = "User not found";
        break;
      default:
        errorMessage = error.message;
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
};

export const deleteUserAccount = async (currentPassword) => {
  try {
    const user = auth.currentUser;
    if (!user) {
      return {
        success: false,
        error: "No user is currently signed in",
      };
    }

    // Re-authenticate user before deletion
    const credential = EmailAuthProvider.credential(
      user.email,
      currentPassword
    );
    await reauthenticateWithCredential(user, credential);

    // Delete user data from database first
    await remove(ref(database, `users/${user.uid}`));

    // Delete user bookings
    await remove(ref(database, `bookings/${user.uid}`));

    // Delete user notification tokens
    await remove(ref(database, `userNotificationTokens/${user.uid}`));

    // Delete Firebase Auth user
    await deleteUser(user);

    return {
      success: true,
      message: "Account deleted successfully",
    };
  } catch (error) {
    console.error("Error deleting user account:", error);
    let errorMessage = "Failed to delete account";

    switch (error.code) {
      case "auth/wrong-password":
        errorMessage = "Incorrect password. Please try again";
        break;
      case "auth/user-not-found":
        errorMessage = "User not found";
        break;
      case "auth/too-many-requests":
        errorMessage = "Too many attempts. Please try again later";
        break;
      case "auth/requires-recent-login":
        errorMessage =
          "Please sign out and sign back in before deleting your account";
        break;
      default:
        errorMessage = error.message;
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
};

// Password reset using Firebase Cloud Function - Professional approach
export const resetPasswordWithOTP = async (phoneNumber, newPassword) => {
  try {
    // Validate inputs
    if (!phoneNumber || !newPassword) {
      return {
        success: false,
        error: "Phone number and new password are required",
      };
    }

    // Call the Firebase Cloud Function
    const resetPasswordFunction = httpsCallable(functions, "resetPassword");
    const result = await resetPasswordFunction({
      phone: phoneNumber,
      newPassword: newPassword,
    });

    return result.data;
  } catch (error) {
    console.error("Error calling resetPassword cloud function:", error);

    // Handle Firebase Functions errors
    if (error.code === "functions/invalid-argument") {
      return {
        success: false,
        error: "Invalid phone number or password format",
      };
    } else if (error.code === "functions/not-found") {
      return {
        success: false,
        error: "No account found with this phone number",
      };
    } else if (error.code === "functions/unauthenticated") {
      return {
        success: false,
        error: "Authentication required",
      };
    } else {
      return {
        success: false,
        error: "Failed to reset password. Please try again.",
      };
    }
  }
};
