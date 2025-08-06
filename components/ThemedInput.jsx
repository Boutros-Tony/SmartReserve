import { View, TextInput, StyleSheet, TouchableOpacity } from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";
import { ThemedText } from "./ThemedText";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";

export function ThemedInput({
  label,
  placeholder,
  value,
  onChangeText,
  secureTextEntry,
  keyboardType = "default",
  error,
  style,
  prefix,
  ...rest
}) {
  const [showPassword, setShowPassword] = useState(false);
  const backgroundColor = useThemeColor({}, "lightColor");
  const textColor = useThemeColor({}, "text");
  const mediumColor = useThemeColor({}, "mediumColor");

  return (
    <View style={[styles.container, style]}>
      <View style={[styles.inputContainer, { backgroundColor }]}>
        {prefix && <ThemedText style={styles.prefix}>{prefix}</ThemedText>}
        <TextInput
          style={[
            styles.input,
            {
              color: textColor,
            },
            prefix && styles.inputWithPrefix,
            secureTextEntry && styles.inputWithIcon,
          ]}
          placeholder={placeholder || label}
          placeholderTextColor={mediumColor}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry && !showPassword}
          keyboardType={keyboardType}
          {...rest}
        />
        {secureTextEntry && (
          <TouchableOpacity
            style={styles.iconContainer}
            onPress={() => setShowPassword(!showPassword)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name={showPassword ? "eye-off-outline" : "eye-outline"}
              size={20}
              color={mediumColor}
            />
          </TouchableOpacity>
        )}
      </View>
      {error && <ThemedText style={styles.errorText}>{error}</ThemedText>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    width: "100%",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    minHeight: 48,
  },
  prefix: {
    paddingLeft: 16,
    fontSize: 16,
  },
  input: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    borderRadius: 12,
  },
  inputWithPrefix: {
    paddingLeft: 8,
  },
  errorText: {
    color: "red",
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  inputWithIcon: {
    paddingRight: 50,
  },
  iconContainer: {
    position: "absolute",
    right: 16,
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    width: 24,
  },
});
