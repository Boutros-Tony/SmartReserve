import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import { sendBroadcastNotification } from "@/utils/notificationService";

export default function Notifications() {
  const router = useRouter();
  const mainColor = useThemeColor({}, "mainColor");

  const [formData, setFormData] = useState({
    title: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    } else if (formData.title.length > 50) {
      newErrors.title = "Title must be 50 characters or less";
    }

    if (!formData.message.trim()) {
      newErrors.message = "Message is required";
    } else if (formData.message.length > 200) {
      newErrors.message = "Message must be 200 characters or less";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSendNotification = async () => {
    if (!validateForm()) {
      return;
    }

    // Show confirmation dialog
    Alert.alert(
      "Send Notification",
      "Are you sure you want to send this notification to all users?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Send",
          style: "default",
          onPress: async () => {
            setLoading(true);
            try {
              const result = await sendBroadcastNotification(
                formData.title.trim(),
                formData.message.trim(),
                {
                  source: "admin_broadcast",
                  timestamp: new Date().toISOString(),
                }
              );

              if (result.success) {
                Alert.alert(
                  "Success",
                  `Notification sent to ${result.sentCount} out of ${result.totalUsers} users`,
                  [
                    {
                      text: "OK",
                      onPress: () => {
                        // Clear form
                        setFormData({ title: "", message: "" });
                        setErrors({});
                      },
                    },
                  ]
                );
              } else {
                Alert.alert(
                  "Error",
                  result.error || "Failed to send notification"
                );
              }
            } catch (error) {
              console.error("Error sending notification:", error);
              Alert.alert("Error", "An unexpected error occurred");
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const quickTemplates = [
    {
      title: "Special Offer",
      message: "🎉 Special offer today! 50% off all services. Book now!",
    },
    {
      title: "New Service",
      message: "✨ We have exciting new services available. Check them out!",
    },
    {
      title: "Reminder",
      message: "📅 Don't forget to book your next appointment with us!",
    },
    {
      title: "Holiday Hours",
      message:
        "🏖️ Holiday hours: We'll be closed tomorrow. Regular hours resume Monday.",
    },
  ];

  const applyTemplate = (template) => {
    setFormData({
      title: template.title,
      message: template.message,
    });
    setErrors({});
  };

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
          <ThemedText style={styles.title}>Send Notifications</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content}>
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>
              Broadcast Message to All Users
            </ThemedText>
            <ThemedText style={styles.sectionSubtitle}>
              Send a notification to all registered users. This will appear as a
              push notification and in their notification history.
            </ThemedText>
          </View>

          <View style={styles.formSection}>
            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Title</ThemedText>
              <TextInput
                style={[styles.textInput, errors.title && styles.inputError]}
                value={formData.title}
                onChangeText={(text) => {
                  setFormData({ ...formData, title: text });
                  if (errors.title) {
                    setErrors({ ...errors, title: "" });
                  }
                }}
                placeholder="Enter notification title"
                placeholderTextColor="#9CA3AF"
                maxLength={50}
              />
              <View style={styles.inputFooter}>
                {errors.title && (
                  <ThemedText style={styles.errorText}>
                    {errors.title}
                  </ThemedText>
                )}
                <ThemedText style={styles.characterCount}>
                  {formData.title.length}/50
                </ThemedText>
              </View>
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Message</ThemedText>
              <TextInput
                style={[
                  styles.textInput,
                  styles.messageInput,
                  errors.message && styles.inputError,
                ]}
                value={formData.message}
                onChangeText={(text) => {
                  setFormData({ ...formData, message: text });
                  if (errors.message) {
                    setErrors({ ...errors, message: "" });
                  }
                }}
                placeholder="Enter your message"
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={4}
                maxLength={200}
              />
              <View style={styles.inputFooter}>
                {errors.message && (
                  <ThemedText style={styles.errorText}>
                    {errors.message}
                  </ThemedText>
                )}
                <ThemedText style={styles.characterCount}>
                  {formData.message.length}/200
                </ThemedText>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Quick Templates</ThemedText>
            <ThemedText style={styles.sectionSubtitle}>
              Tap any template to use it as a starting point
            </ThemedText>

            <View style={styles.templatesContainer}>
              {quickTemplates.map((template, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.templateCard}
                  onPress={() => applyTemplate(template)}
                >
                  <ThemedText style={styles.templateTitle}>
                    {template.title}
                  </ThemedText>
                  <ThemedText style={styles.templateMessage}>
                    {template.message}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <ThemedButton
            title={loading ? "Sending..." : "Send to All Users"}
            onPress={handleSendNotification}
            disabled={
              loading || !formData.title.trim() || !formData.message.trim()
            }
            loading={loading}
          />
        </View>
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
  content: {
    flex: 1,
    padding: 20,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 8,
    color: "#1F2937",
  },
  sectionSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    lineHeight: 20,
  },
  formSection: {
    marginBottom: 24,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
    color: "#1F2937",
  },
  textInput: {
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: "#1F2937",
    backgroundColor: "#FFFFFF",
  },
  messageInput: {
    height: 120,
    textAlignVertical: "top",
  },
  inputError: {
    borderColor: "#DC2626",
  },
  inputFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  errorText: {
    color: "#DC2626",
    fontSize: 14,
  },
  characterCount: {
    fontSize: 14,
    color: "#6B7280",
  },
  templatesContainer: {
    marginTop: 16,
    gap: 12,
  },
  templateCard: {
    backgroundColor: "#F9FAFB",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  templateTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 8,
  },
  templateMessage: {
    fontSize: 14,
    color: "#6B7280",
    lineHeight: 20,
  },
});
