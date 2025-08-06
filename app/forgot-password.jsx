import {
  View,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Platform,
  StatusBar,
  TouchableOpacity,
  Alert,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedInput } from "@/components/ThemedInput";
import { ThemedButton } from "@/components/ThemedButton";
import { CountryCodePicker } from "@/components/CountryCodePicker";
import { useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  signInWithPhonePassword,
  changeUserPassword,
  updateUserProfile,
  resetPasswordWithOTP,
} from "@/utils/auth";
import {
  sendWhatsAppOTP,
  verifyOTP,
  validatePhoneNumber,
  formatPhoneForWhatsApp,
  generateOTP,
} from "@/utils/twilioWhatsApp";
import { ref, get, update } from "firebase/database";
import { database, auth } from "@/utils/firebase";
import { signInWithEmailAndPassword, updatePassword } from "firebase/auth";

const DEFAULT_COUNTRY = {
  name: "Lebanon",
  code: "LB",
  dialCode: "+961",
  flag: "🇱🇧",
};

// Temporary OTP storage (in production, use Redis or similar)
const otpStorage = new Map();

export default function ForgotPassword() {
  const [step, setStep] = useState(1); // 1: Phone, 2: OTP, 3: New Password
  const [formData, setFormData] = useState({
    phone: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [selectedCountry, setSelectedCountry] = useState(DEFAULT_COUNTRY);
  const [otpCode, setOtpCode] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [existingUser, setExistingUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const router = useRouter();

  const backgroundColor = useThemeColor({}, "background");
  const mainColor = useThemeColor({}, "mainColor");

  const handlePhoneChange = (text) => {
    // Remove all non-digits and format based on selected country
    let cleaned = text.replace(/\D/g, "");

    // Remove country code if user typed it
    if (selectedCountry.dialCode === "+961" && cleaned.startsWith("961")) {
      cleaned = cleaned.substring(3);
    } else if (selectedCountry.dialCode === "+1" && cleaned.startsWith("1")) {
      cleaned = cleaned.substring(1);
    }

    // Limit length based on country (Lebanon = 8 digits, US/CA = 10 digits, etc.)
    const maxLength =
      selectedCountry.dialCode === "+961"
        ? 8
        : selectedCountry.dialCode === "+1"
        ? 10
        : 15;

    if (cleaned.length <= maxLength) {
      setFormData({ ...formData, phone: cleaned });
    }
  };

  const getFullPhoneNumber = () => {
    if (!formData.phone) return "";
    return `${selectedCountry.dialCode}${formData.phone}`;
  };

  const getPhonePlaceholder = () => {
    switch (selectedCountry.dialCode) {
      case "+961":
        return "Enter 8 digits";
      case "+1":
        return "Enter 10 digits";
      default:
        return "Enter phone number";
    }
  };

  const handleSendOTP = async () => {
    try {
      setLoading(true);
      setError(null);

      if (!formData.phone) {
        setError("Please enter your phone number");
        return;
      }

      const fullPhone = getFullPhoneNumber();

      // Validate phone number
      const phoneError = validatePhoneNumber(fullPhone);
      if (phoneError) {
        setError(phoneError);
        return;
      }

      // Format phone number for WhatsApp
      const formattedPhone = formatPhoneForWhatsApp(fullPhone);

      // Check if user exists in database
      const existingUserRef = ref(database, "users");
      const existingUserSnapshot = await get(existingUserRef);

      if (!existingUserSnapshot.exists()) {
        setError("No account found with this phone number");
        return;
      }

      const users = existingUserSnapshot.val();
      const user = Object.values(users).find((u) => u.phone === formattedPhone);

      if (!user) {
        setError("No account found with this phone number");
        return;
      }

      setExistingUser(user);

      // Generate OTP
      const otpCode = generateOTP();

      // Send OTP via WhatsApp
      const result = await sendWhatsAppOTP(formattedPhone, otpCode);

      if (result.success) {
        // Store OTP temporarily (expires in 5 minutes)
        const otpKey = `${formattedPhone}_reset`;
        otpStorage.set(otpKey, {
          otp: otpCode,
          user: user,
          timestamp: Date.now(),
          expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutes
        });

        setConfirmation({ otpKey });
        setStep(2);
      } else {
        setError(result.error || "Failed to send verification code");
      }
    } catch (error) {
      console.error("Error sending OTP:", error);
      setError("Failed to send verification code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    try {
      setLoading(true);
      setError(null);

      if (!otpCode) {
        setError("Please enter the verification code");
        return;
      }

      const otpKey = confirmation.otpKey;
      const storedData = otpStorage.get(otpKey);

      if (!storedData) {
        setError("Verification code has expired. Please request a new one.");
        return;
      }

      // Check if OTP has expired
      if (Date.now() > storedData.expiresAt) {
        otpStorage.delete(otpKey);
        setError("Verification code has expired. Please request a new one.");
        return;
      }

      // Verify OTP
      const isOTPValid = verifyOTP(otpCode, storedData.otp);

      if (!isOTPValid) {
        setError("Invalid verification code. Please try again.");
        return;
      }

      // OTP is valid, proceed to password reset
      setStep(3);
    } catch (error) {
      console.error("Error verifying OTP:", error);
      setError("Failed to verify code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    try {
      setLoading(true);
      setError(null);

      if (!formData.newPassword || !formData.confirmPassword) {
        setError("Please fill in all password fields");
        return;
      }

      if (formData.newPassword !== formData.confirmPassword) {
        setError("Passwords do not match");
        return;
      }

      if (formData.newPassword.length < 8) {
        setError("Password must be at least 8 characters long");
        return;
      }

      // Get the existing user data
      const otpKey = confirmation.otpKey;
      const storedData = otpStorage.get(otpKey);

      if (!storedData) {
        setError("Session expired. Please start again.");
        return;
      }

      const fullPhone = getFullPhoneNumber();

      // Use the dedicated password reset function
      const result = await resetPasswordWithOTP(
        fullPhone,
        formData.newPassword
      );

      if (result.success) {
        // Clean up OTP storage
        if (confirmation?.otpKey) {
          otpStorage.delete(confirmation.otpKey);
        }

        Alert.alert(
          "Password Reset Successful",
          result.message ||
            "Your password has been reset. Please sign in with your new password.",
          [
            {
              text: "OK",
              onPress: () => {
                router.replace("/signin");
              },
            },
          ]
        );
      } else {
        setError(result.error);
      }
    } catch (error) {
      console.error("Error resetting password:", error);
      setError("Failed to reset password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleBackToPhone = () => {
    setStep(1);
    setOtpCode("");
    setError(null);
  };

  const handleBackToOTP = () => {
    setStep(2);
    setFormData({ ...formData, newPassword: "", confirmPassword: "" });
    setError(null);
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      <View style={styles.stepContainer}>
        <View style={[styles.stepCircle, step >= 1 && styles.stepCircleActive]}>
          <ThemedText
            style={[styles.stepText, step >= 1 && styles.stepTextActive]}
          >
            1
          </ThemedText>
        </View>
        <ThemedText style={styles.stepLabel}>Phone</ThemedText>
      </View>
      <View style={[styles.stepLine, step >= 2 && styles.stepLineActive]} />
      <View style={styles.stepContainer}>
        <View style={[styles.stepCircle, step >= 2 && styles.stepCircleActive]}>
          <ThemedText
            style={[styles.stepText, step >= 2 && styles.stepTextActive]}
          >
            2
          </ThemedText>
        </View>
        <ThemedText style={styles.stepLabel}>Verify</ThemedText>
      </View>
      <View style={[styles.stepLine, step >= 3 && styles.stepLineActive]} />
      <View style={styles.stepContainer}>
        <View style={[styles.stepCircle, step >= 3 && styles.stepCircleActive]}>
          <ThemedText
            style={[styles.stepText, step >= 3 && styles.stepTextActive]}
          >
            3
          </ThemedText>
        </View>
        <ThemedText style={styles.stepLabel}>Reset</ThemedText>
      </View>
    </View>
  );

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor },
        Platform.OS === "android" && { paddingTop: StatusBar.currentHeight },
      ]}
    >
      <ThemedView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={mainColor} />
          </TouchableOpacity>
          <ThemedText style={styles.title}>Reset Password</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {renderStepIndicator()}

          {step === 1 && (
            // Step 1: Phone Number Input
            <>
              <ThemedText style={styles.stepTitle}>
                Enter your phone number
              </ThemedText>
              <ThemedText style={styles.stepDescription}>
                We'll send a verification code to reset your password
              </ThemedText>

              <View style={styles.phoneContainer}>
                <View style={styles.phoneInputContainer}>
                  <ThemedText style={styles.inputLabel}>
                    Phone Number
                  </ThemedText>
                  <View style={styles.phoneRow}>
                    <CountryCodePicker
                      selectedCountry={selectedCountry}
                      onCountryChange={setSelectedCountry}
                      style={styles.countryPicker}
                    />
                    <ThemedInput
                      value={formData.phone}
                      onChangeText={handlePhoneChange}
                      keyboardType="numeric"
                      placeholder="Enter phone number"
                      style={styles.phoneInput}
                    />
                  </View>
                </View>
              </View>

              {error && (
                <ThemedText style={styles.errorText}>{error}</ThemedText>
              )}

              <ThemedButton
                title="Send Verification Code"
                onPress={handleSendOTP}
                loading={loading}
                style={styles.button}
              />
            </>
          )}

          {step === 2 && (
            // Step 2: OTP Verification
            <>
              <ThemedText style={styles.stepTitle}>
                Enter verification code
              </ThemedText>
              <ThemedText style={styles.stepDescription}>
                We sent a code to {getFullPhoneNumber()}
              </ThemedText>

              <ThemedInput
                label="Verification Code"
                value={otpCode}
                onChangeText={setOtpCode}
                keyboardType="numeric"
                maxLength={6}
                placeholder="Enter 6-digit code"
                autoFocus
              />

              {error && (
                <ThemedText style={styles.errorText}>{error}</ThemedText>
              )}

              <ThemedButton
                title="Verify Code"
                onPress={handleVerifyOTP}
                loading={loading}
                style={styles.button}
              />

              <TouchableOpacity
                onPress={handleBackToPhone}
                style={styles.backButton}
              >
                <ThemedText style={styles.backButtonText}>
                  ← Back to phone number
                </ThemedText>
              </TouchableOpacity>
            </>
          )}

          {step === 3 && (
            // Step 3: New Password
            <>
              <ThemedText style={styles.stepTitle}>
                Create new password
              </ThemedText>
              <ThemedText style={styles.stepDescription}>
                Choose a strong password for your account
              </ThemedText>

              <ThemedInput
                label="New Password"
                value={formData.newPassword}
                onChangeText={(text) =>
                  setFormData({ ...formData, newPassword: text })
                }
                secureTextEntry
                placeholder="Enter new password"
              />

              <ThemedInput
                label="Confirm New Password"
                value={formData.confirmPassword}
                onChangeText={(text) =>
                  setFormData({ ...formData, confirmPassword: text })
                }
                secureTextEntry
                placeholder="Re-enter new password"
              />

              {error && (
                <ThemedText style={styles.errorText}>{error}</ThemedText>
              )}

              <ThemedButton
                title="Reset Password"
                onPress={handleResetPassword}
                loading={loading}
                style={styles.button}
              />

              <TouchableOpacity
                onPress={handleBackToOTP}
                style={styles.backButton}
              >
                <ThemedText style={styles.backButtonText}>
                  ← Back to verification
                </ThemedText>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 30,
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
  },
  scrollContent: {
    flexGrow: 1,
  },
  stepIndicator: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 40,
  },
  stepContainer: {
    alignItems: "center",
  },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#E5E7EB",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  stepCircleActive: {
    backgroundColor: "#96897B",
  },
  stepText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#6B7280",
  },
  stepTextActive: {
    color: "#FFFFFF",
  },
  stepLabel: {
    fontSize: 12,
    color: "#6B7280",
  },
  stepLine: {
    width: 40,
    height: 2,
    backgroundColor: "#E5E7EB",
    marginHorizontal: 10,
    marginBottom: 24,
  },
  stepLineActive: {
    backgroundColor: "#96897B",
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 12,
  },
  stepDescription: {
    fontSize: 16,
    textAlign: "center",
    opacity: 0.7,
    marginBottom: 32,
    lineHeight: 22,
  },
  button: {
    marginTop: 24,
    marginBottom: 16,
  },
  errorText: {
    color: "red",
    marginBottom: 16,
    textAlign: "center",
  },
  backButton: {
    alignItems: "center",
    paddingVertical: 12,
  },
  backButtonText: {
    fontSize: 16,
    opacity: 0.7,
  },
  // Phone Input Styles
  phoneContainer: {
    marginBottom: 16,
  },
  phoneInputContainer: {
    // Container for the entire phone input section
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 8,
    opacity: 0.8,
  },
  phoneRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 12,
  },
  countryPicker: {
    flex: 0,
    minWidth: 100,
  },
  phoneInput: {
    flex: 1,
    marginBottom: 0,
  },
});
