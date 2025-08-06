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
  Image,
} from "react-native";
import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { Ionicons } from "@expo/vector-icons";
import { getStaffByServices } from "@/utils/staffUtils";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useFocusEffect } from "@react-navigation/native";

export default function SelectStaff() {
  const params = useLocalSearchParams();

  // Memoize parsed data to prevent infinite re-renders
  const services = useMemo(() => {
    return JSON.parse(params.services);
  }, [params.services]);

  const isEditing = params.isEditing === "true";
  const originalBooking = useMemo(() => {
    return params.originalBooking ? JSON.parse(params.originalBooking) : null;
  }, [params.originalBooking]);

  const [selectedStaffByService, setSelectedStaffByService] = useState({});
  const [staffMembers, setStaffMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const serviceIds = services.map((s) => s.id);
      const result = await getStaffByServices(serviceIds);
      if (result.success) {
        setStaffMembers(result.data);
      } else {
        Alert.alert("Error", "Failed to load staff members");
      }
    } catch (error) {
      console.error("Error loading staff:", error);
      Alert.alert("Error", "An error occurred while loading staff members");
    } finally {
      setLoading(false);
    }
  }, [services]);

  // Refresh data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadStaff();
    }, [loadStaff])
  );

  const handleStaffSelection = (serviceId, staffId) => {
    setSelectedStaffByService((prev) => ({
      ...prev,
      [serviceId]: staffId,
    }));
  };

  const handleContinue = () => {
    // Check if all services have staff selected
    const unassignedServices = services.filter(
      (service) => !selectedStaffByService[service.id]
    );

    if (unassignedServices.length > 0) {
      Alert.alert("Error", "Please select staff for all services to continue");
      return;
    }

    // Create booking data with staff assignments
    const serviceStaffAssignments = services.map((service) => {
      const staffId = selectedStaffByService[service.id];
      const staff = staffMembers.find((s) => s.id === staffId);
      return {
        service,
        staff,
        customPrice: staff.services[service.id]?.price || service.price,
      };
    });

    router.push({
      pathname: isEditing
        ? "/(tabs)/bookings/select-date"
        : "/(tabs)/bookings/select-date",
      params: {
        serviceStaffAssignments: JSON.stringify(serviceStaffAssignments),
        isEditing: isEditing,
        ...(originalBooking && { originalBooking: params.originalBooking }),
      },
    });
  };

  // Check if all services have staff selected
  const allServicesHaveStaff = services.every(
    (service) => selectedStaffByService[service.id]
  );

  const CustomRadio = ({ selected }) => (
    <View
      style={[styles.radioContainer, selected && { borderColor: mainColor }]}
    >
      {selected && (
        <View style={[styles.radioSelected, { backgroundColor: mainColor }]} />
      )}
    </View>
  );

  const renderServiceSection = (service) => {
    const availableStaff = staffMembers.filter(
      (staff) =>
        staff.services &&
        staff.services[service.id] &&
        staff.services[service.id].available
    );

    if (availableStaff.length === 0) {
      return (
        <View key={service.id} style={styles.section}>
          <ThemedText style={styles.sectionTitle}>{service.label}</ThemedText>
          <View style={styles.noStaffCard}>
            <ThemedText style={styles.noStaffText}>Assigned Expert</ThemedText>
            <CustomRadio selected={false} />
          </View>
        </View>
      );
    }

    return (
      <View key={service.id} style={styles.section}>
        <ThemedText style={styles.sectionTitle}>{service.label}</ThemedText>
        {availableStaff.map((staff) => (
          <TouchableOpacity
            key={`${service.id}-${staff.id}`}
            style={[
              styles.staffCard,
              { backgroundColor: lightColor },
              selectedStaffByService[service.id] === staff.id && {
                borderColor: mainColor,
              },
            ]}
            onPress={() => handleStaffSelection(service.id, staff.id)}
          >
            <View style={styles.staffContent}>
              <View style={styles.staffImageContainer}>
                {staff.profileImage ? (
                  <Image
                    source={{ uri: staff.profileImage }}
                    style={styles.staffImage}
                  />
                ) : (
                  <View style={styles.placeholderImage}>
                    <Ionicons name="person" size={16} color="#9CA3AF" />
                  </View>
                )}
              </View>

              <View style={styles.staffInfo}>
                <ThemedText style={styles.staffName}>{staff.name}</ThemedText>
                {staff.services[service.id]?.price && (
                  <ThemedText style={styles.customPrice}>
                    ${staff.services[service.id].price}
                  </ThemedText>
                )}
              </View>
            </View>
            <CustomRadio
              selected={selectedStaffByService[service.id] === staff.id}
            />
          </TouchableOpacity>
        ))}
      </View>
    );
  };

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
            onPress={() => router.back()}
          >
            <Ionicons name="chevron-back" size={24} color="#000" />
          </TouchableOpacity>
          <ThemedText style={styles.title}>Select Staff per Service</ThemedText>
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
        >
          {services.map(renderServiceSection)}
        </ScrollView>

        <View style={styles.fixedButtonContainer}>
          <ThemedButton
            title="Continue"
            onPress={handleContinue}
            disabled={!allServicesHaveStaff}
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 12,
  },
  staffCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "transparent",
  },
  noStaffCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: "#F5F5F5",
  },
  staffContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginRight: 16,
  },
  staffImageContainer: {
    marginRight: 12,
  },
  staffImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  placeholderImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  staffInfo: {
    flex: 1,
  },
  staffName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
  },
  customPrice: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  noStaffText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#666",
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
  radioSelected: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  fixedButtonContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "transparent",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: Platform.OS === "ios" ? 34 : 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
