// Twilio credentials from environment variables
const TWILIO_ACCOUNT_SID = process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN;
const TWILIO_WHATSAPP_NUMBER = process.env.EXPO_PUBLIC_TWILIO_WHATSAPP_NUMBER;

// Approved WhatsApp template SID
const WHATSAPP_TEMPLATE_SID = "HXd8ea71189aa09936520e8ae942fe72df";

// Business branding
const BUSINESS_NAME = "Salah Salame";
const BUSINESS_LOGO_URL =
  "https://firebasestorage.googleapis.com/v0/b/salah-salame.firebasestorage.app/o/light-ios-icon.png?alt=media&token=402fd21e-015a-4a5c-89d9-019e4991db5a"; // Replace with your hosted logo URL

// Twilio REST API base URL
const TWILIO_API_BASE_URL = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}`;

// Generate 6-digit OTP
export const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send OTP via WhatsApp using approved template with business branding
export const sendWhatsAppOTP = async (phoneNumber, otpCode) => {
  try {
    // Debug: Log environment variables (remove in production)
    console.log("🔍 Debug - Twilio Config:", {
      accountSid: TWILIO_ACCOUNT_SID
        ? `${TWILIO_ACCOUNT_SID.substring(0, 6)}...`
        : "MISSING",
      authToken: TWILIO_AUTH_TOKEN
        ? `${TWILIO_AUTH_TOKEN.substring(0, 6)}...`
        : "MISSING",
      whatsappNumber: TWILIO_WHATSAPP_NUMBER || "MISSING",
      templateSid: WHATSAPP_TEMPLATE_SID,
      businessName: BUSINESS_NAME,
      logoUrl: BUSINESS_LOGO_URL,
      apiUrl: TWILIO_API_BASE_URL,
    });

    // Check if credentials are properly loaded
    if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_WHATSAPP_NUMBER) {
      console.error("❌ Missing Twilio credentials in environment variables");
      return {
        success: false,
        error: "Configuration error. Please check your Twilio credentials.",
        twilioError: "Missing environment variables",
      };
    }

    // Format phone number for WhatsApp (must include whatsapp: prefix)
    const formattedNumber = `whatsapp:${phoneNumber}`;
    console.log("📱 Formatted phone number:", formattedNumber);

    // Create Basic Auth header
    const credentials = btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`);
    console.log("🔐 Auth header created:", credentials ? "SUCCESS" : "FAILED");

    // Prepare form data for template message with business branding
    const formData = new URLSearchParams();
    formData.append("From", TWILIO_WHATSAPP_NUMBER);
    formData.append("To", formattedNumber);
    formData.append("ContentSid", WHATSAPP_TEMPLATE_SID);

    // Template variables - the OTP code
    formData.append(
      "ContentVariables",
      JSON.stringify({
        1: otpCode, // The template expects the OTP code as variable 1
      })
    );

    // Add business logo as media attachment (if available)
    if (BUSINESS_LOGO_URL && !BUSINESS_LOGO_URL.includes("placeholder")) {
      formData.append("MediaUrl", BUSINESS_LOGO_URL);
      console.log("📸 Adding business logo:", BUSINESS_LOGO_URL);
    }

    // Send WhatsApp message via REST API using approved template
    console.log(
      "🚀 Making API call to:",
      `${TWILIO_API_BASE_URL}/Messages.json`
    );
    console.log("📤 Request body:", formData.toString());

    // Add timeout to prevent infinite loading
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 seconds

    const response = await fetch(`${TWILIO_API_BASE_URL}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    console.log("📥 Response status:", response.status);

    // Safe JSON parsing with error handling
    let responseData;
    try {
      responseData = await response.json();
    } catch (jsonError) {
      console.error("❌ Failed to parse JSON response:", jsonError);
      throw new Error("Invalid response format from Twilio API");
    }

    console.log("📥 Response data:", responseData);

    if (response.ok) {
      return {
        success: true,
        messageId: responseData.sid,
        otpCode: otpCode,
        businessName: BUSINESS_NAME,
        logoUrl: BUSINESS_LOGO_URL,
      };
    } else {
      // Handle Twilio API errors
      let errorMessage = "Failed to send WhatsApp message. Please try again.";

      if (responseData.code === 63016) {
        errorMessage =
          "Unable to send WhatsApp message. The template might need approval or the number is not valid.";
      } else if (responseData.code === 21211) {
        errorMessage =
          "Invalid phone number format. Please check your phone number.";
      } else if (responseData.code === 21608) {
        errorMessage = "This phone number cannot receive WhatsApp messages.";
      } else if (responseData.code === 21614) {
        errorMessage =
          "Template not found or not approved. Please try again later.";
      } else if (responseData.message) {
        errorMessage = responseData.message;
      }

      return {
        success: false,
        error: errorMessage,
        twilioError: responseData.message,
        errorCode: responseData.code,
      };
    }
  } catch (error) {
    // CRITICAL: Clear timeout to prevent memory leak
    if (typeof timeoutId !== "undefined") {
      clearTimeout(timeoutId);
    }

    console.error("WhatsApp OTP sending error:", error);

    let errorMessage =
      "Network error. Please check your connection and try again.";

    if (error.name === "AbortError") {
      errorMessage = "Request timed out. Please try again.";
    } else if (error.message.includes("Network request failed")) {
      errorMessage = "Network error. Please check your internet connection.";
    } else if (error.message.includes("Invalid response format")) {
      errorMessage = "Server response error. Please try again.";
    }

    return {
      success: false,
      error: errorMessage,
      twilioError: error.message,
    };
  }
};

// Verify OTP (you'll store this temporarily in your app)
export const verifyOTP = (enteredOTP, sentOTP) => {
  return enteredOTP === sentOTP;
};

// Format international phone number for WhatsApp
export const formatPhoneForWhatsApp = (phoneNumber) => {
  // Remove any non-digit characters except + at the beginning
  let cleaned = phoneNumber.replace(/[^\d+]/g, "");

  // If it already starts with +, use it as is
  if (cleaned.startsWith("+")) {
    return cleaned;
  }

  // If it starts with digits only, add + at the beginning
  if (/^\d/.test(cleaned)) {
    return `+${cleaned}`;
  }

  return phoneNumber; // fallback
};

// Validate phone number
export const validatePhoneNumber = (phoneNumber) => {
  const cleaned = phoneNumber.replace(/\D/g, "");

  // Accept international phone numbers (8-15 digits including country code)
  if (!cleaned || cleaned.length < 8) {
    return "Please enter a valid phone number (minimum 8 digits)";
  }

  if (cleaned.length > 15) {
    return "Phone number too long (maximum 15 digits)";
  }

  return null;
};
