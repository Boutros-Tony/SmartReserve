import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect, useCallback } from "react";
import { getStaffById } from "@/utils/staffUtils";
import { getServices } from "@/utils/serviceUtils";
import { useThemeColor } from "@/hooks/useThemeColor";
import moment from "moment";
import { useFocusEffect } from "@react-navigation/native";

export default function StaffDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [staff, setStaff] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");

  // Ordered days array for consistent display
  const daysOfWeek = [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
  ];

  // Time format conversion helper for display
  const convertTo12Hour = (time24) => {
    if (!time24) return "";
    const [hours, minutes] = time24.split(":");
    const hour24 = parseInt(hours);
    const hour12 = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24;
    const ampm = hour24 >= 12 ? "PM" : "AM";
    return `${hour12}:${minutes} ${ampm}`;
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [staffResult, servicesResult] = await Promise.all([
        getStaffById(id),
        getServices(),
      ]);

      if (staffResult.success) {
        setStaff(staffResult.data);
      }
      if (servicesResult.success) {
        setServices(servicesResult.data);
      }
    } catch (error) {
      console.error("Error loading data:", error);
      Alert.alert("Error", "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Refresh data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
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

  if (!staff) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={24} color={mainColor} />
            </TouchableOpacity>
            <ThemedText style={styles.title}>Staff Details</ThemedText>
            <TouchableOpacity
              onPress={() => router.push(`/admin/staff/edit/${id}`)}
            >
              <ThemedText style={styles.editButton}>Edit</ThemedText>
            </TouchableOpacity>
          </View>
          <View style={styles.errorContainer}>
            <ThemedText style={styles.errorText}>
              Staff member not found
            </ThemedText>
          </View>
        </ThemedView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={mainColor} />
          </TouchableOpacity>
          <ThemedText style={styles.title}>Staff Details</ThemedText>
          <TouchableOpacity
            onPress={() => router.push(`/admin/staff/edit/${id}`)}
          >
            <ThemedText style={styles.editButton}>Edit</ThemedText>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          {/* Profile Image Section */}
          <View style={styles.profileSection}>
            <View style={styles.profileImageContainer}>
              {staff.profileImage ? (
                <Image
                  source={{ uri: staff.profileImage }}
                  style={styles.profileImage}
                />
              ) : (
                <View style={styles.placeholderImage}>
                  <Ionicons name="person" size={40} color="#9CA3AF" />
                </View>
              )}
            </View>
            <ThemedText style={styles.profileName}>{staff.name}</ThemedText>
            <ThemedText style={styles.profileRole}>{staff.role}</ThemedText>
          </View>

          <View style={styles.section}>
            <View style={styles.infoRow}>
              <ThemedText style={styles.label}>Experience</ThemedText>
              <ThemedText style={styles.value}>{staff.experience}</ThemedText>
            </View>
          </View>

          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>
              Services & Pricing
            </ThemedText>
            <ThemedText style={styles.sectionSubtitle}>
              Enable services this staff member can perform and set custom
              pricing
            </ThemedText>

            {services.map((service) => {
              const staffService = staff.services?.[service.id];
              const isAvailable = staffService?.available || false;
              const customPrice = staffService?.price || service.price;

              return (
                <View key={service.id} style={styles.serviceCard}>
                  <View style={styles.serviceHeader}>
                    <View style={styles.serviceInfo}>
                      <ThemedText style={styles.serviceName}>
                        {service.label}
                      </ThemedText>
                      <ThemedText style={styles.serviceBasePrice}>
                        Base Price: ${service.price}
                      </ThemedText>
                    </View>
                  </View>

                  {isAvailable && (
                    <View style={styles.priceSection}>
                      <ThemedText style={styles.priceLabel}>
                        Custom Price:
                      </ThemedText>
                      <View style={styles.priceInputContainer}>
                        <ThemedText
                          style={[styles.dollarSign, { color: mainColor }]}
                        >
                          $
                        </ThemedText>
                        <ThemedText style={styles.priceInput}>
                          {customPrice.toString()}
                        </ThemedText>
                      </View>
                    </View>
                  )}
                </View>
              );
            })}
          </View>

          {/* Break Times Section */}
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Break Times</ThemedText>
            <ThemedText style={styles.sectionSubtitle}>
              Manage break times for each working day
            </ThemedText>

            {daysOfWeek.map((day) => (
              <View key={day} style={styles.dayBreakCard}>
                <View style={styles.dayBreakHeader}>
                  <ThemedText style={styles.dayBreakTitle}>
                    {day.charAt(0).toUpperCase() + day.slice(1)}
                  </ThemedText>
                </View>

                {(staff.breaks?.[day] || []).map((breakTime, index) => (
                  <View key={index} style={styles.breakTimeRow}>
                    <View style={styles.breakTimeInputs}>
                      <View style={styles.timeInputContainer}>
                        <ThemedText style={styles.timeLabel}>From:</ThemedText>
                        <ThemedText style={styles.timeInput}>
                          {convertTo12Hour(breakTime.start)}
                        </ThemedText>
                      </View>
                      <View style={styles.timeInputContainer}>
                        <ThemedText style={styles.timeLabel}>To:</ThemedText>
                        <ThemedText style={styles.timeInput}>
                          {convertTo12Hour(breakTime.end)}
                        </ThemedText>
                      </View>
                    </View>
                  </View>
                ))}

                {(!staff.breaks?.[day] || staff.breaks[day].length === 0) && (
                  <ThemedText style={styles.noBreaksText}>
                    No breaks scheduled
                  </ThemedText>
                )}
              </View>
            ))}
          </View>

          {/* Days Off Section */}
          <View style={styles.section}>
            <View style={styles.daysOffHeader}>
              <View>
                <ThemedText style={styles.sectionTitle}>Days Off</ThemedText>
                <ThemedText style={styles.sectionSubtitle}>
                  Manage vacation days, sick leave, and other unavailable dates
                </ThemedText>
              </View>
            </View>

            {(staff.daysOff || []).length > 0 ? (
              <View style={styles.daysOffList}>
                {(staff.daysOff || [])
                  .sort((a, b) => new Date(a.date) - new Date(b.date))
                  .map((dayOff, index) => (
                    <View key={index} style={styles.dayOffCard}>
                      <View style={styles.dayOffInfo}>
                        <ThemedText style={styles.dayOffDate}>
                          {moment(dayOff.date).format("dddd, MMMM D, YYYY")}
                        </ThemedText>
                        {dayOff.reason && (
                          <ThemedText style={styles.dayOffReason}>
                            {dayOff.reason}
                          </ThemedText>
                        )}
                        <ThemedText style={styles.dayOffAdded}>
                          Added: {moment(dayOff.addedAt).format("MMM D, YYYY")}
                        </ThemedText>
                      </View>
                    </View>
                  ))}
              </View>
            ) : (
              <View style={styles.emptyDaysOff}>
                <ThemedText style={styles.emptyDaysOffText}>
                  No days off scheduled
                </ThemedText>
              </View>
            )}
          </View>

          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Working Hours</ThemedText>
            {daysOfWeek.map((day) => (
              <View key={day} style={styles.dayRow}>
                <ThemedText style={styles.dayLabel}>
                  {day.charAt(0).toUpperCase() + day.slice(1)}:
                </ThemedText>
                <ThemedText style={styles.dayValue}>
                  {convertTo12Hour(staff.workingHours[day]?.start)} -{" "}
                  {convertTo12Hour(staff.workingHours[day]?.end)}
                </ThemedText>
              </View>
            ))}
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
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: "#6B7280",
    textAlign: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E9ECEF",
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  profileSection: {
    alignItems: "center",
    marginBottom: 32,
    paddingVertical: 20,
  },
  profileImageContainer: {
    marginBottom: 16,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  placeholderImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#E5E7EB",
  },
  profileName: {
    fontSize: 24,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 4,
  },
  profileRole: {
    fontSize: 16,
    color: "#6B7280",
    textAlign: "center",
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6B7280",
  },
  value: {
    fontSize: 16,
    fontWeight: "500",
    color: "#000",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 16,
  },
  serviceCard: {
    backgroundColor: "#F8F9FA",
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  serviceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  serviceBasePrice: {
    fontSize: 14,
    color: "#6B7280",
  },
  priceSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#E9ECEF",
  },
  priceLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#000",
    marginBottom: 8,
  },
  priceInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    paddingHorizontal: 12,
  },
  dollarSign: {
    fontSize: 16,
    fontWeight: "600",
    marginRight: 4,
  },
  priceInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: "#000",
    fontWeight: "500",
  },
  // Break Times Styles
  dayBreakCard: {
    backgroundColor: "#F8F9FA",
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  dayBreakHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  dayBreakTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  breakTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  breakTimeInputs: {
    flex: 1,
    flexDirection: "row",
    gap: 12,
  },
  timeInputContainer: {
    flex: 1,
  },
  timeLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 4,
  },
  timeInput: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: "#000",
    fontWeight: "500",
  },
  noBreaksText: {
    fontSize: 14,
    color: "#9CA3AF",
    fontStyle: "italic",
    textAlign: "center",
    paddingVertical: 8,
  },
  // Days Off Styles
  daysOffHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  daysOffList: {
    gap: 12,
  },
  dayOffCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FEF2F2",
    borderRadius: 8,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: "#DC2626",
  },
  dayOffInfo: {
    flex: 1,
  },
  dayOffDate: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  dayOffReason: {
    fontSize: 14,
    color: "#DC2626",
    marginBottom: 4,
  },
  dayOffAdded: {
    fontSize: 12,
    color: "#6B7280",
  },
  emptyDaysOff: {
    backgroundColor: "#F8F9FA",
    borderRadius: 8,
    padding: 20,
    alignItems: "center",
  },
  emptyDaysOffText: {
    fontSize: 14,
    color: "#9CA3AF",
    fontStyle: "italic",
  },
  dayRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },
  dayLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6B7280",
  },
  dayValue: {
    fontSize: 16,
    fontWeight: "500",
    color: "#000",
  },
});
