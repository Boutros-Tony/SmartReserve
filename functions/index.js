/**
 * Cloud Functions for Firebase - Hairdresser App
 * Professional password reset functionality using Firebase Admin SDK
 */

const { setGlobalOptions } = require("firebase-functions");
const { onRequest } = require("firebase-functions/v2/https");
const { onCall } = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");

// Initialize Firebase Admin SDK
admin.initializeApp();

// Set global options for cost control
setGlobalOptions({ maxInstances: 10 });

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
    return "Password must contain at least one symbol";
  }
  return null;
};

// Phone number validation and formatting
const validateAndFormatPhone = (phoneNumber) => {
  if (!phoneNumber) {
    return { isValid: false, error: "Phone number is required" };
  }

  // Remove all non-digit characters except +
  const cleaned = phoneNumber.replace(/[^\d+]/g, "");

  // Ensure it starts with +
  if (!cleaned.startsWith("+")) {
    return { isValid: false, error: "Phone number must include country code" };
  }

  // Basic validation - should be at least 8 digits after country code
  if (cleaned.length < 8) {
    return { isValid: false, error: "Invalid phone number format" };
  }

  return { isValid: true, formattedPhone: cleaned };
};

/**
 * Reset Password Function
 * Updates user password after OTP verification on client side
 */
exports.resetPassword = onCall(
  {
    cors: true,
    region: "us-central1",
  },
  async (request) => {
    try {
      const { phone, newPassword } = request.data;

      logger.info("Password reset request received", {
        phone: phone ? phone.substring(0, 5) + "***" : "unknown",
      });

      // Validate inputs
      if (!phone || !newPassword) {
        logger.warn("Missing required parameters", {
          phone: !!phone,
          newPassword: !!newPassword,
        });
        return {
          success: false,
          error: "Phone number and new password are required",
        };
      }

      // Validate phone number format
      const phoneValidation = validateAndFormatPhone(phone);
      if (!phoneValidation.isValid) {
        logger.warn("Invalid phone number format", {
          error: phoneValidation.error,
        });
        return {
          success: false,
          error: phoneValidation.error,
        };
      }

      const formattedPhone = phoneValidation.formattedPhone;

      // Validate new password strength
      const passwordError = validatePassword(newPassword);
      if (passwordError) {
        logger.warn("Password validation failed", { error: passwordError });
        return {
          success: false,
          error: passwordError,
        };
      }

      // Create temp email for Firebase Auth lookup
      const tempEmail = `${formattedPhone
        .replace(/\+/g, "")
        .replace(/\s/g, "")}@salahsalame.app`;

      try {
        // Get user by email from Firebase Auth
        const userRecord = await admin.auth().getUserByEmail(tempEmail);
        logger.info("User found in Firebase Auth", { uid: userRecord.uid });

        // Verify user exists in Realtime Database
        const userSnapshot = await admin
          .database()
          .ref(`users/${userRecord.uid}`)
          .once("value");
        if (!userSnapshot.exists()) {
          logger.warn("User not found in database", { uid: userRecord.uid });
          return {
            success: false,
            error: "User account not found",
          };
        }

        const userData = userSnapshot.val();

        // Verify phone number matches
        if (userData.phone !== formattedPhone) {
          logger.warn("Phone number mismatch", {
            requestPhone: formattedPhone.substring(0, 5) + "***",
            dbPhone: userData.phone
              ? userData.phone.substring(0, 5) + "***"
              : "unknown",
          });
          return {
            success: false,
            error: "Phone number verification failed",
          };
        }

        // Update password using Firebase Admin SDK
        await admin.auth().updateUser(userRecord.uid, {
          password: newPassword,
        });

        // Update database record with reset timestamp
        await admin.database().ref(`users/${userRecord.uid}`).update({
          passwordResetAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          // Clean up any old reset fields
          pendingPasswordReset: null,
          passwordResetToken: null,
          passwordResetCompleted: null,
        });

        logger.info("Password reset successful", { uid: userRecord.uid });

        return {
          success: true,
          message: "Password reset successfully. Please sign in.",
        };
      } catch (authError) {
        if (authError.code === "auth/user-not-found") {
          logger.warn("User not found in Auth", {
            email: tempEmail,
          });
          return {
            success: false,
            error: "No account found with this phone number",
          };
        }

        logger.error("Firebase Auth error", {
          code: authError.code,
          message: authError.message,
        });

        return {
          success: false,
          error: "Failed to reset password. Please try again.",
        };
      }
    } catch (error) {
      logger.error("Password reset function error", {
        error: error.message,
        stack: error.stack,
      });

      return {
        success: false,
        error: "An unexpected error occurred. Please try again.",
      };
    }
  }
);

// Health check endpoint
exports.healthCheck = onRequest((request, response) => {
  logger.info("Health check requested");
  response.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    service: "hairdresser-app-functions",
  });
});
