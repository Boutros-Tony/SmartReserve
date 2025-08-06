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
import { ThemedButton } from "@/components/ThemedButton";
import { CountryCodePicker } from "@/components/CountryCodePicker";
import { useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useRouter } from "expo-router";
import { signInWithPhonePassword } from "@/utils/auth";
import { setOnboardingCompleted } from "@/utils/storage";
import { useAuth } from "@/contexts/AuthContext";

const DEFAULT_COUNTRY = {
  name: "Lebanon",
  code: "LB",
  dialCode: "+961",
  flag: "🇱🇧",
};

export default function SignIn() {
  const [formData, setFormData] = useState({
    phone: "",
    password: "",
  });
  const [selectedCountry, setSelectedCountry] = useState(DEFAULT_COUNTRY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const router = useRouter();
  const { refreshUserData } = useAuth();

  const backgroundColor = useThemeColor({}, "background");
  const mainColor = useThemeColor({}, "mainColor");
  const textColor = useThemeColor({}, "text");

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

  const handleSignIn = async () => {
    try {
      setLoading(true);
      setError(null);

      // Phone authentication - only method available
      if (!formData.phone || !formData.password) {
        setError("Please enter your phone number and password");
        return;
      }

      const result = await signInWithPhonePassword(
        getFullPhoneNumber(),
        formData.password
      );

      if (result.success) {
        await completeSignIn(result.user);
      } else {
        setError(result.error);
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const completeSignIn = async (user) => {
    try {
      // Mark onboarding as completed for existing users
      await setOnboardingCompleted();

      // Refresh user data to ensure AuthContext has the latest data
      try {
        await refreshUserData();
      } catch (error) {
        console.log("Note: User data will be available after refresh");
      }

      // Navigate to home screen after successful sign-in
      router.replace("/(tabs)/home");
    } catch (error) {
      console.error("Error completing signin:", error);
      setError(
        "Sign in completed but navigation failed. Please restart the app."
      );
    }
  };

  const handleForgotPassword = () => {
    // Navigate to forgot password screen
    router.push("/forgot-password");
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
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <ThemedText type="titleRegular" style={styles.title}>
            Welcome back
          </ThemedText>

          {/* Country Code Picker and Phone Input */}
          <View style={styles.phoneContainer}>
            <View style={styles.phoneInputContainer}>
              <ThemedText style={styles.inputLabel}>Phone Number</ThemedText>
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
                  placeholder="Enter your phone number"
                  style={styles.phoneInput}
                />
              </View>
            </View>
          </View>

          <ThemedInput
            label="Your Password"
            value={formData.password}
            onChangeText={(text) =>
              setFormData({ ...formData, password: text })
            }
            secureTextEntry
            placeholder="Enter your password"
          />

          {error && <ThemedText style={styles.errorText}>{error}</ThemedText>}

          <ThemedButton
            title="Sign in"
            onPress={handleSignIn}
            loading={loading}
            style={styles.button}
          />

          <TouchableOpacity
            onPress={handleForgotPassword}
            style={styles.forgotPassword}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <ThemedText
              style={[styles.forgotPasswordText, { color: mainColor }]}
            >
              Forgot your password?
            </ThemedText>
          </TouchableOpacity>

          <View style={styles.signUpContainer}>
            <ThemedText style={styles.linkText}>
              Don't have an account?{" "}
            </ThemedText>
            <TouchableOpacity
              onPress={() => router.push("/signup")}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <ThemedText style={[styles.signUpLink, { color: mainColor }]}>
                Sign up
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
    marginBottom: 16,
  },
  errorText: {
    color: "red",
    marginBottom: 16,
    textAlign: "center",
  },
  signUpContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    paddingVertical: 10,
  },
  linkText: {
    fontSize: 16,
  },
  signUpLink: {
    fontWeight: "600",
    fontSize: 16,
  },
  forgotPassword: {
    alignItems: "center",
    paddingVertical: 10,
    marginBottom: 16,
  },
  forgotPasswordText: {
    fontSize: 16,
    fontWeight: "500",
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
});
