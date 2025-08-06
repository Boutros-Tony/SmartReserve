import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  SafeAreaView,
  Platform,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { useState, useEffect } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { Ionicons } from "@expo/vector-icons";
import { getServices } from "@/utils/serviceUtils";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function SelectService() {
  const params = useLocalSearchParams();
  const isEditing = params.isEditing === "true";
  const [selectedServices, setSelectedServices] = useState(
    params.currentServices ? JSON.parse(params.currentServices) : []
  );
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");

  // Helper function to get service by label (for flexible matching)
  const getServiceByKeyword = (keyword) => {
    return services.find(
      (service) =>
        service.label.toLowerCase().includes(keyword.toLowerCase()) ||
        service.id.toLowerCase().includes(keyword.toLowerCase())
    );
  };

  // Helper function to get conflicting service IDs using dynamic database rules
  const getConflictingServices = (selectedServiceId) => {
    const conflictingIds = [];

    // Find the selected service
    const selectedService = services.find((s) => s.id === selectedServiceId);
    if (!selectedService) return conflictingIds;

    // If the selected service is a package, it conflicts with its included services
    if (selectedService.type === "package" && selectedService.includes) {
      conflictingIds.push(...selectedService.includes);
    }

    // If the selected service is individual, check if any packages include it
    if (selectedService.type === "individual" || !selectedService.type) {
      services.forEach((service) => {
        if (
          service.type === "package" &&
          service.includes &&
          service.includes.includes(selectedServiceId)
        ) {
          conflictingIds.push(service.id);
        }
      });
    }

    return conflictingIds;
  };

  // Check if a service is disabled due to conflicts
  const isServiceDisabled = (serviceId) => {
    if (selectedServices.includes(serviceId)) return false; // Selected services are never disabled

    // Check if any selected service conflicts with this one
    return selectedServices.some((selectedId) => {
      const conflictingIds = getConflictingServices(selectedId);
      return conflictingIds.includes(serviceId);
    });
  };

  // Get helpful message for disabled services
  const getDisabledMessage = (serviceId) => {
    const conflictingSelectedServices = selectedServices.filter(
      (selectedId) => {
        const conflictingIds = getConflictingServices(selectedId);
        return conflictingIds.includes(serviceId);
      }
    );

    if (conflictingSelectedServices.length > 0) {
      const conflictingService = services.find(
        (s) => s.id === conflictingSelectedServices[0]
      );
      return ``;
    }

    return "";
  };

  const smartToggleService = (serviceId) => {
    setSelectedServices((prev) => {
      if (prev.includes(serviceId)) {
        // Deselecting - simply remove it
        return prev.filter((id) => id !== serviceId);
      } else {
        // Selecting - apply smart exclusivity logic
        const conflictingIds = getConflictingServices(serviceId);

        // Remove any conflicting services
        const newSelected = prev.filter((id) => !conflictingIds.includes(id));

        // Add the new service
        return [...newSelected, serviceId];
      }
    });
  };

  useEffect(() => {
    loadServices();
  }, []);

  const loadServices = async () => {
    setLoading(true);
    try {
      const result = await getServices();
      if (result.success) {
        setServices(result.data);
      } else {
        Alert.alert("Error", "Failed to load services");
      }
    } catch (error) {
      console.error("Error loading services:", error);
      Alert.alert("Error", "An error occurred while loading services");
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    if (selectedServices.length === 0) {
      Alert.alert("Error", "Please select at least one service to continue");
      return;
    }

    const selectedServiceObjects = services.filter((s) =>
      selectedServices.includes(s.id)
    );
    router.push({
      pathname: isEditing
        ? "/(tabs)/bookings/select-staff"
        : "/(tabs)/bookings/select-staff",
      params: {
        services: JSON.stringify(selectedServiceObjects),
        isEditing: isEditing,
        ...(params.originalBooking && {
          originalBooking: params.originalBooking,
        }),
      },
    });
  };

  const CustomRadio = ({ selected, disabled }) => (
    <View
      style={[
        styles.radioContainer,
        selected && { borderColor: mainColor },
        disabled && styles.disabledRadio,
      ]}
    >
      {selected && (
        <View style={[styles.radioSelected, { backgroundColor: mainColor }]} />
      )}
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={mainColor} />
        </ThemedView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.push("/(tabs)/bookings")}
          >
            <Ionicons name="chevron-back" size={24} color="#000" />
          </TouchableOpacity>
          <ThemedText style={styles.title}>Select Services</ThemedText>
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
        >
          {services.length > 0 ? (
            <>
              {services.map((service) => {
                const isSelected = selectedServices.includes(service.id);
                const isDisabled = isServiceDisabled(service.id);
                const disabledMessage = isDisabled
                  ? getDisabledMessage(service.id)
                  : "";

                return (
                  <TouchableOpacity
                    key={service.id}
                    style={[
                      styles.serviceCard,
                      { backgroundColor: lightColor },
                      isSelected && {
                        borderColor: mainColor,
                        backgroundColor: `${mainColor}15`, // Light tint when selected
                      },
                      isDisabled && styles.disabledServiceCard,
                    ]}
                    onPress={() =>
                      !isDisabled && smartToggleService(service.id)
                    }
                    disabled={isDisabled}
                  >
                    <View style={styles.serviceInfo}>
                      <View style={styles.serviceTitleRow}>
                        <ThemedText
                          style={[
                            styles.serviceLabel,
                            isDisabled && styles.disabledText,
                          ]}
                        >
                          {service.label} | ${service.price}
                        </ThemedText>
                        {service.type === "package" && (
                          <View
                            style={[
                              styles.packageBadge,
                              { backgroundColor: mainColor },
                            ]}
                          >
                            <Ionicons name="cube" size={12} color="#FFF" />
                            <ThemedText style={styles.packageBadgeText}>
                              Package
                            </ThemedText>
                          </View>
                        )}
                      </View>
                      <ThemedText
                        style={[
                          styles.serviceDescription,
                          isDisabled && styles.disabledText,
                        ]}
                      >
                        Approximately {service.duration} min
                      </ThemedText>
                      {service.type === "package" && service.includes && (
                        <ThemedText style={styles.packageIncludes}>
                          Includes:{" "}
                          {service.includes
                            .map((includeId) => {
                              const includedService = services.find(
                                (s) => s.id === includeId
                              );
                              return includedService?.label || includeId;
                            })
                            .join(", ")}
                        </ThemedText>
                      )}
                      {isDisabled && (
                        <ThemedText style={styles.conflictMessage}>
                          {disabledMessage}
                        </ThemedText>
                      )}
                    </View>
                    <CustomRadio selected={isSelected} disabled={isDisabled} />
                  </TouchableOpacity>
                );
              })}
            </>
          ) : (
            <View style={styles.emptyState}>
              <ThemedText style={styles.emptyText}>
                No services available
              </ThemedText>
            </View>
          )}
        </ScrollView>

        <View style={styles.fixedButtonContainer}>
          <ThemedButton
            title="Continue"
            onPress={handleContinue}
            disabled={selectedServices.length === 0}
          />
        </View>
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "white",
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
  },
  container: {
    flex: 1,
    backgroundColor: "white",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#E9ECEF",
  },
  backButton: {
    marginRight: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100, // Space for fixed button
  },
  instructionContainer: {
    marginBottom: 20,
    padding: 16,
    backgroundColor: "#F8F9FA",
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#007AFF",
  },
  instructionText: {
    fontSize: 14,
    color: "#495057",
    lineHeight: 20,
  },
  serviceCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "transparent",
  },
  disabledServiceCard: {
    opacity: 0.5,
    backgroundColor: "#F8F9FA",
  },
  serviceInfo: {
    flex: 1,
    marginRight: 16,
  },
  serviceTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  serviceLabel: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  serviceDescription: {
    fontSize: 14,
    color: "#666",
  },
  disabledText: {
    color: "#6C757D",
  },
  conflictMessage: {
    fontSize: 12,
    color: "#DC3545",
    marginTop: 4,
    fontStyle: "italic",
  },
  radioContainer: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#E9ECEF",
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
  },
  disabledRadio: {
    borderColor: "#CED4DA",
    backgroundColor: "#F8F9FA",
  },
  radioSelected: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: "#6C757D",
  },
  fixedButtonContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "white",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: Platform.OS === "ios" ? 34 : 16,
    borderTopWidth: 1,
    borderTopColor: "#E9ECEF",
  },
  packageBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#007AFF",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginLeft: 8,
    gap: 4,
  },
  packageBadgeText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#FFF",
  },
  packageIncludes: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
  },
});
