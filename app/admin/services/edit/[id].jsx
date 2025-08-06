import {
  View,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedInput } from "@/components/ThemedInput";
import { ThemedButton } from "@/components/ThemedButton";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect } from "react";
import {
  getServiceById,
  updateService,
  getServices,
} from "@/utils/serviceUtils";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function EditService() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [availableServices, setAvailableServices] = useState([]);
  const [formData, setFormData] = useState({
    label: "",
    description: "",
    price: "",
    duration: "",
    type: "individual",
    includes: [],
    value: "",
  });
  const [errors, setErrors] = useState({});

  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");

  useEffect(() => {
    loadServiceDetails();
    loadAvailableServices();
  }, [id]);

  const loadAvailableServices = async () => {
    try {
      const result = await getServices();
      if (result.success) {
        // Only show individual services for package selection, excluding current service
        const individualServices = result.data.filter(
          (service) => service.type !== "package" && service.id !== id
        );
        setAvailableServices(individualServices);
      }
    } catch (error) {
      console.error("Error loading services:", error);
    }
  };

  const loadServiceDetails = async () => {
    try {
      const result = await getServiceById(id);
      if (result.success) {
        setFormData({
          ...result.data,
          price: result.data.price.toString(),
          duration: result.data.duration.toString(),
          type: result.data.type || "individual",
          includes: result.data.includes || [],
          value: result.data.value || "",
        });
      } else {
        Alert.alert("Error", "Failed to load service details");
        router.back();
      }
    } catch (error) {
      Alert.alert("Error", "Failed to load service details");
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.label) newErrors.label = "Name is required";
    if (!formData.price) newErrors.price = "Price is required";
    if (isNaN(Number(formData.price)))
      newErrors.price = "Price must be a number";
    if (!formData.duration) newErrors.duration = "Duration is required";
    if (isNaN(Number(formData.duration)))
      newErrors.duration = "Duration must be a number";

    // Package-specific validation
    if (formData.type === "package") {
      if (formData.includes.length === 0) {
        newErrors.includes = "Package must include at least one service";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setSaving(true);
    try {
      // Generate service value from label if not exists, or keep existing
      const serviceValue =
        formData.value ||
        formData.label
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, "")
          .replace(/\s+/g, "-")
          .trim();

      const serviceData = {
        ...formData,
        value: serviceValue,
        price: Number(formData.price),
        duration: Number(formData.duration),
      };

      // For package services, add the includes array
      if (formData.type === "package") {
        serviceData.includes = formData.includes;
        serviceData.excludes = formData.includes;
      }

      const result = await updateService(id, serviceData);
      if (result.success) {
        router.back();
      } else {
        setErrors({ submit: result.error });
      }
    } catch (error) {
      setErrors({ submit: "Failed to update service" });
    } finally {
      setSaving(false);
    }
  };

  const toggleServiceInclusion = (serviceId) => {
    setFormData((prev) => ({
      ...prev,
      includes: prev.includes.includes(serviceId)
        ? prev.includes.filter((id) => id !== serviceId)
        : [...prev.includes, serviceId],
    }));
  };

  // Calculate suggested price and duration for packages
  const getPackageSuggestions = () => {
    if (formData.includes.length === 0) return { price: 0, duration: 0 };

    const includedServices = availableServices.filter((service) =>
      formData.includes.includes(service.id)
    );

    const totalPrice = includedServices.reduce(
      (sum, service) => sum + service.price,
      0
    );
    const totalDuration = includedServices.reduce(
      (sum, service) => sum + service.duration,
      0
    );
    const suggestedPrice = Math.round(totalPrice * 0.9); // 10% discount for package

    return { price: suggestedPrice, duration: totalDuration };
  };

  const suggestions =
    formData.type === "package" ? getPackageSuggestions() : null;

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea]}>
        <ThemedView style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={mainColor} />
        </ThemedView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea]}>
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={mainColor} />
          </TouchableOpacity>
          <ThemedText style={styles.title}>Edit Service</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Service Type Selection */}
          <View style={styles.typeSelection}>
            <ThemedText style={styles.sectionTitle}>Service Type</ThemedText>
            <View style={styles.typeButtons}>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  { backgroundColor: lightColor },
                  formData.type === "individual" && {
                    backgroundColor: mainColor,
                    borderColor: mainColor,
                  },
                ]}
                onPress={() =>
                  setFormData((prev) => ({
                    ...prev,
                    type: "individual",
                    includes: [],
                  }))
                }
              >
                <Ionicons
                  name="person"
                  size={20}
                  color={formData.type === "individual" ? "#FFF" : mainColor}
                />
                <ThemedText
                  style={[
                    styles.typeButtonText,
                    formData.type === "individual" && { color: "#FFF" },
                  ]}
                >
                  Individual Service
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.typeButton,
                  { backgroundColor: lightColor },
                  formData.type === "package" && {
                    backgroundColor: mainColor,
                    borderColor: mainColor,
                  },
                ]}
                onPress={() =>
                  setFormData((prev) => ({
                    ...prev,
                    type: "package",
                  }))
                }
              >
                <Ionicons
                  name="cube"
                  size={20}
                  color={formData.type === "package" ? "#FFF" : mainColor}
                />
                <ThemedText
                  style={[
                    styles.typeButtonText,
                    formData.type === "package" && { color: "#FFF" },
                  ]}
                >
                  Package Service
                </ThemedText>
              </TouchableOpacity>
            </View>
          </View>

          <ThemedInput
            label="Service Name"
            value={formData.label}
            onChangeText={(text) => setFormData({ ...formData, label: text })}
            error={errors.label}
            placeholder={
              formData.type === "package"
                ? "e.g., Hair & Beard Package"
                : "e.g., Hair Cut"
            }
          />

          <ThemedInput
            label="Description"
            value={formData.description}
            onChangeText={(text) =>
              setFormData({ ...formData, description: text })
            }
            multiline
            numberOfLines={3}
            error={errors.description}
            placeholder={
              formData.type === "package"
                ? "Complete package description"
                : "Service description"
            }
          />

          {/* Package Service Selection */}
          {formData.type === "package" && (
            <View style={styles.packageSelection}>
              <ThemedText style={styles.sectionTitle}>
                📦 Select Services Included in Package
              </ThemedText>
              <ThemedText style={styles.sectionSubtitle}>
                Choose which individual services are included in this package.
                Selected services will automatically conflict with this package.
              </ThemedText>

              {availableServices.length > 0 ? (
                availableServices.map((service) => (
                  <TouchableOpacity
                    key={service.id}
                    style={[
                      styles.serviceSelectionCard,
                      { backgroundColor: lightColor },
                      formData.includes.includes(service.id) && {
                        backgroundColor: `${mainColor}15`,
                        borderColor: mainColor,
                      },
                    ]}
                    onPress={() => toggleServiceInclusion(service.id)}
                  >
                    <View style={styles.serviceInfo}>
                      <ThemedText style={styles.serviceName}>
                        {service.label}
                      </ThemedText>
                      <ThemedText style={styles.serviceDetails}>
                        ${service.price} • {service.duration} min
                      </ThemedText>
                    </View>
                    <View
                      style={[
                        styles.checkbox,
                        formData.includes.includes(service.id) && {
                          backgroundColor: mainColor,
                          borderColor: mainColor,
                        },
                      ]}
                    >
                      {formData.includes.includes(service.id) && (
                        <Ionicons name="checkmark" size={16} color="#FFF" />
                      )}
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <View style={styles.noServicesCard}>
                  <ThemedText style={styles.noServicesText}>
                    No individual services available for package selection.
                  </ThemedText>
                </View>
              )}

              {errors.includes && (
                <ThemedText style={styles.errorText}>
                  {errors.includes}
                </ThemedText>
              )}
            </View>
          )}

          {/* Package Suggestions */}
          {formData.type === "package" && formData.includes.length > 0 && (
            <View style={styles.suggestionsCard}>
              <ThemedText style={styles.suggestionsTitle}>
                💡 Smart Suggestions
              </ThemedText>
              <TouchableOpacity
                style={styles.suggestionItem}
                onPress={() =>
                  setFormData((prev) => ({
                    ...prev,
                    price: suggestions.price.toString(),
                  }))
                }
              >
                <ThemedText style={styles.suggestionLabel}>
                  Suggested Price (10% package discount):
                </ThemedText>
                <ThemedText
                  style={[styles.suggestionValue, { color: mainColor }]}
                >
                  ${suggestions.price}
                </ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.suggestionItem}
                onPress={() =>
                  setFormData((prev) => ({
                    ...prev,
                    duration: suggestions.duration.toString(),
                  }))
                }
              >
                <ThemedText style={styles.suggestionLabel}>
                  Total Duration:
                </ThemedText>
                <ThemedText
                  style={[styles.suggestionValue, { color: mainColor }]}
                >
                  {suggestions.duration} min
                </ThemedText>
              </TouchableOpacity>
            </View>
          )}

          <ThemedInput
            label="Price ($)"
            value={formData.price}
            onChangeText={(text) => setFormData({ ...formData, price: text })}
            keyboardType="numeric"
            error={errors.price}
          />

          <ThemedInput
            label="Duration (minutes)"
            value={formData.duration}
            onChangeText={(text) =>
              setFormData({ ...formData, duration: text })
            }
            keyboardType="numeric"
            error={errors.duration}
          />

          {errors.submit && (
            <ThemedText style={styles.errorText}>{errors.submit}</ThemedText>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <ThemedButton
            title={saving ? "Saving..." : "Save Changes"}
            onPress={handleSubmit}
            disabled={saving}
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
  loadingContainer: {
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
  content: {
    flex: 1,
    padding: 20,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  errorText: {
    color: "#DC2626",
    fontSize: 14,
    marginTop: 8,
    textAlign: "center",
  },
  typeSelection: {
    marginBottom: 20,
  },
  typeButtons: {
    flexDirection: "row",
    gap: 12,
  },
  typeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    gap: 8,
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
  },
  packageSelection: {
    marginBottom: 20,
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
    marginBottom: 16,
    lineHeight: 20,
  },
  serviceSelectionCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    marginBottom: 10,
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 4,
  },
  serviceDetails: {
    fontSize: 14,
    color: "#6B7280",
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  noServicesCard: {
    padding: 24,
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  noServicesText: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
  },
  suggestionsCard: {
    backgroundColor: "#F0F9FF",
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#0EA5E9",
  },
  suggestionsTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
    color: "#0C4A6E",
  },
  suggestionItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#BAE6FD",
  },
  suggestionLabel: {
    fontSize: 14,
    color: "#374151",
    flex: 1,
  },
  suggestionValue: {
    fontSize: 16,
    fontWeight: "700",
  },
});
