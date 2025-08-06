import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  TextInput,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { Video } from "expo-av";
import {
  getSliderImages,
  addSliderImage,
  addSliderMedia,
  deleteSliderImage,
  deleteSliderMedia,
  updateSliderImageOrder,
} from "@/utils/sliderService";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function SliderManagement() {
  const router = useRouter();
  const [sliderImages, setSliderImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const mainColor = useThemeColor({}, "mainColor");

  useEffect(() => {
    loadSliderImages();
  }, []);

  const loadSliderImages = async () => {
    setLoading(true);
    try {
      const result = await getSliderImages();
      if (result.success) {
        setSliderImages(result.data);
      } else {
        Alert.alert("Error", "Failed to load slider images");
      }
    } catch (error) {
      console.error("Error loading slider images:", error);
      Alert.alert("Error", "Failed to load slider images");
    } finally {
      setLoading(false);
    }
  };

  const pickMedia = async () => {
    try {
      const permissionResult =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (permissionResult.granted === false) {
        Alert.alert(
          "Permission Required",
          "Permission to access camera roll is required!"
        );
        return;
      }

      // Show options for image or video
      Alert.alert("Add Media", "What would you like to add?", [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Image",
          onPress: () => selectMedia("image"),
        },
        {
          text: "Video",
          onPress: () => selectMedia("video"),
        },
      ]);
    } catch (error) {
      console.error("Error picking media:", error);
      Alert.alert("Error", "Failed to pick media");
    }
  };

  const selectMedia = async (type) => {
    try {
      const mediaTypes =
        type === "video"
          ? ImagePicker.MediaTypeOptions.Videos
          : ImagePicker.MediaTypeOptions.Images;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes,
        aspect: type === "image" ? [16, 9] : undefined,
        quality: type === "image" ? 0.8 : 0.7,
        videoMaxDuration: type === "video" ? 30 : undefined, // 30 seconds max for videos
      });

      if (!result.canceled && result.assets[0]) {
        await uploadMedia(result.assets[0], type);
      }
    } catch (error) {
      console.error(`Error selecting ${type}:`, error);
      Alert.alert("Error", `Failed to select ${type}`);
    }
  };

  const uploadMedia = async (mediaAsset, type) => {
    setUploading(true);
    try {
      // Convert media to blob for web compatibility
      const response = await fetch(mediaAsset.uri);
      const blob = await response.blob();

      // Create a file-like object
      const fileExtension = type === "video" ? "mp4" : "jpg";
      const file = {
        name: `slider_${Date.now()}.${fileExtension}`,
        type: blob.type,
        size: blob.size,
      };

      // Add to Firebase using the new media function
      const result = await addSliderMedia(
        blob,
        "",
        "",
        sliderImages.length,
        type
      );

      if (result.success) {
        Alert.alert(
          "Success",
          `${type === "video" ? "Video" : "Image"} uploaded successfully!`
        );
        loadSliderImages(); // Refresh the list
      } else {
        Alert.alert("Error", result.error || `Failed to upload ${type}`);
      }
    } catch (error) {
      console.error(`Error uploading ${type}:`, error);
      Alert.alert("Error", `Failed to upload ${type}`);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteMedia = (slideId, mediaPath, index, type = "image") => {
    const mediaTypeName = type === "video" ? "video" : "image";
    Alert.alert(
      `Delete ${mediaTypeName}`,
      `Are you sure you want to delete slide ${index + 1}?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const result = await deleteSliderMedia(slideId, mediaPath);
              if (result.success) {
                Alert.alert(
                  "Success",
                  `${mediaTypeName} deleted successfully!`
                );
                loadSliderImages(); // Refresh the list
              } else {
                Alert.alert(
                  "Error",
                  result.error || `Failed to delete ${mediaTypeName}`
                );
              }
            } catch (error) {
              console.error(`Error deleting ${mediaTypeName}:`, error);
              Alert.alert("Error", `Failed to delete ${mediaTypeName}`);
            }
          },
        },
      ]
    );
  };

  const moveImageUp = async (slideId, currentIndex) => {
    if (currentIndex === 0) return;

    try {
      const newOrder = currentIndex - 1;
      const result = await updateSliderImageOrder(slideId, newOrder);

      if (result.success) {
        // Also update the other slide's order
        const otherSlide = sliderImages[currentIndex - 1];
        await updateSliderImageOrder(otherSlide.id, currentIndex);

        loadSliderImages(); // Refresh the list
      } else {
        Alert.alert("Error", "Failed to reorder images");
      }
    } catch (error) {
      console.error("Error moving image:", error);
      Alert.alert("Error", "Failed to reorder images");
    }
  };

  const moveImageDown = async (slideId, currentIndex) => {
    if (currentIndex === sliderImages.length - 1) return;

    try {
      const newOrder = currentIndex + 1;
      const result = await updateSliderImageOrder(slideId, newOrder);

      if (result.success) {
        // Also update the other slide's order
        const otherSlide = sliderImages[currentIndex + 1];
        await updateSliderImageOrder(otherSlide.id, currentIndex);

        loadSliderImages(); // Refresh the list
      } else {
        Alert.alert("Error", "Failed to reorder images");
      }
    } catch (error) {
      console.error("Error moving image:", error);
      Alert.alert("Error", "Failed to reorder images");
    }
  };

  const renderSlideItem = (slide, index) => (
    <View key={slide.id} style={styles.slideItem}>
      <View style={styles.slideImageContainer}>
        {slide.type === "video" ? (
          <Video
            source={{ uri: slide.video }}
            style={styles.slideImage}
            resizeMode="cover"
            shouldPlay={false}
            isLooping={false}
            isMuted={true}
            useNativeControls={false}
          />
        ) : (
          <Image
            source={{ uri: slide.image }}
            style={styles.slideImage}
            resizeMode="cover"
          />
        )}
        <View style={styles.slideOverlay}>
          <ThemedText style={styles.slideNumber}>Slide {index + 1}</ThemedText>
          <ThemedText style={styles.slideType}>
            {slide.type === "video" ? "📹 Video" : "🖼️ Image"}
          </ThemedText>
        </View>
      </View>

      <View style={styles.slideControls}>
        <View style={styles.orderControls}>
          <TouchableOpacity
            style={[styles.orderButton, index === 0 && styles.disabledButton]}
            onPress={() => moveImageUp(slide.id, index)}
            disabled={index === 0}
          >
            <Ionicons
              name="chevron-up"
              size={20}
              color={index === 0 ? "#CCC" : mainColor}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.orderButton,
              index === sliderImages.length - 1 && styles.disabledButton,
            ]}
            onPress={() => moveImageDown(slide.id, index)}
            disabled={index === sliderImages.length - 1}
          >
            <Ionicons
              name="chevron-down"
              size={20}
              color={index === sliderImages.length - 1 ? "#CCC" : mainColor}
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() =>
            handleDeleteMedia(
              slide.id,
              slide.mediaPath || slide.imagePath,
              index,
              slide.type
            )
          }
        >
          <Ionicons name="trash-outline" size={20} color="#DC2626" />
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
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={mainColor} />
          </TouchableOpacity>
          <ThemedText style={styles.title}>Slider Management</ThemedText>
          <TouchableOpacity onPress={pickMedia} disabled={uploading}>
            <Ionicons
              name="add"
              size={24}
              color={uploading ? "#CCC" : mainColor}
            />
          </TouchableOpacity>
        </View>

        {/* Content */}
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Upload Section */}
          <View style={styles.uploadSection}>
            <TouchableOpacity
              style={[
                styles.uploadButton,
                { backgroundColor: mainColor },
                uploading && styles.uploadingButton,
              ]}
              onPress={pickMedia}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons
                  name="cloud-upload-outline"
                  size={24}
                  color="#FFFFFF"
                />
              )}
              <ThemedText style={styles.uploadButtonText}>
                {uploading ? "Uploading..." : "Add New Slide"}
              </ThemedText>
            </TouchableOpacity>
            <ThemedText style={styles.uploadHint}>
              Images: 1920x1080px (16:9 aspect ratio) • Videos: Max 30 seconds
            </ThemedText>
          </View>

          {/* Current Slides */}
          <View style={styles.slidesSection}>
            <ThemedText style={styles.sectionTitle}>
              Current Slides ({sliderImages.length})
            </ThemedText>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={mainColor} />
                <ThemedText style={styles.loadingText}>
                  Loading slides...
                </ThemedText>
              </View>
            ) : sliderImages.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="images-outline" size={48} color="#CCC" />
                <ThemedText style={styles.emptyTitle}>No slides yet</ThemedText>
                <ThemedText style={styles.emptyDescription}>
                  Add your first slide to get started
                </ThemedText>
              </View>
            ) : (
              <View style={styles.slidesList}>
                {sliderImages.map((slide, index) =>
                  renderSlideItem(slide, index)
                )}
              </View>
            )}
          </View>

          {/* Instructions */}
          <View style={styles.instructionsSection}>
            <ThemedText style={styles.sectionTitle}>Instructions</ThemedText>
            <View style={styles.instructionItem}>
              <Ionicons
                name="information-circle-outline"
                size={20}
                color={mainColor}
              />
              <ThemedText style={styles.instructionText}>
                Images and videos will appear in the home page slider in the
                order shown above
              </ThemedText>
            </View>
            <View style={styles.instructionItem}>
              <Ionicons
                name="swap-vertical-outline"
                size={20}
                color={mainColor}
              />
              <ThemedText style={styles.instructionText}>
                Use the arrow buttons to reorder slides
              </ThemedText>
            </View>
            <View style={styles.instructionItem}>
              <Ionicons name="image-outline" size={20} color={mainColor} />
              <ThemedText style={styles.instructionText}>
                For best results, use high-quality images with 16:9 aspect ratio
              </ThemedText>
            </View>
            <View style={styles.instructionItem}>
              <Ionicons name="videocam-outline" size={20} color={mainColor} />
              <ThemedText style={styles.instructionText}>
                Videos will autoplay with sound muted and loop automatically
              </ThemedText>
            </View>
          </View>
        </ScrollView>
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
  uploadSection: {
    padding: 20,
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  uploadButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    gap: 8,
    marginBottom: 8,
  },
  uploadingButton: {
    backgroundColor: "#94A3B8",
  },
  uploadButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  uploadHint: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "center",
  },
  slidesSection: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
    color: "#1F2937",
  },
  loadingContainer: {
    alignItems: "center",
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    color: "#6B7280",
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#9CA3AF",
    marginTop: 12,
  },
  emptyDescription: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    marginTop: 4,
  },
  slidesList: {
    gap: 16,
  },
  slideItem: {
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E9ECEF",
  },
  slideImageContainer: {
    position: "relative",
    height: 120,
    borderRadius: 8,
    overflow: "hidden",
    marginBottom: 12,
  },
  slideImage: {
    width: "100%",
    height: "100%",
  },
  slideOverlay: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  slideNumber: {
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  slideType: {
    fontSize: 10,
    fontWeight: "500",
    color: "#FFFFFF",
    marginTop: 2,
    opacity: 0.9,
  },
  slideControls: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  orderControls: {
    flexDirection: "row",
    gap: 8,
  },
  orderButton: {
    backgroundColor: "#EEF2FF",
    padding: 8,
    borderRadius: 6,
  },
  disabledButton: {
    backgroundColor: "#F1F5F9",
  },
  deleteButton: {
    backgroundColor: "#FEF2F2",
    padding: 8,
    borderRadius: 6,
  },
  instructionsSection: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  instructionItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
    gap: 12,
  },
  instructionText: {
    flex: 1,
    fontSize: 14,
    color: "#6B7280",
    lineHeight: 20,
  },
});
