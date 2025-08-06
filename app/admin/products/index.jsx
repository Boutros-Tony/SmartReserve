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
  Image,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ThemedButton";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect, useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { getAllProducts, deleteProduct } from "@/utils/productService";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function ProductsManagement() {
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");
  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      console.log("🔄 Loading products...");
      const startTime = Date.now();

      const result = await getAllProducts();

      const loadTime = Date.now() - startTime;
      console.log(`⏱️ Products loaded in ${loadTime}ms`);

      if (result.success) {
        setProducts(result.data);
        console.log(`✅ Loaded ${result.data.length} products`);
      } else {
        console.error("❌ Failed to load products:", result.error);
        Alert.alert("Error", "Failed to load products");
      }
    } catch (error) {
      console.error("❌ Error loading products:", error);
      Alert.alert("Error", "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadProducts();
    setRefreshing(false);
  }, [loadProducts]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [loadProducts])
  );

  const handleEditProduct = (product) => {
    router.push(`/admin/products/${product.id}`);
  };

  const handleDeleteProduct = (product) => {
    Alert.alert(
      "Delete Product",
      `Are you sure you want to delete "${product.title}"? This will also delete the product image.`,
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
              const result = await deleteProduct(product.id);
              if (result.success) {
                Alert.alert("Success", "Product deleted successfully");
                loadProducts();
              } else {
                Alert.alert("Error", "Failed to delete product");
              }
            } catch (error) {
              console.error("Error deleting product:", error);
              Alert.alert("Error", "Failed to delete product");
            }
          },
        },
      ]
    );
  };

  const renderProductItem = (product) => (
    <View key={product.id} style={styles.productCard}>
      <View style={styles.productContent}>
        {/* Product Image */}
        <View style={styles.imageContainer}>
          {product.imageUrl ? (
            <Image
              source={{ uri: product.imageUrl }}
              style={styles.productImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.placeholderImage}>
              <Ionicons name="bag-outline" size={24} color="#9CA3AF" />
            </View>
          )}
        </View>

        <View style={styles.productInfo}>
          <View style={styles.productHeader}>
            <ThemedText style={styles.productTitle}>{product.title}</ThemedText>
            <View style={styles.statusContainer}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: product.available ? "#10B981" : "#EF4444",
                  },
                ]}
              />
              <ThemedText
                style={[
                  styles.statusText,
                  { color: product.available ? "#10B981" : "#EF4444" },
                ]}
              >
                {product.available ? "Available" : "Unavailable"}
              </ThemedText>
            </View>
          </View>

          <ThemedText style={styles.productDescription}>
            {product.description}
          </ThemedText>

          <ThemedText style={[styles.productPrice, { color: mainColor }]}>
            Price: ${product.price?.toFixed(2)}
          </ThemedText>
        </View>
      </View>

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[
            styles.actionButton,
            styles.editButton,
            { borderColor: mainColor, backgroundColor: lightColor },
          ]}
          onPress={() => handleEditProduct(product)}
        >
          <ThemedText style={[styles.editButtonText, { color: mainColor }]}>
            Edit
          </ThemedText>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => handleDeleteProduct(product)}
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
          <ThemedText style={styles.title}>Products Management</ThemedText>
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
          {products.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="bag-outline" size={48} color={mainColor} />
              <ThemedText style={styles.emptyTitle}>
                No Products Available
              </ThemedText>
              <ThemedText style={styles.emptyDescription}>
                Add your first product to get started
              </ThemedText>
              <ThemedButton
                title="Add Product"
                onPress={() => router.push("/admin/products/add")}
                style={[styles.addButton, { backgroundColor: mainColor }]}
              />
            </View>
          ) : (
            <>
              <View style={styles.statsContainer}>
                <ThemedText style={styles.statsText}>
                  Total Products: {products.length}
                </ThemedText>
                <ThemedText style={styles.statsText}>
                  Available: {products.filter((p) => p.available).length}
                </ThemedText>
              </View>

              <View style={styles.productsList}>
                {products.map(renderProductItem)}
              </View>
            </>
          )}
        </ScrollView>

        {products.length > 0 && (
          <View style={styles.bottomActions}>
            <ThemedButton
              title="Add New Product"
              onPress={() => router.push("/admin/products/add")}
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
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    padding: 20,
    backgroundColor: "#F8F9FA",
    marginBottom: 20,
  },
  statsText: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "500",
  },
  productsList: {
    padding: 20,
  },
  productCard: {
    backgroundColor: "#F8F9FA",
    borderRadius: 16,
    marginBottom: 16,
    overflow: "hidden",
  },
  productContent: {
    flexDirection: "row",
    padding: 16,
  },
  imageContainer: {
    width: 80,
    height: 80,
    borderRadius: 12,
    overflow: "hidden",
    marginRight: 16,
  },
  productImage: {
    width: "100%",
    height: "100%",
  },
  placeholderImage: {
    width: "100%",
    height: "100%",
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },
  productInfo: {
    flex: 1,
  },
  productHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  productTitle: {
    fontSize: 16,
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
  productDescription: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 8,
    lineHeight: 18,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: "600",
  },
  actionButtons: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 6,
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
    fontSize: 18,
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 24,
  },
  addButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  bottomActions: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  addNewButton: {},
});
