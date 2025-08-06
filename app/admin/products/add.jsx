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
  Image,
  ActivityIndicator,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import * as ImagePicker from "expo-image-picker";
import { addProduct } from "@/utils/productService";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function AddProduct() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    price: "",
    available: true,
  });

  const mainColor = useThemeColor({}, "mainColor");

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const pickImage = async () => {
    try {
      setImageUploading(true);
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled) {
        setSelectedImage(result.assets[0]);
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Failed to pick image");
    } finally {
      setImageUploading(false);
    }
  };

  const handleSubmit = async () => {
    // Validation
    if (!formData.title.trim()) {
      Alert.alert("Error", "Please enter a product title");
      return;
    }

    if (!formData.description.trim()) {
      Alert.alert("Error", "Please enter a product description");
      return;
    }

    if (!formData.price || isNaN(parseFloat(formData.price))) {
      Alert.alert("Error", "Please enter a valid price");
      return;
    }

    setLoading(true);

    try {
      console.log("🚀 Starting product creation...");
      const result = await addProduct(formData, selectedImage?.uri);

      if (result.success) {
        console.log("✅ Product created successfully");
        Alert.alert("Success", "Product added successfully!", [
          {
            text: "OK",
            onPress: () => router.back(),
          },
        ]);
      } else {
        console.error("❌ Failed to create product:", result.error);
        Alert.alert("Error", result.error || "Failed to add product");
      }
    } catch (error) {
      console.error("❌ Error adding product:", error);
      Alert.alert("Error", "Failed to add product");
    } finally {
      setLoading(false);
    }
  };

  const renderImagePicker = () => (
    <View style={styles.inputGroup}>
      <ThemedText style={styles.label}>Product Image</ThemedText>
      <TouchableOpacity
        style={[
          styles.imagePicker,
          imageUploading && styles.imagePickerDisabled,
        ]}
        onPress={pickImage}
        disabled={imageUploading}
      >
        {imageUploading ? (
          <View style={styles.imagePickerPlaceholder}>
            <ActivityIndicator size="large" color={mainColor} />
            <ThemedText style={styles.imagePickerText}>
              Processing image...
            </ThemedText>
          </View>
        ) : selectedImage ? (
          <Image
            source={{ uri: selectedImage.uri }}
            style={styles.selectedImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.imagePickerPlaceholder}>
            <Ionicons name="camera-outline" size={32} color="#9CA3AF" />
            <ThemedText style={styles.imagePickerText}>
              Tap to select image
            </ThemedText>
          </View>
        )}
      </TouchableOpacity>
      {selectedImage && !imageUploading && (
        <TouchableOpacity
          style={styles.removeImageButton}
          onPress={() => setSelectedImage(null)}
        >
          <ThemedText style={styles.removeImageText}>Remove Image</ThemedText>
        </TouchableOpacity>
      )}
    </View>
  );

  const renderAvailabilityToggle = () => (
    <View style={styles.inputGroup}>
      <ThemedText style={styles.label}>Availability</ThemedText>
      <TouchableOpacity
        style={styles.toggleContainer}
        onPress={() => handleInputChange("available", !formData.available)}
      >
        <View
          style={[
            styles.toggle,
            formData.available ? styles.toggleActive : styles.toggleInactive,
          ]}
        >
          <View
            style={[
              styles.toggleCircle,
              formData.available
                ? styles.toggleCircleActive
                : styles.toggleCircleInactive,
            ]}
          />
        </View>
        <ThemedText style={styles.toggleLabel}>
          {formData.available ? "Available" : "Unavailable"}
        </ThemedText>
      </TouchableOpacity>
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
          <ThemedText style={styles.title}>Add New Product</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.form}>
            {/* Image Picker */}
            {renderImagePicker()}

            {/* Title Input */}
            <View style={styles.inputGroup}>
              <ThemedText style={styles.label}>Product Title *</ThemedText>
              <TextInput
                style={styles.textInput}
                value={formData.title}
                onChangeText={(text) => handleInputChange("title", text)}
                placeholder="Enter product title"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            {/* Description Input */}
            <View style={styles.inputGroup}>
              <ThemedText style={styles.label}>Description *</ThemedText>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                value={formData.description}
                onChangeText={(text) => handleInputChange("description", text)}
                placeholder="Enter product description"
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>

            {/* Price Input */}
            <View style={styles.inputGroup}>
              <ThemedText style={styles.label}>Price *</ThemedText>
              <TextInput
                style={styles.textInput}
                value={formData.price}
                onChangeText={(text) => handleInputChange("price", text)}
                placeholder="0.00"
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
              />
            </View>

            {/* Availability Toggle */}
            {renderAvailabilityToggle()}
          </View>
        </ScrollView>

        <View style={styles.bottomActions}>
          <ThemedButton
            title={loading ? "Adding Product..." : "Add Product"}
            onPress={handleSubmit}
            disabled={loading}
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
  },
  form: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
    color: "#1F2937",
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: "#FFFFFF",
    color: "#1F2937",
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
  },
  imagePicker: {
    height: 200,
    borderWidth: 2,
    borderColor: "#D1D5DB",
    borderStyle: "dashed",
    borderRadius: 12,
    overflow: "hidden",
  },
  selectedImage: {
    width: "100%",
    height: "100%",
  },
  imagePickerPlaceholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
  },
  imagePickerText: {
    marginTop: 8,
    fontSize: 14,
    color: "#9CA3AF",
  },
  removeImageButton: {
    marginTop: 8,
    alignSelf: "center",
  },
  removeImageText: {
    color: "#EF4444",
    fontSize: 14,
    fontWeight: "500",
  },
  toggleContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  toggle: {
    width: 50,
    height: 30,
    borderRadius: 15,
    justifyContent: "center",
    marginRight: 12,
  },
  toggleActive: {
    backgroundColor: "#10B981",
  },
  toggleInactive: {
    backgroundColor: "#D1D5DB",
  },
  toggleCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#FFFFFF",
  },
  toggleCircleActive: {
    marginLeft: 22,
  },
  toggleCircleInactive: {
    marginLeft: 2,
  },
  toggleLabel: {
    fontSize: 16,
    fontWeight: "500",
  },
  bottomActions: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  imagePickerDisabled: {
    opacity: 0.5,
  },
  saveButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: "center",
    margin: 20,
  },
});
