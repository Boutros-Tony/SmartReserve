import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect } from "react";
import { getServices } from "@/utils/serviceUtils";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function SelectService() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const customer = JSON.parse(params.customer);

  const mainColor = useThemeColor({}, "mainColor");

  useEffect(() => {
    loadServices();
  }, []);

  const loadServices = async () => {
    setLoading(true);
    try {
      const result = await getServices();
      if (result.success) {
        setServices(result.data);
      }
    } catch (error) {
      console.error("Error loading services:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectService = (service) => {
    router.push({
      pathname: "/admin/bookings/select-staff",
      params: {
        ...params,
        service: JSON.stringify(service),
      },
    });
  };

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
          <ThemedText style={styles.title}>Select Service</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.customerInfo}>
          <ThemedText style={styles.customerName}>
            Booking for:{" "}
            {customer.fullName ||
              `${customer.firstName || ""} ${customer.lastName || ""}`.trim()}
          </ThemedText>
        </View>

        <ScrollView style={styles.content}>
          {services.length > 0 ? (
            services.map((service) => (
              <TouchableOpacity
                key={service.id}
                style={styles.serviceItem}
                onPress={() => handleSelectService(service)}
              >
                <View style={styles.serviceInfo}>
                  <ThemedText style={styles.serviceName}>
                    {service.label}
                  </ThemedText>
                  <ThemedText style={styles.serviceDetails}>
                    ${service.price} • {service.duration} mins
                  </ThemedText>
                  {service.description && (
                    <ThemedText style={styles.serviceDescription}>
                      {service.description}
                    </ThemedText>
                  )}
                </View>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyState}>
              <ThemedText style={styles.emptyText}>
                No services available
              </ThemedText>
            </View>
          )}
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
  customerInfo: {
    padding: 20,
    backgroundColor: "#F8F9FA",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  customerName: {
    fontSize: 16,
    color: "#6B7280",
    fontWeight: "500",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  serviceItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    marginBottom: 12,
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  serviceDetails: {
    fontSize: 14,
    color: "#6B7280",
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
    color: "#6B7280",
  },
  serviceDescription: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 4,
  },
});
