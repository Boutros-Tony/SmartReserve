import {
  View,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  StatusBar,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect, useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { getServices } from "@/utils/serviceUtils";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function ServicesManagement() {
  const router = useRouter();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");

  const loadServices = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  useFocusEffect(
    useCallback(() => {
      loadServices();
    }, [loadServices])
  );

  const renderServiceCard = (service) => (
    <TouchableOpacity
      key={service.id}
      style={styles.serviceCard}
      onPress={() => router.push(`/admin/services/${service.id}`)}
    >
      <View style={styles.serviceInfo}>
        <View style={styles.titleRow}>
          <ThemedText style={styles.serviceName}>{service.label}</ThemedText>
          <View
            style={[styles.priceDurationBadge, { backgroundColor: lightColor }]}
          >
            <ThemedText style={[styles.price, { color: mainColor }]}>
              ${service.price}
            </ThemedText>
            <ThemedText style={styles.duration}>
              {service.duration} min
            </ThemedText>
          </View>
        </View>
        <ThemedText style={styles.description}>
          {service.description}
        </ThemedText>
      </View>
      <Ionicons name="chevron-forward" size={24} color="#6B7280" />
    </TouchableOpacity>
  );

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
          <ThemedText style={styles.title}>Services Management</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content}>
          {services.length > 0 ? (
            services.map(renderServiceCard)
          ) : (
            <View style={styles.emptyState}>
              <ThemedText style={styles.emptyText}>
                No services found
              </ThemedText>
              <ThemedButton
                title="Add First Service"
                onPress={() => router.push("/admin/services/add")}
              />
            </View>
          )}
        </ScrollView>

        <View style={styles.bottomActions}>
          <ThemedButton
            title="Add New Service"
            onPress={() => router.push("/admin/services/add")}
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
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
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
  serviceCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E9ECEF",
  },
  serviceInfo: {
    flex: 1,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  serviceName: {
    fontSize: 18,
    fontWeight: "600",
  },
  priceDurationBadge: {
    backgroundColor: "#EEF2FF",
    padding: 8,
    borderRadius: 8,
  },
  price: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 4,
  },
  duration: {
    fontSize: 12,
    color: "#4B5563",
    textAlign: "center",
  },
  description: {
    fontSize: 14,
    color: "#6B7280",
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
    marginBottom: 16,
  },
  bottomActions: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  addFirstButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  servicePrice: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 4,
  },
  viewButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    gap: 4,
  },
});
