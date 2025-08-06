import {
  View,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect } from "react";
import { getServiceById, deleteService } from "@/utils/serviceUtils";
import { useThemeColor } from "@/hooks/useThemeColor";
import { ThemedButton } from "@/components/ThemedButton";

export default function ServiceDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);

  const mainColor = useThemeColor({}, "mainColor");

  useEffect(() => {
    loadServiceDetails();
  }, [id]);

  const loadServiceDetails = async () => {
    try {
      const result = await getServiceById(id);
      if (result.success) {
        setService(result.data);
      }
    } catch (error) {
      console.error("Error loading service details:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Service",
      "Are you sure you want to delete this service? This action cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: confirmDelete,
        },
      ]
    );
  };

  const confirmDelete = async () => {
    setLoading(true);
    try {
      const result = await deleteService(id);
      if (result.success) {
        router.back();
      } else {
        Alert.alert("Error", "Failed to delete service");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to delete service");
    } finally {
      setLoading(false);
    }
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

  if (!service) {
    return (
      <SafeAreaView style={[styles.safeArea]}>
        <ThemedView style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={24} color={mainColor} />
            </TouchableOpacity>
          </View>
          <View style={styles.errorContainer}>
            <ThemedText style={styles.errorText}>Service not found</ThemedText>
          </View>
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
          <ThemedText style={styles.title}>Service Details</ThemedText>
          <TouchableOpacity
            onPress={() => router.push(`/admin/services/edit/${id}`)}
          >
            <ThemedText style={[styles.editButton, { color: mainColor }]}>
              Edit
            </ThemedText>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          <View style={styles.section}>
            <View style={styles.infoRow}>
              <ThemedText style={styles.label}>Name</ThemedText>
              <ThemedText style={styles.value}>{service.label}</ThemedText>
            </View>
            <View style={styles.infoRow}>
              <ThemedText style={styles.label}>Price</ThemedText>
              <ThemedText style={styles.value}>${service.price}</ThemedText>
            </View>
            <View style={styles.infoRow}>
              <ThemedText style={styles.label}>Duration</ThemedText>
              <ThemedText style={styles.value}>
                {service.duration} min
              </ThemedText>
            </View>
            {service.type && (
              <View style={styles.infoRow}>
                <ThemedText style={styles.label}>Type</ThemedText>
                <ThemedText style={styles.value}>
                  {service.type === "package" ? "Package" : "Individual"}
                </ThemedText>
              </View>
            )}
            {service.type === "package" &&
              service.includes &&
              service.includes.length > 0 && (
                <View style={[styles.infoRow, styles.descriptionRow]}>
                  <ThemedText style={styles.label}>
                    Included Services
                  </ThemedText>
                  <ThemedText style={styles.description}>
                    {service.includes.length} services included
                  </ThemedText>
                </View>
              )}
            <View style={[styles.infoRow, styles.descriptionRow]}>
              <ThemedText style={styles.label}>Description</ThemedText>
              <ThemedText style={styles.description}>
                {service.description || "No description provided"}
              </ThemedText>
            </View>
          </View>
        </ScrollView>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.deleteButton, { borderColor: "#DC2626" }]}
            onPress={handleDelete}
          >
            <Ionicons name="trash-outline" size={20} color="#DC2626" />
            <ThemedText style={[styles.deleteButtonText, { color: "#DC2626" }]}>
              Delete Service
            </ThemedText>
          </TouchableOpacity>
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
  section: {
    backgroundColor: "#F8F9FA",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E9ECEF",
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E9ECEF",
  },
  descriptionRow: {
    flexDirection: "column",
    borderBottomWidth: 0,
  },
  label: {
    fontSize: 16,
    color: "#6B7280",
  },
  value: {
    fontSize: 16,
    fontWeight: "500",
  },
  description: {
    fontSize: 16,
    color: "#1F2937",
    marginTop: 8,
    lineHeight: 24,
  },
  buttonContainer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    alignItems: "center",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    fontSize: 16,
    color: "#DC2626",
  },
  editButton: {
    fontSize: 16,
    fontWeight: "500",
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderWidth: 1,
    borderColor: "#E9ECEF",
    borderRadius: 8,
    width: "100%",
    justifyContent: "center",
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: "500",
    marginLeft: 8,
  },
});
