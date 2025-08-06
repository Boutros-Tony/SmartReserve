import React, { useState } from "react";
import {
  TouchableOpacity,
  Platform,
  View,
  StyleSheet,
  Modal,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { ThemedText } from "./ThemedText";
import { useThemeColor } from "@/hooks/useThemeColor";
import { Ionicons } from "@expo/vector-icons";

export function ThemedDatePicker({
  label = "Date of Birth",
  value,
  onDateChange,
  placeholder = "Select your date of birth",
  error,
  style,
  ...rest
}) {
  const [showPicker, setShowPicker] = useState(false);
  const [tempDate, setTempDate] = useState(null);

  const backgroundColor = useThemeColor({}, "lightColor");
  const textColor = useThemeColor({}, "text");
  const mediumColor = useThemeColor({}, "mediumColor");
  const mainColor = useThemeColor({}, "mainColor");

  // Parse existing value or set default
  const getDateValue = () => {
    if (value) {
      const parts = value.split("/");
      if (parts.length === 3) {
        return new Date(
          parseInt(parts[2]),
          parseInt(parts[1]) - 1,
          parseInt(parts[0])
        );
      }
    }
    // Default to 25 years ago
    const defaultDate = new Date();
    defaultDate.setFullYear(defaultDate.getFullYear() - 25);
    return defaultDate;
  };

  // Format date to DD/MM/YYYY
  const formatDate = (date) => {
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Calculate age
  const calculateAge = (dateString) => {
    if (!dateString) return "";
    const parts = dateString.split("/");
    if (parts.length !== 3) return "";

    const birthDate = new Date(
      parseInt(parts[2]),
      parseInt(parts[1]) - 1,
      parseInt(parts[0])
    );
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return age;
  };

  const handlePress = () => {
    setTempDate(getDateValue());
    setShowPicker(true);
  };

  const handleDatePickerChange = (event, selectedDate) => {
    if (Platform.OS === "android") {
      setShowPicker(false);
      if (event.type === "set" && selectedDate) {
        const formattedDate = formatDate(selectedDate);
        onDateChange(formattedDate);
      }
    } else {
      // iOS - just update temp date
      if (selectedDate) {
        setTempDate(selectedDate);
      }
    }
  };

  const handleIOSConfirm = () => {
    if (tempDate) {
      const formattedDate = formatDate(tempDate);
      onDateChange(formattedDate);
    }
    setShowPicker(false);
  };

  const handleIOSCancel = () => {
    setShowPicker(false);
  };

  const displayValue = value || "";
  const age = calculateAge(displayValue);

  return (
    <View style={[styles.container, style]}>
      <TouchableOpacity
        style={[styles.inputContainer, { backgroundColor }]}
        onPress={handlePress}
        activeOpacity={0.7}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        {...rest}
      >
        <View style={styles.inputContent}>
          <ThemedText
            style={[
              styles.inputText,
              {
                color: displayValue ? textColor : mediumColor,
              },
            ]}
          >
            {displayValue
              ? `${displayValue}${age ? ` (${age} years old)` : ""}`
              : placeholder}
          </ThemedText>
          <Ionicons
            name="calendar-outline"
            size={20}
            color={mediumColor}
            style={styles.icon}
          />
        </View>
      </TouchableOpacity>

      {error && <ThemedText style={styles.errorText}>{error}</ThemedText>}

      {/* Android - Direct picker */}
      {Platform.OS === "android" && showPicker && (
        <DateTimePicker
          value={tempDate || getDateValue()}
          mode="date"
          display="default"
          onChange={handleDatePickerChange}
          maximumDate={new Date()}
          minimumDate={new Date(1920, 0, 1)}
        />
      )}

      {/* iOS - Modal with picker */}
      {Platform.OS === "ios" && (
        <Modal
          visible={showPicker}
          transparent={true}
          animationType="slide"
          onRequestClose={handleIOSCancel}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <TouchableOpacity onPress={handleIOSCancel}>
                  <ThemedText
                    style={[styles.modalButton, { color: mediumColor }]}
                  >
                    Cancel
                  </ThemedText>
                </TouchableOpacity>
                <ThemedText style={styles.modalTitle}>
                  Select Date of Birth
                </ThemedText>
                <TouchableOpacity onPress={handleIOSConfirm}>
                  <ThemedText
                    style={[styles.modalButton, { color: mainColor }]}
                  >
                    Done
                  </ThemedText>
                </TouchableOpacity>
              </View>

              <View style={styles.pickerContainer}>
                <DateTimePicker
                  value={tempDate || getDateValue()}
                  mode="date"
                  display="default"
                  onChange={handleDatePickerChange}
                  maximumDate={new Date()}
                  minimumDate={new Date(1920, 0, 1)}
                  style={styles.iosPicker}
                  textColor="#000000"
                  themeVariant="light"
                />
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    width: "100%",
  },
  inputContainer: {
    borderRadius: 12,
    minHeight: 48,
    justifyContent: "center",
  },
  inputContent: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  inputText: {
    flex: 1,
    fontSize: 16,
  },
  icon: {
    marginLeft: 8,
  },
  errorText: {
    color: "red",
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 16,
    width: "90%",
    maxWidth: 400,
    padding: 20,
    alignItems: "center",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  modalButton: {
    fontSize: 16,
    fontWeight: "600",
    minWidth: 60,
    textAlign: "center",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    flex: 1,
    textAlign: "center",
    color: "#333",
  },
  pickerContainer: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  iosPicker: {
    width: "100%",
  },
});
