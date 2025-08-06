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
} from "react-native";
import { useState, useEffect } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { Ionicons } from "@expo/vector-icons";
import { getAllDrinks } from "@/utils/drinkService";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function SelectDrink() {
  const params = useLocalSearchParams();
  const serviceStaffAssignments = JSON.parse(params.serviceStaffAssignments);
  const date = params.date;
  const time = params.time;
  const isEditing = params.isEditing === "true";
  const router = useRouter();

  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");

  const [drinks, setDrinks] = useState([]);
  const [selectedDrink, setSelectedDrink] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDrinks();
    // If editing, check if there's a current drink selection
    if (params.currentDrink) {
      try {
        const currentDrink = JSON.parse(params.currentDrink);
        setSelectedDrink(currentDrink);
      } catch (error) {
        console.error("Error parsing current drink:", error);
      }
    }
  }, []);

  const loadDrinks = async () => {
    try {
      setLoading(true);
      const result = await getAllDrinks();
      if (result.success) {
        // Filter only available drinks
        const availableDrinks = result.data.filter((drink) => drink.available);
        setDrinks(availableDrinks);
      } else {
        Alert.alert("Error", "Failed to load drinks");
      }
    } catch (error) {
      console.error("Error loading drinks:", error);
      Alert.alert("Error", "Failed to load drinks");
    } finally {
      setLoading(false);
    }
  };

  const handleDrinkSelection = (drink) => {
    setSelectedDrink(drink);
  };

  const handleContinue = () => {
    router.push({
      pathname: "/(tabs)/bookings/review",
      params: {
        serviceStaffAssignments: JSON.stringify(serviceStaffAssignments),
        date: date,
        time: time,
        selectedDrink: selectedDrink ? JSON.stringify(selectedDrink) : null,
        isEditing: isEditing,
        ...(params.originalBooking && {
          originalBooking: params.originalBooking,
        }),
      },
    });
  };

  const CustomRadio = ({ selected }) => (
    <View
      style={[styles.radioContainer, selected && { borderColor: mainColor }]}
    >
      {selected && (
        <View style={[styles.radioSelected, { backgroundColor: mainColor }]} />
      )}
    </View>
  );

  const renderDrinkOption = (drink) => {
    const isSelected = selectedDrink?.id === drink.id;

    return (
      <TouchableOpacity
        key={drink.id}
        style={[
          styles.drinkOption,
          { backgroundColor: lightColor },
          isSelected && {
            borderColor: mainColor,
          },
        ]}
        onPress={() => handleDrinkSelection(drink)}
      >
        <View style={styles.drinkInfo}>
          <ThemedText style={styles.drinkName}>{drink.name}</ThemedText>
          <ThemedText style={styles.drinkDescription}>
            {drink.description}
          </ThemedText>
        </View>
        <CustomRadio selected={isSelected} />
      </TouchableOpacity>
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
          <ThemedText style={styles.title}>Select your drink</ThemedText>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>
              Choose your complimentary drink
            </ThemedText>
            <ThemedText style={styles.sectionDescription}>
              Select a drink to enjoy during your visit
            </ThemedText>
          </View>

          <View style={styles.drinksContainer}>
            {drinks.map(renderDrinkOption)}

            {/* None option */}
            <TouchableOpacity
              style={[
                styles.drinkOption,
                { backgroundColor: lightColor },
                selectedDrink === null && {
                  borderColor: mainColor,
                },
              ]}
              onPress={() => setSelectedDrink(null)}
            >
              <View style={styles.drinkInfo}>
                <ThemedText style={styles.drinkName}>None</ThemedText>
                <ThemedText style={styles.drinkDescription}>
                  No drink, thank you
                </ThemedText>
              </View>
              <CustomRadio selected={selectedDrink === null} />
            </TouchableOpacity>
          </View>

          {drinks.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="cafe-outline" size={48} color="#999" />
              <ThemedText style={styles.emptyTitle}>
                No drinks available
              </ThemedText>
              <ThemedText style={styles.emptyDescription}>
                Check back later for available drinks
              </ThemedText>
            </View>
          )}
        </ScrollView>

        {/* Continue Button */}
        <View style={styles.fixedButtonContainer}>
          <ThemedButton title="Continue" onPress={handleContinue} />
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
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
    paddingHorizontal: 20,
  },
  section: {
    paddingVertical: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
  },
  drinksContainer: {
    gap: 12,
    paddingBottom: 100,
  },
  drinkOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "transparent",
    padding: 16,
  },
  drinkInfo: {
    flex: 1,
    marginRight: 16,
  },
  drinkName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  drinkDescription: {
    fontSize: 14,
    color: "#666",
    lineHeight: 18,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#666",
    textAlign: "center",
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
  },
  fixedButtonContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "white",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: Platform.OS === "ios" ? 34 : 16,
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
});
