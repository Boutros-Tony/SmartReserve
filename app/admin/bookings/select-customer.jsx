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
import { ThemedInput } from "@/components/ThemedInput";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect } from "react";
import { searchCustomers } from "@/utils/customerService";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function SelectCustomer() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [customers, setCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  const mainColor = useThemeColor({}, "mainColor");

  useEffect(() => {
    loadAllCustomers();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filtered = customers.filter((customer) => {
        const searchTerm = searchQuery.toLowerCase();
        const searchName =
          customer.fullName ||
          `${customer.firstName || ""} ${customer.lastName || ""}`.trim();
        const phone = customer.phone || "";

        return (
          searchName.toLowerCase().includes(searchTerm) ||
          phone.includes(searchTerm) ||
          (customer.email && customer.email.toLowerCase().includes(searchTerm))
        );
      });
      setFilteredCustomers(filtered);
    } else {
      setFilteredCustomers(customers);
    }
  }, [searchQuery, customers]);

  const loadAllCustomers = async () => {
    setLoading(true);
    try {
      const result = await searchCustomers("");
      if (result.success) {
        setCustomers(result.data);
        setFilteredCustomers(result.data);
      }
    } catch (error) {
      console.error("Error loading customers:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCustomer = (customer) => {
    router.push({
      pathname: "/admin/bookings/select-service",
      params: {
        customer: JSON.stringify(customer),
      },
    });
  };

  const renderCustomerItem = (customer) => (
    <TouchableOpacity
      key={customer.uid}
      style={styles.customerItem}
      onPress={() => handleSelectCustomer(customer)}
    >
      <View style={styles.customerInfo}>
        <ThemedText style={styles.customerName}>
          {customer.fullName ||
            `${customer.firstName || ""} ${customer.lastName || ""}`.trim()}
        </ThemedText>
        <ThemedText style={styles.customerDetails}>
          {customer.phone}
          {customer.email && ` • ${customer.email}`}
        </ThemedText>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#6B7280" />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.safeArea]}>
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={mainColor} />
          </TouchableOpacity>
          <ThemedText style={styles.title}>Select Customer</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.searchContainer}>
          <ThemedInput
            placeholder="Search by name or phone"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: mainColor }]}
            onPress={() => router.push("/admin/bookings/add-customer")}
          >
            <Ionicons name="add" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          {loading ? (
            <ActivityIndicator style={styles.loader} color={mainColor} />
          ) : filteredCustomers.length > 0 ? (
            filteredCustomers.map(renderCustomerItem)
          ) : (
            <View style={styles.emptyState}>
              <ThemedText style={styles.emptyText}>
                No customers found
              </ThemedText>
              <TouchableOpacity
                style={[styles.addNewButton, { backgroundColor: mainColor }]}
                onPress={() => router.push("/admin/bookings/add-customer")}
              >
                <ThemedText style={styles.addNewText}>
                  Add New Customer
                </ThemedText>
              </TouchableOpacity>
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
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    marginBottom: 0,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  customerItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    marginBottom: 12,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  customerDetails: {
    fontSize: 14,
    color: "#6B7280",
  },
  loader: {
    marginTop: 20,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: "#6B7280",
    marginBottom: 16,
  },
  addNewButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  addNewText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  nextButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    margin: 20,
  },
});
