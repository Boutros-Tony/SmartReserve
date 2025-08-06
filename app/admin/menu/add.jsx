import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { ThemedInput } from "@/components/ThemedInput";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { addDrink } from "@/utils/drinkService";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function AddDrink() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    available: true,
  });
  const [loading, setLoading] = useState(false);

  const mainColor = useThemeColor({}, "mainColor");

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      Alert.alert("Error", "Please enter a drink name");
      return;
    }

    if (!formData.description.trim()) {
      Alert.alert("Error", "Please enter a description");
      return;
    }

    try {
      setLoading(true);
      const result = await addDrink(formData);

      if (result.success) {
        Alert.alert("Success", "Drink added successfully", [
          {
            text: "OK",
            onPress: () => router.back(),
          },
        ]);
      } else {
        Alert.alert("Error", result.error || "Failed to add drink");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to add drink");
    } finally {
      setLoading(false);
    }
  };

  const renderAvailabilityToggle = () => (
    <View style={styles.availabilityContainer}>
      <ThemedText style={styles.label}>Availability</ThemedText>
      <View style={styles.toggleContainer}>
        <TouchableOpacity
          style={[
            styles.toggleOption,
            formData.available && { backgroundColor: mainColor },
          ]}
          onPress={() => handleInputChange("available", true)}
        >
          <ThemedText
            style={[
              styles.toggleText,
              formData.available && styles.selectedToggleText,
            ]}
          >
            Available
          </ThemedText>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.toggleOption,
            !formData.available && { backgroundColor: mainColor },
          ]}
          onPress={() => handleInputChange("available", false)}
        >
          <ThemedText
            style={[
              styles.toggleText,
              !formData.available && styles.selectedToggleText,
            ]}
          >
            Unavailable
          </ThemedText>
        </TouchableOpacity>
      </View>
    </View>
  );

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
          <ThemedText style={styles.title}>Add New Drink</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.form}>
            {/* Name Input */}
            <ThemedInput
              label="Drink Name *"
              value={formData.name}
              onChangeText={(text) => handleInputChange("name", text)}
              placeholder="Enter drink name"
            />

            {/* Description Input */}
            <ThemedInput
              label="Description *"
              value={formData.description}
              onChangeText={(text) => handleInputChange("description", text)}
              placeholder="Enter drink description"
              style={styles.textArea}
            />

            {/* Availability Toggle */}
            {renderAvailabilityToggle()}
          </View>
        </ScrollView>

        <View style={styles.bottomActions}>
          <ThemedButton
            title="Cancel"
            onPress={() => router.back()}
            variant="secondary"
            style={styles.cancelButton}
          />
          <ThemedButton
            title={loading ? "Adding..." : "Add Drink"}
            onPress={handleSubmit}
            disabled={loading}
            style={[styles.submitButton, { backgroundColor: mainColor }]}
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
  form: {
    gap: 24,
  },
  textArea: {
    height: 100,
  },
  availabilityContainer: {
    gap: 12,
  },
  label: {
    fontSize: 16,
    fontWeight: "500",
    color: "#374151",
  },
  toggleContainer: {
    flexDirection: "row",
    backgroundColor: "#F3F4F6",
    borderRadius: 12,
    padding: 4,
  },
  toggleOption: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: "center",
  },
  toggleText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6B7280",
  },
  selectedToggleText: {
    color: "#FFFFFF",
  },
  bottomActions: {
    flexDirection: "row",
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    gap: 12,
  },
  cancelButton: {
    flex: 1,
  },
  submitButton: {
    flex: 1,
  },
});
