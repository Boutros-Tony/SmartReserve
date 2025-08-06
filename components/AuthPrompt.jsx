import React from "react";
import { View, StyleSheet, Modal, TouchableOpacity } from "react-native";
import { ThemedText } from "./ThemedText";
import { ThemedButton } from "./ThemedButton";
import { useThemeColor } from "@/hooks/useThemeColor";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";

export function AuthPrompt({
  visible,
  onClose,
  title = "Sign in Required",
  message = "Please sign in to continue with your booking.",
  primaryButtonText = "Sign In",
  secondaryButtonText = "Create Account",
  redirectPath = null,
  redirectParams = null,
}) {
  const router = useRouter();
  const { setAuthRedirect } = useAuth();
  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");

  const handleSignIn = () => {
    // Set redirect information before navigating to signin
    if (redirectPath) {
      setAuthRedirect(redirectPath, redirectParams);
    }
    onClose();
    router.push("/signin");
  };

  const handleSignUp = () => {
    // Set redirect information before navigating to signup
    if (redirectPath) {
      setAuthRedirect(redirectPath, redirectParams);
    }
    onClose();
    router.push("/signup");
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Close Button */}
          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={24} color="#666" />
          </TouchableOpacity>

          {/* Icon */}
          <View style={[styles.iconContainer, { backgroundColor: lightColor }]}>
            <Ionicons name="person-outline" size={32} color={mainColor} />
          </View>

          {/* Content */}
          <ThemedText style={styles.title}>{title}</ThemedText>
          <ThemedText style={styles.message}>{message}</ThemedText>

          {/* Buttons */}
          <View style={styles.buttonContainer}>
            <ThemedButton title={primaryButtonText} onPress={handleSignIn} />
            <ThemedButton
              variant="secondary"
              title={secondaryButtonText}
              onPress={handleSignUp}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  container: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 30,
    width: "100%",
    maxWidth: 320,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  closeButton: {
    position: "absolute",
    top: 15,
    right: 15,
    zIndex: 1,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 10,
  },
  message: {
    fontSize: 16,
    textAlign: "center",
    color: "#666",
    marginBottom: 30,
    lineHeight: 22,
  },
  buttonContainer: {
    width: "100%",
    gap: 15,
  },
  primaryButton: {
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: "red !important",
  },
  primaryButtonText: {
    color: "#FFFFFF",

    fontWeight: "600",
  },
  secondaryButton: {
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
    backgroundColor: "transparent",
    alignItems: "center",
  },
  secondaryButtonText: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "600",
  },
});
