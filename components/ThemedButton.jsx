import { TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import { ThemedText } from "./ThemedText";
import { useThemeColor } from "@/hooks/useThemeColor";

export function ThemedButton({
  onPress,
  title,
  variant = "primary",
  disabled,
  loading,
  style,
  ...rest
}) {
  const mainColor = useThemeColor({}, "mainColor");

  const buttonStyles = [
    styles.button,
    variant === "primary" && { backgroundColor: mainColor },
    variant === "secondary" && [
      styles.secondaryButton,
      { borderColor: mainColor },
    ],
    disabled && styles.disabledButton,
    style,
  ];

  return (
    <TouchableOpacity
      style={buttonStyles}
      onPress={onPress}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color="white" />
      ) : (
        <ThemedText
          style={[
            styles.text,
            variant === "secondary" && [
              styles.secondaryText,
              { color: mainColor },
            ],
          ]}
        >
          {title}
        </ThemedText>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    width: "100%",
    borderColor: "transparent",
    borderWidth: 1,
    lineHeight: 24,
    fontSize: 16,
  },
  secondaryButton: {
    backgroundColor: "transparent",
    borderWidth: 1,
  },
  disabledButton: {
    opacity: 0.5,
  },
  text: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  secondaryText: {
    // Color will be applied dynamically with mainColor
  },
});
