import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect, useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { useThemeColor } from "@/hooks/useThemeColor";
import { getServices } from "@/utils/serviceUtils";

export default function Services() {
  const router = useRouter();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");

  const loadServices = useCallback(async () => {
    try {
      const result = await getServices();
      if (result.success) {
        setServices(result.data);
      }
    } catch (error) {
      console.error("Error loading services:", error);
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    await loadServices();
    setLoading(false);
  }, [loadServices]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadServices();
    setRefreshing(false);
  }, [loadServices]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      loadServices();
    }, [loadServices])
  );

  const renderServiceItem = (service) => (
    <View key={service.id} style={styles.serviceCard}>
      <View style={styles.serviceContent}>
        <View style={styles.serviceInfo}>
          <View style={styles.titleRow}>
            <ThemedText style={styles.serviceTitle}>{service.label}</ThemedText>
            <View style={[styles.priceBadge, { backgroundColor: mainColor }]}>
              <ThemedText style={styles.servicePrice}>
                ${service.price}
              </ThemedText>
            </View>
          </View>

          <ThemedText style={styles.serviceDescription}>
            {service.description}
          </ThemedText>

          <View
            style={[styles.durationContainer, { backgroundColor: lightColor }]}
          >
            <Ionicons name="time-outline" size={16} color={mainColor} />
            <ThemedText style={[styles.serviceDuration, { color: mainColor }]}>
              {service.duration} minutes
            </ThemedText>
          </View>
        </View>
      </View>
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
          <ThemedText style={styles.title}>Our Services</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[mainColor]}
              tintColor={mainColor}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>
              Professional Services
            </ThemedText>
            <ThemedText style={styles.sectionDescription}>
              Experience our premium salon services by skilled professionals
            </ThemedText>
          </View>

          {services.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="cut-outline" size={48} color="#9CA3AF" />
              <ThemedText style={styles.emptyTitle}>
                No Services Available
              </ThemedText>
              <ThemedText style={styles.emptyDescription}>
                Check back later for our latest services
              </ThemedText>
            </View>
          ) : (
            <View style={styles.servicesList}>
              {services.map(renderServiceItem)}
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
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: "#6B7280",
    lineHeight: 20,
  },
  servicesList: {
    padding: 20,
  },
  serviceCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    marginBottom: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E9ECEF",
  },
  serviceContent: {
    padding: 16,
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
  serviceTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1F2937",
    flex: 1,
    marginRight: 12,
  },
  priceBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  servicePrice: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  serviceDescription: {
    fontSize: 14,
    color: "#6B7280",
    lineHeight: 20,
    marginBottom: 12,
  },
  durationContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  serviceDuration: {
    fontSize: 14,
    fontWeight: "500",
    color: "#92400E",
    marginLeft: 6,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
  },
});
