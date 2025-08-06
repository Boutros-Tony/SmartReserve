import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Switch,
  Image,
  Alert,
  Modal,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedInput } from "@/components/ThemedInput";
import { ThemedButton } from "@/components/ThemedButton";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect } from "react";
import { addStaff, uploadStaffProfileImage } from "@/utils/staffUtils";
import { getServices } from "@/utils/serviceUtils";
import { useThemeColor } from "@/hooks/useThemeColor";
import * as ImagePicker from "expo-image-picker";
import DateTimePicker from "@react-native-community/datetimepicker";

export default function AddStaff() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [services, setServices] = useState([]);
  const [profileImage, setProfileImage] = useState(null);
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    role: "",
    experience: "",
    workingHours: {
      monday: { start: "09:00", end: "17:00" },
      tuesday: { start: "09:00", end: "17:00" },
      wednesday: { start: "09:00", end: "17:00" },
      thursday: { start: "09:00", end: "17:00" },
      friday: { start: "09:00", end: "17:00" },
      saturday: { start: "10:00", end: "15:00" },
      sunday: { start: "10:00", end: "14:00" },
    },
    breaks: {
      monday: [{ start: "12:00", end: "13:00" }],
      tuesday: [{ start: "12:00", end: "13:00" }],
      wednesday: [{ start: "12:00", end: "13:00" }],
      thursday: [{ start: "12:00", end: "13:00" }],
      friday: [{ start: "12:00", end: "13:00" }],
      saturday: [{ start: "12:30", end: "13:00" }],
      sunday: [{ start: "12:00", end: "12:30" }],
    },
    daysOff: [], // Initialize empty days off array
    services: {},
  });
  const [errors, setErrors] = useState({});
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [currentTimeEdit, setCurrentTimeEdit] = useState(null);
  const [tempTime, setTempTime] = useState(new Date());

  const mainColor = useThemeColor({}, "mainColor");

  // Ordered days array for consistent display
  const daysOfWeek = [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
  ];

  useEffect(() => {
    loadServices();
  }, []);

  const loadServices = async () => {
    try {
      const result = await getServices();
      if (result.success) {
        setServices(result.data);
      }
    } catch (error) {
      console.error("Error loading services:", error);
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name) newErrors.name = "Name is required";
    if (!formData.role) newErrors.role = "Role is required";
    if (!formData.experience) newErrors.experience = "Experience is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const pickImage = async () => {
    try {
      const permissionResult =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (permissionResult.granted === false) {
        Alert.alert(
          "Permission Required",
          "Permission to access camera roll is required!"
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setProfileImage(result.assets[0].uri);

        // Convert image to blob for upload
        const response = await fetch(result.assets[0].uri);
        const blob = await response.blob();
        setProfileImageFile(blob);
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Failed to pick image");
    }
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      let finalFormData = { ...formData };

      // Upload profile image if one is selected
      if (profileImageFile) {
        setUploadingImage(true);
        const staffId = Date.now().toString(); // Generate temporary ID for image upload
        const uploadResult = await uploadStaffProfileImage(
          profileImageFile,
          staffId
        );

        if (uploadResult.success) {
          finalFormData.profileImage = uploadResult.data.imageUrl;
          finalFormData.profileImagePath = uploadResult.data.imagePath;
        }
        setUploadingImage(false);
      }

      const result = await addStaff(finalFormData);
      if (result.success) {
        // Navigate back to staff list - useFocusEffect will handle refresh
        router.back();
      } else {
        setErrors({ submit: result.error });
      }
    } catch (error) {
      setErrors({ submit: "Failed to add staff member" });
    } finally {
      setLoading(false);
      setUploadingImage(false);
    }
  };

  const updateWorkingHours = (day, field, value) => {
    setFormData({
      ...formData,
      workingHours: {
        ...formData.workingHours,
        [day]: {
          ...formData.workingHours[day],
          [field]: value,
        },
      },
    });
  };

  // Break management functions
  const addBreak = (day) => {
    setFormData({
      ...formData,
      breaks: {
        ...formData.breaks,
        [day]: [
          ...(formData.breaks[day] || []),
          { start: "12:00", end: "13:00" },
        ],
      },
    });
  };

  const removeBreak = (day, index) => {
    setFormData({
      ...formData,
      breaks: {
        ...formData.breaks,
        [day]: formData.breaks[day].filter((_, i) => i !== index),
      },
    });
  };

  const updateBreak = (day, index, field, value) => {
    const newBreaks = { ...formData.breaks };
    newBreaks[day][index] = {
      ...newBreaks[day][index],
      [field]: value,
    };
    setFormData({
      ...formData,
      breaks: newBreaks,
    });
  };

  // Service management functions
  const toggleServiceAvailability = (serviceId) => {
    setFormData((prev) => ({
      ...prev,
      services: {
        ...prev.services,
        [serviceId]: {
          ...prev.services?.[serviceId],
          available: !prev.services?.[serviceId]?.available,
        },
      },
    }));
  };

  const updateServicePrice = (serviceId, price) => {
    const numericPrice = parseFloat(price) || 0;
    setFormData((prev) => ({
      ...prev,
      services: {
        ...prev.services,
        [serviceId]: {
          ...prev.services?.[serviceId],
          price: numericPrice,
          available: prev.services?.[serviceId]?.available ?? true,
        },
      },
    }));
  };

  // Time format conversion helpers
  const convertTo12Hour = (time24) => {
    if (!time24 || !time24.includes(":")) return "";

    const [hours, minutes] = time24.split(":");
    if (!hours || !minutes) return "";

    const hour24 = parseInt(hours);
    if (isNaN(hour24)) return "";

    const hour12 = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24;
    const ampm = hour24 >= 12 ? "PM" : "AM";
    return `${hour12}:${minutes} ${ampm}`;
  };

  const convertTo24Hour = (date) => {
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    return `${hours}:${minutes}`;
  };

  const convertTimeToDate = (time24) => {
    if (!time24) return new Date();

    const [hours, minutes] = time24.split(":");
    const date = new Date();
    date.setHours(parseInt(hours) || 0);
    date.setMinutes(parseInt(minutes) || 0);
    return date;
  };

  const openTimePicker = (day, field, isBreak = false, breakIndex = null) => {
    const currentTime = isBreak
      ? formData.breaks[day]?.[breakIndex]?.[field] || "09:00"
      : formData.workingHours[day]?.[field] || "09:00";

    setTempTime(convertTimeToDate(currentTime));
    setCurrentTimeEdit({ day, field, isBreak, breakIndex });
    setShowTimePicker(true);
  };

  const handleTimePickerChange = (event, selectedTime) => {
    if (Platform.OS === "android") {
      setShowTimePicker(false);

      if (event.type === "set" && selectedTime && currentTimeEdit) {
        const time24 = convertTo24Hour(selectedTime);

        if (currentTimeEdit.isBreak) {
          updateBreak(
            currentTimeEdit.day,
            currentTimeEdit.breakIndex,
            currentTimeEdit.field,
            time24
          );
        } else {
          updateWorkingHours(
            currentTimeEdit.day,
            currentTimeEdit.field,
            time24
          );
        }
      }
    } else if (Platform.OS === "ios") {
      // On iOS, just update the temp time, don't close the modal
      if (selectedTime) {
        setTempTime(selectedTime);
      }
    }
  };

  const handleIOSTimeConfirm = () => {
    if (currentTimeEdit && tempTime) {
      const time24 = convertTo24Hour(tempTime);

      if (currentTimeEdit.isBreak) {
        updateBreak(
          currentTimeEdit.day,
          currentTimeEdit.breakIndex,
          currentTimeEdit.field,
          time24
        );
      } else {
        updateWorkingHours(currentTimeEdit.day, currentTimeEdit.field, time24);
      }
    }
    setShowTimePicker(false);
  };

  const handleIOSTimeCancel = () => {
    setShowTimePicker(false);
  };

  const TimePickerButton = ({
    day,
    field,
    isBreak = false,
    breakIndex = null,
    placeholder = "Select Time",
    label = "Time",
  }) => {
    const currentTime = isBreak
      ? formData.breaks[day]?.[breakIndex]?.[field] || ""
      : formData.workingHours[day]?.[field] || "";

    const displayTime = convertTo12Hour(currentTime) || placeholder;

    return (
      <View style={styles.timePickerInputContainer}>
        <ThemedText style={styles.timePickerLabel}>{label}</ThemedText>
        <TouchableOpacity
          style={styles.timePickerButton}
          onPress={() => openTimePicker(day, field, isBreak, breakIndex)}
        >
          <ThemedText
            style={[
              styles.timePickerText,
              !currentTime && styles.placeholderText,
            ]}
          >
            {displayTime}
          </ThemedText>
          <Ionicons name="time-outline" size={20} color={mainColor} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea]}>
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={mainColor} />
          </TouchableOpacity>
          <ThemedText style={styles.title}>Add Staff Member</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content}>
          <ThemedInput
            label="Name"
            value={formData.name}
            onChangeText={(text) => setFormData({ ...formData, name: text })}
            error={errors.name}
          />

          <ThemedInput
            label="Role"
            value={formData.role}
            onChangeText={(text) => setFormData({ ...formData, role: text })}
            error={errors.role}
          />

          <ThemedInput
            label="Experience"
            value={formData.experience}
            onChangeText={(text) =>
              setFormData({ ...formData, experience: text })
            }
            error={errors.experience}
          />

          {/* Profile Image Section */}
          <View style={styles.section}>
            <ThemedText style={[styles.sectionTitle, { color: mainColor }]}>
              Profile Photo
            </ThemedText>
            <View style={styles.imageSection}>
              <TouchableOpacity
                style={styles.imageContainer}
                onPress={pickImage}
                disabled={uploadingImage}
              >
                {profileImage ? (
                  <Image
                    source={{ uri: profileImage }}
                    style={styles.profileImage}
                  />
                ) : (
                  <View style={styles.placeholderImage}>
                    <Ionicons name="person" size={40} color="#9CA3AF" />
                  </View>
                )}
                {uploadingImage && (
                  <View style={styles.imageOverlay}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  </View>
                )}
              </TouchableOpacity>

              <View style={styles.imageButtons}>
                <TouchableOpacity
                  style={[styles.imageButton, { backgroundColor: mainColor }]}
                  onPress={pickImage}
                  disabled={uploadingImage}
                >
                  <Ionicons name="camera-outline" size={16} color="#FFFFFF" />
                  <ThemedText style={styles.imageButtonText}>
                    {profileImage ? "Change Photo" : "Add Photo"}
                  </ThemedText>
                </TouchableOpacity>

                {profileImage && (
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => {
                      setProfileImage(null);
                      setProfileImageFile(null);
                    }}
                  >
                    <Ionicons name="trash-outline" size={16} color="#DC2626" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <ThemedText style={[styles.sectionTitle, { color: mainColor }]}>
              Working Hours
            </ThemedText>
            <ThemedText style={styles.sectionSubtitle}>
              Tap on the time fields to select start and end times using the
              time picker.
            </ThemedText>
            {daysOfWeek.map((day) => (
              <View key={day} style={styles.dayRow}>
                <ThemedText style={styles.dayLabel}>
                  {day.charAt(0).toUpperCase() + day.slice(1)}
                </ThemedText>
                <View style={styles.hoursInputs}>
                  <TimePickerButton
                    day={day}
                    field="start"
                    placeholder="9:00 AM"
                    label="Start"
                  />
                  <TimePickerButton
                    day={day}
                    field="end"
                    placeholder="5:00 PM"
                    label="End"
                  />
                </View>
              </View>
            ))}
          </View>

          {/* Services & Pricing Section */}
          <View style={styles.section}>
            <ThemedText style={[styles.sectionTitle, { color: mainColor }]}>
              Services & Pricing
            </ThemedText>
            <ThemedText style={styles.sectionSubtitle}>
              Enable services this staff member can perform and set custom
              pricing
            </ThemedText>

            {services.map((service) => {
              const staffService = formData.services?.[service.id];
              const isAvailable = staffService?.available || false;
              const customPrice = staffService?.price || service.price;

              return (
                <View key={service.id} style={styles.serviceCard}>
                  <View style={styles.serviceHeader}>
                    <View style={styles.serviceInfo}>
                      <ThemedText style={styles.serviceName}>
                        {service.label}
                      </ThemedText>
                      <ThemedText style={styles.serviceBasePrice}>
                        Base Price: ${service.price}
                      </ThemedText>
                    </View>
                    <Switch
                      value={isAvailable}
                      onValueChange={() =>
                        toggleServiceAvailability(service.id)
                      }
                      trackColor={{ false: "#E5E5E5", true: mainColor }}
                      thumbColor={isAvailable ? "#FFFFFF" : "#F4F3F4"}
                    />
                  </View>

                  {isAvailable && (
                    <View style={styles.priceSection}>
                      <ThemedText style={styles.priceLabel}>
                        Custom Price:
                      </ThemedText>
                      <View style={styles.priceInputContainer}>
                        <ThemedText
                          style={[styles.dollarSign, { color: mainColor }]}
                        >
                          $
                        </ThemedText>
                        <TextInput
                          style={styles.priceInput}
                          value={customPrice.toString()}
                          onChangeText={(text) =>
                            updateServicePrice(service.id, text)
                          }
                          keyboardType="numeric"
                          placeholder={service.price.toString()}
                        />
                      </View>
                    </View>
                  )}
                </View>
              );
            })}
          </View>

          {/* Break Times Section */}
          <View style={styles.section}>
            <ThemedText style={[styles.sectionTitle, { color: mainColor }]}>
              Break Times
            </ThemedText>
            <ThemedText style={styles.sectionSubtitle}>
              Manage break times for each working day using the time picker.
            </ThemedText>

            {daysOfWeek.map((day) => (
              <View key={day} style={styles.dayBreakCard}>
                <View style={styles.dayBreakHeader}>
                  <ThemedText style={styles.dayBreakTitle}>
                    {day.charAt(0).toUpperCase() + day.slice(1)}
                  </ThemedText>
                  <TouchableOpacity
                    style={[
                      styles.addBreakButton,
                      { backgroundColor: mainColor },
                    ]}
                    onPress={() => addBreak(day)}
                  >
                    <Ionicons name="add" size={16} color="#FFFFFF" />
                    <ThemedText style={styles.addBreakText}>
                      Add Break
                    </ThemedText>
                  </TouchableOpacity>
                </View>

                {(formData.breaks?.[day] || []).map((breakTime, index) => (
                  <View key={index} style={styles.breakTimeRow}>
                    <View style={styles.breakTimeInputs}>
                      <TimePickerButton
                        day={day}
                        field="start"
                        isBreak={true}
                        breakIndex={index}
                        placeholder="12:00 PM"
                        label="From"
                      />
                      <TimePickerButton
                        day={day}
                        field="end"
                        isBreak={true}
                        breakIndex={index}
                        placeholder="1:00 PM"
                        label="To"
                      />
                    </View>
                    <TouchableOpacity
                      style={styles.removeBreakButton}
                      onPress={() => removeBreak(day, index)}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color="#DC2626"
                      />
                    </TouchableOpacity>
                  </View>
                ))}

                {(!formData.breaks?.[day] ||
                  formData.breaks[day].length === 0) && (
                  <ThemedText style={styles.noBreaksText}>
                    No breaks scheduled
                  </ThemedText>
                )}
              </View>
            ))}
          </View>

          {errors.submit && (
            <ThemedText style={styles.errorText}>{errors.submit}</ThemedText>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <ThemedButton
            title={loading ? "Adding..." : "Add Staff Member"}
            onPress={handleSubmit}
            disabled={loading}
          />
        </View>
      </ThemedView>

      {/* Time Picker Modal */}
      {showTimePicker && (
        <>
          {Platform.OS === "android" ? (
            <DateTimePicker
              value={tempTime}
              mode="time"
              is24Hour={false}
              onChange={handleTimePickerChange}
            />
          ) : (
            <Modal
              visible={showTimePicker}
              transparent={true}
              animationType="slide"
              onRequestClose={handleIOSTimeCancel}
            >
              <View style={styles.timePickerModalOverlay}>
                <View style={styles.timePickerModalContent}>
                  <View style={styles.timePickerHeader}>
                    <TouchableOpacity
                      onPress={handleIOSTimeCancel}
                      style={styles.timePickerCancelButton}
                    >
                      <ThemedText style={styles.timePickerCancelText}>
                        Cancel
                      </ThemedText>
                    </TouchableOpacity>
                    <ThemedText style={styles.timePickerTitle}>
                      Select Time
                    </ThemedText>
                    <TouchableOpacity
                      onPress={handleIOSTimeConfirm}
                      style={styles.timePickerConfirmButton}
                    >
                      <ThemedText
                        style={[
                          styles.timePickerConfirmText,
                          { color: mainColor },
                        ]}
                      >
                        Done
                      </ThemedText>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.timePickerContainer}>
                    <DateTimePicker
                      value={tempTime}
                      mode="time"
                      is24Hour={false}
                      display="default"
                      onChange={handleTimePickerChange}
                      style={styles.iosTimePicker}
                    />
                  </View>
                </View>
              </View>
            </Modal>
          )}
        </>
      )}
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
    padding: 20,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 16,
  },
  dayRow: {
    marginBottom: 16,
  },
  dayLabel: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 8,
  },
  hoursInputs: {
    flexDirection: "row",
    gap: 12,
  },
  timeInput: {
    flex: 1,
  },
  timePickerInputContainer: {
    flex: 1,
  },
  timePickerLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
    marginBottom: 6,
  },
  timePickerButton: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 48,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  timePickerText: {
    fontSize: 16,
    color: "#111827",
  },
  placeholderText: {
    color: "#9CA3AF",
  },
  // iOS Time Picker Modal Styles
  timePickerModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  timePickerModalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 34, // For iOS safe area
    minHeight: 280, // Ensure minimum height for time picker
  },
  timePickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  timePickerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
  },
  timePickerCancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  timePickerCancelText: {
    fontSize: 16,
    color: "#6B7280",
  },
  timePickerConfirmButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  timePickerConfirmText: {
    fontSize: 16,
    fontWeight: "600",
  },
  timePickerContainer: {
    paddingVertical: 20,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 200,
  },
  iosTimePicker: {
    width: "100%",
    height: 200,
    backgroundColor: "transparent",
  },
  // Services & Pricing Styles
  serviceCard: {
    backgroundColor: "#F8F9FA",
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  serviceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  serviceBasePrice: {
    fontSize: 14,
    color: "#6B7280",
  },
  priceSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#E9ECEF",
  },
  priceLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#000",
    marginBottom: 8,
  },
  priceInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    paddingHorizontal: 12,
  },
  dollarSign: {
    fontSize: 16,
    fontWeight: "600",
    marginRight: 4,
  },
  priceInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: "#000",
  },
  // Break Times Styles
  dayBreakCard: {
    backgroundColor: "#F8F9FA",
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  dayBreakHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  dayBreakTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  addBreakButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  addBreakText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "500",
  },
  breakTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  breakTimeInputs: {
    flex: 1,
    flexDirection: "row",
    gap: 12,
  },
  timeInputContainer: {
    flex: 1,
  },
  timeLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 4,
  },
  breakTimeInput: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: "#000",
  },
  removeBreakButton: {
    padding: 8,
    marginLeft: 8,
  },
  noBreaksText: {
    fontSize: 14,
    color: "#9CA3AF",
    fontStyle: "italic",
    textAlign: "center",
    paddingVertical: 8,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  errorText: {
    color: "#DC2626",
    fontSize: 14,
    marginTop: 8,
    textAlign: "center",
  },
  // Profile Image Styles
  imageSection: {
    alignItems: "center",
    marginBottom: 16,
  },
  imageContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 12,
    position: "relative",
    overflow: "hidden",
  },
  profileImage: {
    width: "100%",
    height: "100%",
    borderRadius: 60,
  },
  placeholderImage: {
    width: "100%",
    height: "100%",
    borderRadius: 60,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderStyle: "dashed",
  },
  imageOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 60,
  },
  imageButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  imageButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  imageButtonText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#FFFFFF",
  },
  removeImageButton: {
    backgroundColor: "#FEF2F2",
    padding: 8,
    borderRadius: 20,
  },
});
