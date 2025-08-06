import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect, useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { getAllDrinks, deleteDrink } from "@/utils/drinkService";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function MenuManagement() {
  const router = useRouter();
  const [drinks, setDrinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");

  const loadDrinks = useCallback(async () => {
    try {
      setLoading(true);
      const result = await getAllDrinks();
      if (result.success) {
        setDrinks(result.data);
      } else {
        Alert.alert("Error", "Failed to load drinks");
      }
    } catch (error) {
      console.error("Error loading drinks:", error);
      Alert.alert("Error", "Failed to load drinks");
    } finally {
      setLoading(false);
    }
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadDrinks();
    setRefreshing(false);
  }, [loadDrinks]);

  useEffect(() => {
    loadDrinks();
  }, [loadDrinks]);

  useFocusEffect(
    useCallback(() => {
      loadDrinks();
    }, [loadDrinks])
  );

  const handleDeleteDrink = (drink) => {
    Alert.alert(
      "Delete Drink",
      `Are you sure you want to delete "${drink.name}"?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const result = await deleteDrink(drink.id);
              if (result.success) {
                Alert.alert("Success", "Drink deleted successfully");
                loadDrinks();
              } else {
                Alert.alert("Error", "Failed to delete drink");
              }
            } catch (error) {
              Alert.alert("Error", "Failed to delete drink");
            }
          },
        },
      ]
    );
  };

  const handleEditDrink = (drink) => {
    router.push({
      pathname: "/admin/menu/edit",
      params: {
        drinkId: drink.id,
        drinkData: JSON.stringify(drink),
      },
    });
  };

  const renderDrinkItem = (drink) => (
    <View key={drink.id} style={styles.drinkCard}>
      <View style={styles.drinkInfo}>
        <View style={styles.drinkHeader}>
          <ThemedText style={styles.drinkName}>{drink.name}</ThemedText>
          <View style={styles.statusContainer}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: drink.available ? "#10B981" : "#EF4444" },
              ]}
            />
            <ThemedText
              style={[
                styles.statusText,
                { color: drink.available ? "#10B981" : "#EF4444" },
              ]}
            >
              {drink.available ? "Available" : "Unavailable"}
            </ThemedText>
          </View>
        </View>

        <ThemedText style={styles.drinkDescription}>
          {drink.description}
        </ThemedText>
      </View>

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[
            styles.actionButton,
            styles.editButton,
            { backgroundColor: lightColor, borderColor: mainColor },
          ]}
          onPress={() => handleEditDrink(drink)}
        >
          <Ionicons name="pencil" size={16} color={mainColor} />
          <ThemedText style={[styles.editButtonText, { color: mainColor }]}>
            Edit
          </ThemedText>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => handleDeleteDrink(drink)}
        >
          <Ionicons name="trash" size={16} color="#EF4444" />
          <ThemedText style={styles.deleteButtonText}>Delete</ThemedText>
        </TouchableOpacity>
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
          <ThemedText style={styles.title}>Menu Management</ThemedText>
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
          {drinks.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="cafe-outline" size={48} color={mainColor} />
              <ThemedText style={styles.emptyTitle}>
                No Drinks Available
              </ThemedText>
              <ThemedText style={styles.emptyDescription}>
                Add your first drink to get started
              </ThemedText>
              <ThemedButton
                title="Add Drink"
                onPress={() => router.push("/admin/menu/add")}
                style={styles.addButton}
              />
            </View>
          ) : (
            <>
              <View style={styles.statsContainer}>
                <ThemedText style={[styles.statsText, { color: mainColor }]}>
                  Total Drinks: {drinks.length}
                </ThemedText>
                <ThemedText style={[styles.statsText, { color: mainColor }]}>
                  Available: {drinks.filter((d) => d.available).length}
                </ThemedText>
              </View>

              <View style={styles.drinksList}>
                {drinks.map(renderDrinkItem)}
              </View>
            </>
          )}
        </ScrollView>

        {drinks.length > 0 && (
          <View style={styles.bottomActions}>
            <ThemedButton
              title="Add New Drink"
              onPress={() => router.push("/admin/menu/add")}
              style={styles.addNewButton}
            />
          </View>
        )}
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
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#F8FAFF",
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  statsText: {
    fontSize: 14,
    fontWeight: "500",
  },
  drinksList: {
    gap: 16,
  },
  drinkCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  drinkInfo: {
    marginBottom: 16,
  },
  drinkHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  drinkName: {
    fontSize: 18,
    fontWeight: "600",
    flex: 1,
    marginRight: 12,
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "500",
  },
  drinkDescription: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 8,
    lineHeight: 20,
  },
  actionButtons: {
    flexDirection: "row",
    gap: 12,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
    flex: 1,
    justifyContent: "center",
  },
  editButton: {
    backgroundColor: "#F0F7FF",
    borderWidth: 1,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: "500",
  },
  deleteButton: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#EF4444",
  },
  deleteButtonText: {
    color: "#EF4444",
    fontSize: 14,
    fontWeight: "500",
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 24,
  },
  addButton: {
    width: "80%",
  },
  bottomActions: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  addNewButton: {
    width: "100%",
  },
  drinkPrice: {
    fontSize: 14,
    fontWeight: "600",
    marginTop: 4,
  },
});
