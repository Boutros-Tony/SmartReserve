import {
  View,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Platform,
  StatusBar,
  TouchableOpacity,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedInput } from "@/components/ThemedInput";
import { ThemedDatePicker } from "@/components/ThemedDatePicker";
import { ThemedButton } from "@/components/ThemedButton";
import { CountryCodePicker } from "@/components/CountryCodePicker";
import { useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import { signUpWithPhone, confirmPhoneSignUp } from "@/utils/auth";
import { useRouter } from "expo-router";
import { setOnboardingCompleted } from "@/utils/storage";
import { useAuth } from "@/contexts/AuthContext";
import { Ionicons } from "@expo/vector-icons";

const DEFAULT_COUNTRY = {
  name: "Lebanon",
  code: "LB",
  dialCode: "+961",
  flag: "🇱🇧",
};

export default function SignUp() {
  const [formData, setFormData] = useState({
    fullName: "",
    dateOfBirth: "",
    phone: "", // Required - primary authentication method
    email: "", // Optional
    password: "", // Required
    confirmPassword: "", // Required
  });
  const [selectedCountry, setSelectedCountry] = useState(DEFAULT_COUNTRY);
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const router = useRouter();
  const {
    enterGuestMode,
    getAuthRedirect,
    clearAuthRedirect,
    refreshUserData,
  } = useAuth();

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

  const handleSignUp = async () => {
    try {
      setLoading(true);
      setError(null);

      // Phone authentication - only method available
      if (
        !formData.fullName ||
        !formData.phone ||
        !formData.password ||
        !formData.confirmPassword
      ) {
        setError("Please fill in all required fields");
        return;
      }

      // Prepare data with full phone number
      const phoneUserData = {
        ...formData,
        phone: getFullPhoneNumber(),
      };

      const result = await signUpWithPhone(phoneUserData);

      if (result.success) {
        setConfirmation(result.confirmation);
        setOtpStep(true);
      } else {
        setError(result.error);
      }
    } catch (error) {
      setError(error.message);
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

      const phoneUserData = {
        ...formData,
        phone: getFullPhoneNumber(),
      };

      const result = await confirmPhoneSignUp(
        confirmation,
        otpCode,
        phoneUserData
      );

      if (result.success) {
        await completeSignup(result.user);
      } else {
        setError(result.error);
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const completeSignup = async (user) => {
    try {
      // Mark onboarding as completed for new users
      await setOnboardingCompleted();

      // Refresh user data to ensure AuthContext has the latest data
      try {
        await refreshUserData();
      } catch (error) {
        console.log("Note: User data will be available after refresh");
      }

      // Check if there's a redirect path
      const redirectInfo = getAuthRedirect();
      if (redirectInfo?.path) {
        // Clear the redirect info
        clearAuthRedirect();

        // Navigate to the redirect path with params
        if (redirectInfo.params) {
          router.replace({
            pathname: redirectInfo.path,
            params: redirectInfo.params,
          });
        } else {
          router.replace(redirectInfo.path);
        }
      } else {
        // Default behavior - navigate to home screen
        router.replace("/(tabs)/home");
      }
    } catch (error) {
      console.error("Error completing signup:", error);
      setError(
        "Signup completed but navigation failed. Please restart the app."
      );
    }
  };

  const handleGuestMode = async () => {
    try {
      // Mark onboarding as completed for guest users
      await setOnboardingCompleted();
      // Enter guest mode
      enterGuestMode();
      // Navigate to main app in guest mode
      router.replace("/(tabs)/home");
    } catch (error) {
      console.error("Error entering guest mode:", error);
    }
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

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor },
        Platform.OS === "android" && { paddingTop: StatusBar.currentHeight },
      ]}
    >
      <ThemedView style={styles.container}>
        {/* Header with Close Button */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleGuestMode}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={24} color="#666" />
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <ThemedText type="titleRegular" style={styles.title}>
            {otpStep ? "Verify Your Phone" : "Create an account"}
          </ThemedText>

          {otpStep ? (
            // OTP Verification Step
            <>
              <ThemedText style={styles.otpDescription}>
                We sent a verification code to {getFullPhoneNumber()}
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
                title="Verify & Create Account"
                onPress={handleVerifyOTP}
                loading={loading}
                style={styles.button}
              />
              <TouchableOpacity
                onPress={() => {
                  setOtpStep(false);
                  setOtpCode("");
                  setError(null);
                }}
                style={styles.backButton}
              >
                <ThemedText style={styles.backButtonText}>
                  ← Back to edit details
                </ThemedText>
              </TouchableOpacity>
            </>
          ) : (
            // Registration Form
            <>
              {/* Country Code Picker and Phone Input */}
              <View style={styles.phoneContainer}>
                <View style={styles.phoneInputContainer}>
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
                      placeholder="Phone Number"
                      style={styles.phoneInput}
                    />
                  </View>
                </View>
              </View>

              <ThemedInput
                label="Full Name"
                value={formData.fullName}
                onChangeText={(text) =>
                  setFormData({ ...formData, fullName: text })
                }
                placeholder="Full Name - Required"
              />

              <ThemedInput
                label="Your Email"
                value={formData.email}
                onChangeText={(text) =>
                  setFormData({ ...formData, email: text })
                }
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="Email - Optional"
              />

              <ThemedDatePicker
                label="Date of Birth"
                value={formData.dateOfBirth}
                onDateChange={(date) =>
                  setFormData({ ...formData, dateOfBirth: date })
                }
                placeholder="Date of Birth - Optional"
              />

              <ThemedInput
                label="Create Password"
                value={formData.password}
                onChangeText={(text) =>
                  setFormData({ ...formData, password: text })
                }
                secureTextEntry
                placeholder="Choose a strong password"
              />

              <ThemedInput
                label="Confirm Password"
                value={formData.confirmPassword}
                onChangeText={(text) =>
                  setFormData({ ...formData, confirmPassword: text })
                }
                secureTextEntry
                placeholder="Re-enter your password"
              />

              <ThemedText
                style={[
                  styles.passwordRulesText,
                  error &&
                    error.includes("Password must") && {
                      color: "red",
                    },
                ]}
              >
                Minimum 8 characters, including lowercase, uppercase, number and
                symbol (!@#$%^&*(),.?":{}|&lt;&gt;)
              </ThemedText>

              {/* Show regular error message for password mismatch and other errors */}
              {error && !error.includes("Password must") && (
                <ThemedText style={styles.errorText}>{error}</ThemedText>
              )}
              <ThemedButton
                title="Send verification code"
                onPress={handleSignUp}
                loading={loading}
                style={styles.button}
              />
            </>
          )}

          <View style={styles.signInContainer}>
            <ThemedText style={styles.linkText}>Already a user? </ThemedText>
            <TouchableOpacity
              onPress={() => router.push("/signin")}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <ThemedText style={[styles.signInLink, { color: mainColor }]}>
                Sign in
              </ThemedText>
            </TouchableOpacity>
          </View>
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
  scrollContent: {
    flexGrow: 1,
  },
  title: {
    marginBottom: 32,
    textAlign: "center",
  },
  button: {
    marginTop: 24,
    marginBottom: 32,
  },
  errorText: {
    color: "red",
    marginBottom: 16,
    textAlign: "center",
  },
  signInContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    paddingVertical: 10,
  },
  linkText: {
    fontSize: 16,
  },
  signInLink: {
    fontWeight: "600",
    fontSize: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
  },
  closeButton: {
    padding: 5,
    position: "absolute",
    right: 0,
    top: 0,
  },
  // OTP Verification Styles
  otpDescription: {
    textAlign: "center",
    marginBottom: 20,
    fontSize: 16,
    opacity: 0.8,
  },
  backButton: {
    marginTop: 16,
    alignItems: "center",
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
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    height: 50,
  },
  countryPicker: {
    flex: 0,
    minWidth: 100,
  },
  phoneInput: {
    flex: 1,
    marginBottom: 0,
    height: "50",
  },
  passwordRulesText: {
    fontSize: 12,
    color: "#666",
    marginTop: 8,
    marginBottom: 16,
    lineHeight: 16,
  },
});
