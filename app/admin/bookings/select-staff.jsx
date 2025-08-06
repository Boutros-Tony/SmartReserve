import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect, useCallback } from "react";
import { getStaff } from "@/utils/staffUtils";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useFocusEffect } from "@react-navigation/native";

export default function SelectStaff() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const customer = JSON.parse(params.customer);
  const service = JSON.parse(params.service);

  const mainColor = useThemeColor({}, "mainColor");

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getStaff();
      if (result.success) {
        setStaff(result.data);
      }
    } catch (error) {
      console.error("Error loading staff:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Refresh data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadStaff();
    }, [loadStaff])
  );

  const handleSelectStaff = (selectedStaff) => {
    router.push({
      pathname: "/admin/bookings/select-datetime",
      params: {
        ...params,
        staff: JSON.stringify(selectedStaff),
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
          <ThemedText style={styles.title}>Select Staff</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.bookingInfo}>
          <ThemedText style={styles.customerName}>
            Booking for:{" "}
            {customer.fullName ||
              `${customer.firstName || ""} ${customer.lastName || ""}`.trim()}
          </ThemedText>
          <ThemedText style={styles.serviceInfo}>
            Service: {service.label} • ${service.price} • {service.duration}{" "}
            mins
          </ThemedText>
        </View>

        <ScrollView style={styles.content}>
          {staff.length > 0 ? (
            staff.map((member) => (
              <TouchableOpacity
                key={member.id}
                style={styles.staffItem}
                onPress={() => handleSelectStaff(member)}
              >
                <View style={styles.staffContent}>
                  <View style={styles.staffImageContainer}>
                    {member.profileImage ? (
                      <Image
                        source={{ uri: member.profileImage }}
                        style={styles.staffImage}
                      />
                    ) : (
                      <View style={styles.placeholderImage}>
                        <Ionicons name="person" size={20} color="#9CA3AF" />
                      </View>
                    )}
                  </View>

                  <View style={styles.staffInfo}>
                    <View style={styles.staffHeader}>
                      <ThemedText style={styles.staffName}>
                        {member.name}
                      </ThemedText>
                      <ThemedText
                        style={[styles.staffRole, { color: mainColor }]}
                      >
                        {member.role}
                      </ThemedText>
                    </View>
                    <ThemedText style={styles.staffExperience}>
                      Experience: {member.experience}
                    </ThemedText>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyState}>
              <ThemedText style={styles.emptyText}>
                No staff members available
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
  bookingInfo: {
    padding: 20,
    backgroundColor: "#F8F9FA",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  customerName: {
    fontSize: 16,
    color: "#6B7280",
    fontWeight: "500",
    marginBottom: 4,
  },
  serviceInfo: {
    fontSize: 14,
    color: "#6B7280",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  staffItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    marginBottom: 12,
  },
  staffContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  staffImageContainer: {
    marginRight: 12,
  },
  staffImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  placeholderImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  staffInfo: {
    flex: 1,
  },
  staffHeader: {
    marginBottom: 4,
  },
  staffName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 2,
  },
  staffRole: {
    fontSize: 14,
    fontWeight: "500",
  },
  staffExperience: {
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
});
