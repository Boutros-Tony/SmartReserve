import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Image,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect, useCallback } from "react";
import { getStaff } from "@/utils/staffUtils";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useFocusEffect } from "@react-navigation/native";

export default function StaffManagement() {
  const router = useRouter();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);

  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");

  // Time format conversion helper for display
  const convertTo12Hour = (time24) => {
    if (!time24) return "";
    const [hours, minutes] = time24.split(":");
    const hour24 = parseInt(hours);
    const hour12 = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24;
    const ampm = hour24 >= 12 ? "PM" : "AM";
    return `${hour12}:${minutes} ${ampm}`;
  };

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

  const renderStaffCard = (staffMember) => (
    <TouchableOpacity
      key={staffMember.id}
      style={styles.staffCard}
      onPress={() => router.push(`/admin/staff/${staffMember.id}`)}
    >
      <View style={styles.staffCardContent}>
        <View style={styles.profileImageContainer}>
          {staffMember.profileImage ? (
            <Image
              source={{ uri: staffMember.profileImage }}
              style={styles.profileImage}
            />
          ) : (
            <View style={styles.placeholderImage}>
              <Ionicons name="person" size={20} color="#9CA3AF" />
            </View>
          )}
        </View>

        <View style={styles.staffInfo}>
          <View style={styles.nameSection}>
            <ThemedText style={[styles.staffName, { color: mainColor }]}>
              {staffMember.name}
            </ThemedText>
            <View style={[styles.roleBadge, { backgroundColor: lightColor }]}>
              <ThemedText style={[styles.roleText, { color: mainColor }]}>
                {staffMember.role}
              </ThemedText>
            </View>
          </View>
          <ThemedText style={styles.experience}>
            Experience: {staffMember.experience}
          </ThemedText>
          <View style={styles.workingHours}>
            <ThemedText style={styles.scheduleText}>Schedule:</ThemedText>
            <ThemedText style={styles.scheduleDetails}>
              Mon-Fri:{" "}
              {convertTo12Hour(staffMember.workingHours?.monday?.start)} -{" "}
              {convertTo12Hour(staffMember.workingHours?.monday?.end)}
            </ThemedText>
            {staffMember.workingHours?.saturday && (
              <ThemedText style={styles.scheduleDetails}>
                Sat: {convertTo12Hour(staffMember.workingHours.saturday.start)}{" "}
                - {convertTo12Hour(staffMember.workingHours.saturday.end)}
              </ThemedText>
            )}
          </View>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={24} color="#6B7280" />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.safeArea]}>
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={mainColor} />
          </TouchableOpacity>
          <ThemedText style={styles.title}>Staff Management</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content}>
          {staff.map(renderStaffCard)}
        </ScrollView>

        <View style={styles.bottomActions}>
          <ThemedButton
            title="Add New Staff Member"
            onPress={() => router.push("/admin/staff/add")}
            style={styles.addNewButton}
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
  staffCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E9ECEF",
  },
  staffCardContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  profileImageContainer: {
    marginRight: 12,
  },
  profileImage: {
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
  nameSection: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  staffName: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 4,
  },
  roleBadge: {
    backgroundColor: "#EEF2FF",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 10,
  },
  roleText: {
    fontSize: 12,
    fontWeight: "500",
  },
  experience: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 8,
  },
  workingHours: {
    borderTopWidth: 1,
    borderTopColor: "#E9ECEF",
    paddingTop: 8,
  },
  scheduleText: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 4,
  },
  scheduleDetails: {
    fontSize: 14,
    color: "#6B7280",
  },
  bottomActions: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  addNewButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 24,

    gap: 8,
  },
});
