import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedInput } from "@/components/ThemedInput";
import { ThemedButton } from "@/components/ThemedButton";
import { ThemedDatePicker } from "@/components/ThemedDatePicker";
import { CountryCodePicker } from "@/components/CountryCodePicker";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useThemeColor } from "@/hooks/useThemeColor";
import {
  updateUserProfile,
  changeUserPassword,
  signUpWithPhone,
  confirmPhoneSignUp,
  sendPasswordReset,
  resendEmailVerification,
  deleteUserAccount,
} from "@/utils/auth";

const DEFAULT_COUNTRY = {
  name: "Lebanon",
  code: "LB",
  dialCode: "+961",
  flag: "🇱🇧",
};

export default function Profile() {
  const router = useRouter();
  const { user, refreshUserData } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [phoneModalVisible, setPhoneModalVisible] = useState(false);
  const [deleteAccountModalVisible, setDeleteAccountModalVisible] =
    useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [confirmation, setConfirmation] = useState(null);

  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");

  // Profile form data
  const [profileData, setProfileData] = useState({
    fullName: "",
    email: "",
    dateOfBirth: "",
  });

  // Password change data
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // Phone change data
  const [phoneData, setPhoneData] = useState({
    currentPassword: "",
    newPhone: "",
  });
  const [selectedCountry, setSelectedCountry] = useState(DEFAULT_COUNTRY);

  // Delete account data
  const [deleteAccountData, setDeleteAccountData] = useState({
    currentPassword: "",
    confirmText: "",
  });

  useEffect(() => {
    if (user) {
      const displayName =
        user.fullName ||
        `${user.firstName || ""} ${user.lastName || ""}`.trim();

      // Check if user data seems incomplete (missing fullName but has uid)
      // This might happen after signup due to timing issues
      if (user.uid && !user.fullName && !user.firstName && !user.lastName) {
        console.log("User data appears incomplete, refreshing...");
        refreshUserData().catch((error) => {
          console.log("Failed to refresh user data:", error);
        });
      }

      setProfileData({
        fullName: displayName,
        email: user.email || "",
        dateOfBirth: user.dateOfBirth || "",
      });
    }
  }, [user, refreshUserData]);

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
      setPhoneData({ ...phoneData, newPhone: cleaned });
    }
  };

  const getFullPhoneNumber = () => {
    if (!phoneData.newPhone) return "";
    return `${selectedCountry.dialCode}${phoneData.newPhone}`;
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

  const handleSaveProfile = async () => {
    if (!profileData.fullName) {
      Alert.alert("Error", "Full name is required");
      return;
    }

    setLoading(true);
    try {
      const result = await updateUserProfile(user.uid, profileData);
      if (result.success) {
        Alert.alert("Success", "Profile updated successfully");
        setIsEditing(false);
        // Refresh user data to show updated information
        await refreshUserData();
      } else {
        Alert.alert("Error", result.error);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (!passwordData.currentPassword || !passwordData.newPassword) {
      Alert.alert("Error", "Please fill in all password fields");
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      Alert.alert("Error", "New passwords do not match");
      return;
    }

    if (passwordData.newPassword.length < 6) {
      Alert.alert("Error", "New password must be at least 6 characters");
      return;
    }

    setLoading(true);
    try {
      const result = await changeUserPassword(
        passwordData.currentPassword,
        passwordData.newPassword
      );
      if (result.success) {
        Alert.alert("Success", "Password changed successfully");
        setPasswordModalVisible(false);
        setPasswordData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
      } else {
        Alert.alert("Error", result.error);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to change password");
    } finally {
      setLoading(false);
    }
  };

  const handleChangePhone = async () => {
    if (!phoneData.currentPassword || !phoneData.newPhone) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      // Create fake user data for phone verification
      const phoneUserData = {
        fullName: user.fullName,
        phone: getFullPhoneNumber(),
        email: user.email,
        password: phoneData.currentPassword,
        confirmPassword: phoneData.currentPassword,
      };

      const result = await signUpWithPhone(phoneUserData);
      if (result.success) {
        setConfirmation(result.confirmation);
        setOtpStep(true);
      } else {
        Alert.alert("Error", result.error);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to send verification code");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyPhoneOTP = async () => {
    if (!otpCode) {
      Alert.alert("Error", "Please enter the verification code");
      return;
    }

    setLoading(true);
    try {
      // Update user's phone number in database after OTP verification
      const result = await updateUserProfile(user.uid, {
        phone: getFullPhoneNumber(),
        phoneVerified: true,
      });

      if (result.success) {
        Alert.alert("Success", "Phone number updated successfully");
        setPhoneModalVisible(false);
        setOtpStep(false);
        setOtpCode("");
        setPhoneData({
          currentPassword: "",
          newPhone: "",
        });
        // Refresh user data to show updated phone number
        await refreshUserData();
      } else {
        Alert.alert("Error", "Failed to update phone number");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to verify phone number");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deleteAccountData.currentPassword) {
      Alert.alert("Error", "Please enter your current password");
      return;
    }

    if (deleteAccountData.confirmText.toLowerCase() !== "delete") {
      Alert.alert("Error", "Please type 'DELETE' to confirm account deletion");
      return;
    }

    Alert.alert(
      "Delete Account",
      "Are you absolutely sure you want to delete your account? This action cannot be undone and will permanently remove all your data including bookings.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setLoading(true);
            try {
              const result = await deleteUserAccount(
                deleteAccountData.currentPassword
              );
              if (result.success) {
                Alert.alert(
                  "Account Deleted",
                  "Your account has been permanently deleted.",
                  [
                    {
                      text: "OK",
                      onPress: () => router.replace("/signup"),
                    },
                  ]
                );
              } else {
                Alert.alert("Error", result.error);
              }
            } catch (error) {
              Alert.alert("Error", "Failed to delete account");
            } finally {
              setLoading(false);
              setDeleteAccountModalVisible(false);
              setDeleteAccountData({
                currentPassword: "",
                confirmText: "",
              });
            }
          },
        },
      ]
    );
  };

  const handleForgotPassword = () => {
    // Close the password modal first, then navigate to forgot password screen
    setPasswordModalVisible(false);
    setPasswordData({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });

    // Use setTimeout to ensure modal is closed before navigation
    setTimeout(() => {
      router.push("/forgot-password");
    }, 100);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Not set";
    return dateString;
  };

  const renderInfoRow = (label, value, icon) => (
    <View style={styles.infoRow}>
      <View style={[styles.infoIcon, { backgroundColor: lightColor }]}>
        <Ionicons name={icon} size={20} color={mainColor} />
      </View>
      <View style={styles.infoContent}>
        <ThemedText style={styles.infoLabel}>{label}</ThemedText>
        <ThemedText style={styles.infoValue}>{value || "Not set"}</ThemedText>
      </View>
    </View>
  );

  const renderPasswordModal = () => (
    <Modal
      visible={passwordModalVisible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setPasswordModalVisible(false)}>
            <ThemedText style={styles.cancelButton}>Cancel</ThemedText>
          </TouchableOpacity>
          <ThemedText style={styles.modalTitle}>Change Password</ThemedText>
          <View style={{ width: 60 }} />
        </View>

        <ScrollView style={styles.modalContent}>
          <ThemedInput
            label="Current Password"
            value={passwordData.currentPassword}
            onChangeText={(text) =>
              setPasswordData({ ...passwordData, currentPassword: text })
            }
            secureTextEntry
          />

          <ThemedInput
            label="New Password"
            value={passwordData.newPassword}
            onChangeText={(text) =>
              setPasswordData({ ...passwordData, newPassword: text })
            }
            secureTextEntry
          />

          <ThemedInput
            label="Confirm New Password"
            value={passwordData.confirmPassword}
            onChangeText={(text) =>
              setPasswordData({ ...passwordData, confirmPassword: text })
            }
            secureTextEntry
          />

          <ThemedButton
            title="Change Password"
            onPress={handleChangePassword}
            loading={loading}
            style={styles.modalButton}
          />

          <TouchableOpacity
            onPress={handleForgotPassword}
            style={styles.forgotPasswordLink}
          >
            <ThemedText style={[styles.linkText, { color: mainColor }]}>
              Forgot your current password?
            </ThemedText>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  const renderPhoneModal = () => (
    <Modal
      visible={phoneModalVisible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity
            onPress={() => {
              setPhoneModalVisible(false);
              setOtpStep(false);
              setOtpCode("");
            }}
          >
            <ThemedText style={styles.cancelButton}>Cancel</ThemedText>
          </TouchableOpacity>
          <ThemedText style={styles.modalTitle}>
            {otpStep ? "Verify New Phone" : "Change Phone Number"}
          </ThemedText>
          <View style={{ width: 60 }} />
        </View>

        <ScrollView style={styles.modalContent}>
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
              <ThemedButton
                title="Verify & Update Phone"
                onPress={handleVerifyPhoneOTP}
                loading={loading}
                style={styles.modalButton}
              />
              <TouchableOpacity
                onPress={() => {
                  setOtpStep(false);
                  setOtpCode("");
                }}
                style={styles.backButton}
              >
                <ThemedText style={styles.backButtonText}>
                  ← Back to edit phone number
                </ThemedText>
              </TouchableOpacity>
            </>
          ) : (
            // Phone Change Form
            <>
              <ThemedInput
                label="Current Password"
                value={phoneData.currentPassword}
                onChangeText={(text) =>
                  setPhoneData({ ...phoneData, currentPassword: text })
                }
                secureTextEntry
              />

              {/* Country Code Picker and Phone Input */}
              <View style={styles.phoneContainer}>
                <View style={styles.phoneInputContainer}>
                  <ThemedText style={styles.inputLabel}>
                    New Phone Number
                  </ThemedText>
                  <View style={styles.phoneRow}>
                    <CountryCodePicker
                      selectedCountry={selectedCountry}
                      onCountryChange={setSelectedCountry}
                      style={styles.countryPicker}
                    />
                    <ThemedInput
                      value={phoneData.newPhone}
                      onChangeText={handlePhoneChange}
                      keyboardType="numeric"
                      placeholder={getPhonePlaceholder()}
                      style={styles.phoneInput}
                    />
                  </View>
                </View>
              </View>

              <ThemedButton
                title="Send Verification Code"
                onPress={handleChangePhone}
                loading={loading}
                style={styles.modalButton}
              />
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  const renderDeleteAccountModal = () => (
    <Modal
      visible={deleteAccountModalVisible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setDeleteAccountModalVisible(false)}>
            <ThemedText style={styles.cancelButton}>Cancel</ThemedText>
          </TouchableOpacity>
          <ThemedText style={styles.modalTitle}>Delete Account</ThemedText>
          <View style={{ width: 60 }} />
        </View>

        <ScrollView style={styles.modalContent}>
          <View style={styles.warningSection}>
            <Ionicons name="warning-outline" size={48} color="#DC2626" />
            <ThemedText style={[styles.warningTitle, { color: "#DC2626" }]}>
              Warning: This action cannot be undone
            </ThemedText>
            <ThemedText style={styles.warningText}>
              Deleting your account will permanently remove all your data
              including:
              {"\n"}• Profile information
              {"\n"}• Booking history
              {"\n"}• All associated data
            </ThemedText>
          </View>

          <ThemedInput
            label="Current Password"
            value={deleteAccountData.currentPassword}
            onChangeText={(text) =>
              setDeleteAccountData({
                ...deleteAccountData,
                currentPassword: text,
              })
            }
            secureTextEntry
          />

          <ThemedInput
            label='Type "DELETE" to confirm'
            value={deleteAccountData.confirmText}
            onChangeText={(text) =>
              setDeleteAccountData({ ...deleteAccountData, confirmText: text })
            }
            placeholder="DELETE"
          />

          <ThemedButton
            title="Delete Account"
            onPress={handleDeleteAccount}
            loading={loading}
            style={[styles.modalButton, styles.deleteButton]}
            textStyle={{ color: "#FFFFFF" }}
          />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  if (!user) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.errorContainer}>
          <ThemedText>Please sign in to view your profile</ThemedText>
        </ThemedView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        Platform.OS === "android" && { paddingTop: StatusBar.currentHeight },
      ]}
    >
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={mainColor} />
          </TouchableOpacity>
          <ThemedText style={styles.title}>Profile</ThemedText>
          <TouchableOpacity
            onPress={() =>
              isEditing ? handleSaveProfile() : setIsEditing(true)
            }
          >
            <ThemedText style={[styles.editButton, { color: mainColor }]}>
              {isEditing ? "Save" : "Edit"}
            </ThemedText>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Profile Header */}
          <View style={styles.profileHeader}>
            <View style={[styles.avatar, { backgroundColor: mainColor }]}>
              <ThemedText style={styles.avatarText}>
                {user.fullName
                  ? user.fullName
                      .split(" ")
                      .map((name) => name[0])
                      .join("")
                      .substring(0, 2)
                      .toUpperCase()
                  : `${user.firstName?.[0] || ""}${
                      user.lastName?.[0] || ""
                    }`.toUpperCase()}
              </ThemedText>
            </View>
            <ThemedText style={styles.userName}>
              {user.fullName ||
                `${user.firstName || ""} ${user.lastName || ""}`.trim()}
            </ThemedText>
            <ThemedText style={styles.userPhone}>{user.phone}</ThemedText>
            <ThemedText style={styles.memberSince}>
              Member since {new Date(user.createdAt).getFullYear()}
            </ThemedText>
          </View>

          {/* Personal Information */}
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>
              Personal Information
            </ThemedText>

            {isEditing ? (
              <View style={styles.editForm}>
                <ThemedInput
                  label="Full Name"
                  value={profileData.fullName}
                  onChangeText={(text) =>
                    setProfileData({ ...profileData, fullName: text })
                  }
                />

                <ThemedInput
                  label="Email Address"
                  value={profileData.email}
                  onChangeText={(text) =>
                    setProfileData({ ...profileData, email: text })
                  }
                  keyboardType="email-address"
                  autoCapitalize="none"
                />

                <ThemedDatePicker
                  label="Date of Birth"
                  value={profileData.dateOfBirth}
                  onDateChange={(date) =>
                    setProfileData({ ...profileData, dateOfBirth: date })
                  }
                  placeholder="Date of Birth - Optional"
                />
              </View>
            ) : (
              <View style={styles.infoSection}>
                {renderInfoRow(
                  "Full Name",
                  user.fullName ||
                    `${user.firstName || ""} ${user.lastName || ""}`.trim(),
                  "person-outline"
                )}
                {renderInfoRow(
                  "Email Address",
                  user.email || "Not set",
                  "mail-outline"
                )}
                {renderInfoRow(
                  "Date of Birth",
                  formatDate(user.dateOfBirth),
                  "calendar-outline"
                )}
              </View>
            )}
          </View>

          {/* Account Settings */}
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>
              Account Settings
            </ThemedText>

            <TouchableOpacity
              style={styles.settingItem}
              onPress={() => setPhoneModalVisible(true)}
            >
              <View style={styles.settingLeft}>
                <Ionicons name="call-outline" size={24} color={mainColor} />
                <View style={styles.settingText}>
                  <ThemedText style={styles.settingTitle}>
                    Change Phone Number
                  </ThemedText>
                  <ThemedText style={styles.settingSubtitle}>
                    Update your phone number
                  </ThemedText>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={24} color="#6B7280" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.settingItem}
              onPress={() => setPasswordModalVisible(true)}
            >
              <View style={styles.settingLeft}>
                <Ionicons
                  name="lock-closed-outline"
                  size={24}
                  color={mainColor}
                />
                <View style={styles.settingText}>
                  <ThemedText style={styles.settingTitle}>
                    Change Password
                  </ThemedText>
                  <ThemedText style={styles.settingSubtitle}>
                    Update your password
                  </ThemedText>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={24} color="#6B7280" />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.settingItem, styles.dangerItem]}
              onPress={() => setDeleteAccountModalVisible(true)}
            >
              <View style={styles.settingLeft}>
                <Ionicons name="trash-outline" size={24} color="#DC2626" />
                <View style={styles.settingText}>
                  <ThemedText style={[styles.settingTitle, styles.dangerText]}>
                    Delete Account
                  </ThemedText>
                  <ThemedText style={styles.settingSubtitle}>
                    Permanently delete your account
                  </ThemedText>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Account Info */}
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Account Info</ThemedText>
            <View style={styles.infoSection}>
              {renderInfoRow("User ID", user.uid, "finger-print-outline")}
              {renderInfoRow(
                "Account Created",
                new Date(user.createdAt).toLocaleDateString(),
                "calendar-outline"
              )}

              {/* Phone Verification Section */}
              {user.phoneVerified ? (
                renderInfoRow(
                  "Phone Verified",
                  "Yes",
                  "checkmark-circle-outline"
                )
              ) : (
                <View style={styles.verificationSection}>
                  <View style={styles.infoRow}>
                    <View
                      style={[styles.infoIcon, { backgroundColor: lightColor }]}
                    >
                      <Ionicons
                        name="close-circle-outline"
                        size={20}
                        color={mainColor}
                      />
                    </View>
                    <View style={styles.infoContent}>
                      <ThemedText style={styles.infoLabel}>
                        Phone Verification
                      </ThemedText>
                      <ThemedText style={styles.infoValue}>
                        Not verified
                      </ThemedText>
                    </View>
                  </View>
                  <ThemedButton
                    title="Verify Phone Number"
                    onPress={() => setPhoneModalVisible(true)}
                    loading={loading}
                    style={styles.verificationButton}
                  />
                </View>
              )}
            </View>
          </View>
        </ScrollView>

        {renderPasswordModal()}
        {renderPhoneModal()}
        {renderDeleteAccountModal()}
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  container: {
    flex: 1,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
  },
  editButton: {
    fontSize: 16,
    fontWeight: "600",
  },
  content: {
    flex: 1,
  },
  profileHeader: {
    alignItems: "center",
    padding: 30,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 28,
    lineHeight: 28,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  userName: {
    fontSize: 24,
    fontWeight: "600",
    marginBottom: 4,
  },
  userPhone: {
    fontSize: 16,
    color: "#6B7280",
    marginBottom: 8,
  },
  memberSince: {
    fontSize: 14,
    color: "#9CA3AF",
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
  },
  editForm: {
    gap: 16,
  },
  infoSection: {
    gap: 16,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: "500",
  },
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  settingLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  settingText: {
    marginLeft: 12,
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 14,
    color: "#6B7280",
  },
  modalContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  cancelButton: {
    fontSize: 16,
    color: "#6B7280",
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  modalButton: {
    marginTop: 24,
  },
  forgotPasswordLink: {
    alignItems: "center",
    marginTop: 16,
  },
  linkText: {
    fontSize: 16,
  },
  verificationSection: {
    gap: 12,
  },
  verificationButton: {
    marginTop: 8,
  },
  dangerItem: {
    borderBottomColor: "#DC2626",
  },
  dangerText: {
    color: "#DC2626",
  },
  warningSection: {
    alignItems: "center",
    padding: 20,
    marginBottom: 20,
    backgroundColor: "#FEF2F2",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 12,
    marginBottom: 8,
    textAlign: "center",
  },
  warningText: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 20,
  },
  deleteButton: {
    backgroundColor: "#DC2626",
    marginTop: 10,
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
