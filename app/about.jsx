import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Image,
  Linking,
  Alert,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function About() {
  const router = useRouter();

  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");

  const handleLocationPress = async () => {
    const locationUrl = "https://maps.app.goo.gl/q9JgFrLMgJL5xXLE7?g_st=ipc";

    try {
      const supported = await Linking.canOpenURL(locationUrl);

      if (supported) {
        await Linking.openURL(locationUrl);
      } else {
        Alert.alert(
          "Cannot Open Maps",
          "Unable to open the location in maps. Please copy the address manually.",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Copy URL",
              onPress: () => {
                // You could add clipboard functionality here if needed
                Alert.alert("URL Copied", "Location URL copied to clipboard");
              },
            },
          ]
        );
      }
    } catch (error) {
      Alert.alert("Error", "Failed to open location in maps");
    }
  };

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
          <ThemedText style={styles.title}>About Salah Salameh</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Hero Section */}
          <View style={[styles.imageContainer, { backgroundColor: mainColor }]}>
            <View style={styles.logoContainer}>
              <Image
                source={require("@/assets/images/logo-white.png")}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
          </View>

          {/* Main Content */}
          <View style={styles.contentSection}>
            <View style={styles.welcomeSection}>
              <View style={[styles.iconBadge, { backgroundColor: lightColor }]}>
                <Ionicons name="cut-outline" size={24} color={mainColor} />
              </View>
              <ThemedText style={styles.welcomeTitle}>
                Welcome to Our Salon
              </ThemedText>
              <ThemedText style={styles.welcomeDescription}>
                Welcome to the official reservation app of Salah Salameh, where
                style meets convenience. We're dedicated to helping you look
                your best with expert cuts, fresh fades, and personalized
                service — all from our team of skilled barbers.
              </ThemedText>
            </View>

            <View style={styles.featuresSection}>
              <ThemedText style={styles.sectionTitle}>
                Why Choose Us?
              </ThemedText>

              <View style={styles.featureItem}>
                <View
                  style={[styles.featureIcon, { backgroundColor: lightColor }]}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={20}
                    color={mainColor}
                  />
                </View>
                <View style={styles.featureContent}>
                  <ThemedText style={styles.featureTitle}>
                    Easy Booking
                  </ThemedText>
                  <ThemedText style={styles.featureDescription}>
                    With this app, booking your next appointment has never been
                    easier. Choose your preferred barber, pick a time that works
                    for you.
                  </ThemedText>
                </View>
              </View>

              <View style={styles.featureItem}>
                <View
                  style={[styles.featureIcon, { backgroundColor: lightColor }]}
                >
                  <Ionicons name="people-outline" size={20} color={mainColor} />
                </View>
                <View style={styles.featureContent}>
                  <ThemedText style={styles.featureTitle}>
                    Expert Team
                  </ThemedText>
                  <ThemedText style={styles.featureDescription}>
                    Our team of skilled barbers specializes in expert cuts,
                    fresh fades, and personalized service for every client.
                  </ThemedText>
                </View>
              </View>

              <View style={styles.featureItem}>
                <View
                  style={[styles.featureIcon, { backgroundColor: lightColor }]}
                >
                  <Ionicons name="star-outline" size={20} color={mainColor} />
                </View>
                <View style={styles.featureContent}>
                  <ThemedText style={styles.featureTitle}>
                    Premium Experience
                  </ThemedText>
                  <ThemedText style={styles.featureDescription}>
                    Step into the chair with confidence. This is grooming, made
                    simple, with a focus on quality and style.
                  </ThemedText>
                </View>
              </View>
            </View>

            {/* Services Preview */}
            <View style={styles.servicesPreview}>
              <ThemedText style={styles.sectionTitle}>What We Offer</ThemedText>
              <View style={styles.serviceGrid}>
                <View
                  style={[styles.serviceCard, { backgroundColor: mainColor }]}
                >
                  <Ionicons name="cut-outline" size={24} color="#FFFFFF" />
                  <ThemedText style={styles.serviceLabel}>
                    Expert Cuts
                  </ThemedText>
                </View>
                <View
                  style={[styles.serviceCard, { backgroundColor: mainColor }]}
                >
                  <Ionicons name="brush-outline" size={24} color="#FFFFFF" />
                  <ThemedText style={styles.serviceLabel}>
                    Fresh Fades
                  </ThemedText>
                </View>
                <View
                  style={[styles.serviceCard, { backgroundColor: mainColor }]}
                >
                  <Ionicons name="person-outline" size={24} color="#FFFFFF" />
                  <ThemedText style={styles.serviceLabel}>
                    Personal Service
                  </ThemedText>
                </View>
                <View
                  style={[styles.serviceCard, { backgroundColor: mainColor }]}
                >
                  <Ionicons name="sparkles-outline" size={24} color="#FFFFFF" />
                  <ThemedText style={styles.serviceLabel}>
                    Style Consultation
                  </ThemedText>
                </View>
              </View>
            </View>

            {/* Location Section */}
            <View style={styles.ctaSection}>
              <View style={styles.ctaCard}>
                <ThemedText style={styles.ctaTitle}>
                  Visit Our Location
                </ThemedText>
                <ThemedText style={styles.ctaDescription}>
                  Find us easily with our convenient location. Tap below to open
                  in your preferred maps app and get directions to our salon.
                </ThemedText>
                <TouchableOpacity
                  style={[styles.ctaButton, { backgroundColor: mainColor }]}
                  onPress={handleLocationPress}
                >
                  <ThemedText style={styles.ctaButtonText}>
                    Open in Maps
                  </ThemedText>
                  <Ionicons name="location-outline" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>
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
  },
  imageContainer: {
    height: 300,
    justifyContent: "center",
    alignItems: "center",
  },
  logoContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  logoImage: {
    width: 200,
    height: 120,
  },
  contentSection: {
    flex: 1,
  },
  welcomeSection: {
    padding: 30,
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  iconBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 16,
    color: "#1F2937",
  },
  welcomeDescription: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
    color: "#6B7280",
  },
  featuresSection: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 20,
    color: "#1F2937",
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 20,
    paddingVertical: 8,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
    color: "#1F2937",
  },
  featureDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: "#6B7280",
  },
  servicesPreview: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  serviceGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },
  serviceCard: {
    width: "48%",
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    marginBottom: 12,
  },
  serviceLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
    textAlign: "center",
    marginTop: 8,
  },
  ctaSection: {
    padding: 20,
  },
  ctaCard: {
    backgroundColor: "#F8F9FA",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E9ECEF",
  },
  ctaTitle: {
    fontSize: 22,
    fontWeight: "600",
    marginBottom: 12,
    color: "#1F2937",
    textAlign: "center",
  },
  ctaDescription: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
    color: "#6B7280",
    marginBottom: 24,
  },
  ctaButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    gap: 8,
  },
  ctaButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
