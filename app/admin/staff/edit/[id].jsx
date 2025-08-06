import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
  Switch,
  Image,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedInput } from "@/components/ThemedInput";
import { ThemedButton } from "@/components/ThemedButton";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect } from "react";
import {
  getStaffById,
  updateStaffWithImage,
  uploadStaffProfileImage,
} from "@/utils/staffUtils";
import { getServices } from "@/utils/serviceUtils";
import { useThemeColor } from "@/hooks/useThemeColor";
import moment from "moment";
import * as ImagePicker from "expo-image-picker";
import DateTimePicker from "@react-native-community/datetimepicker";

export default function EditStaff() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [services, setServices] = useState([]);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [newDayOffDate, setNewDayOffDate] = useState(new Date());
  const [selectedStartDate, setSelectedStartDate] = useState(null);
  const [selectedEndDate, setSelectedEndDate] = useState(null);
  const [dayOffReason, setDayOffReason] = useState("");
  const [selectedDateForReason, setSelectedDateForReason] = useState(null);
  const [profileImage, setProfileImage] = useState(null);
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [shouldDeleteImage, setShouldDeleteImage] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    role: "",
    experience: "",
    workingHours: {},
    breaks: {},
    daysOff: [],
    services: {},
  });
  const [errors, setErrors] = useState({});
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [currentTimeEdit, setCurrentTimeEdit] = useState(null);
  const [tempTime, setTempTime] = useState(new Date());

  const mainColor = useThemeColor({}, "mainColor");
  const lightColor = useThemeColor({}, "lightColor");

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

  useEffect(() => {
    loadStaffDetails();
  }, [id]);

  const loadStaffDetails = async () => {
    try {
      const [staffResult, servicesResult] = await Promise.all([
        getStaffById(id),
        getServices(),
      ]);

      if (staffResult.success) {
        // Merge loaded data with default structure to ensure Sunday is included
        const defaultWorkingHours = {
          monday: { start: "09:00", end: "17:00" },
          tuesday: { start: "09:00", end: "17:00" },
          wednesday: { start: "09:00", end: "17:00" },
          thursday: { start: "09:00", end: "17:00" },
          friday: { start: "09:00", end: "17:00" },
          saturday: { start: "10:00", end: "15:00" },
          sunday: { start: "10:00", end: "14:00" },
        };

        const defaultBreaks = {
          monday: [{ start: "12:00", end: "13:00" }],
          tuesday: [{ start: "12:00", end: "13:00" }],
          wednesday: [{ start: "12:00", end: "13:00" }],
          thursday: [{ start: "12:00", end: "13:00" }],
          friday: [{ start: "12:00", end: "13:00" }],
          saturday: [{ start: "12:30", end: "13:00" }],
          sunday: [{ start: "12:00", end: "12:30" }],
        };

        setFormData({
          ...staffResult.data,
          workingHours: {
            ...defaultWorkingHours,
            ...staffResult.data.workingHours,
          },
          breaks: {
            ...defaultBreaks,
            ...staffResult.data.breaks,
          },
          daysOff: staffResult.data.daysOff || [],
        });

        // Set profile image if it exists
        if (staffResult.data.profileImage) {
          setProfileImage(staffResult.data.profileImage);
        }

        // Reset delete flag when loading staff details
        setShouldDeleteImage(false);
      } else {
        Alert.alert("Error", "Failed to load staff details");
        router.back();
      }

      if (servicesResult.success) {
        setServices(servicesResult.data);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to load staff details");
      router.back();
    } finally {
      setLoading(false);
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
        setShouldDeleteImage(false); // Reset delete flag when new image is selected
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Failed to pick image");
    }
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setSaving(true);
    try {
      const result = await updateStaffWithImage(
        id,
        formData,
        profileImageFile,
        shouldDeleteImage
      );
      if (result.success) {
        // Navigate back - useFocusEffect will handle refresh
        router.back();
      } else {
        setErrors({ submit: result.error });
      }
    } catch (error) {
      setErrors({ submit: "Failed to update staff member" });
    } finally {
      setSaving(false);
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
          ...(formData.breaks?.[day] || []),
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
    if (!newBreaks[day]) newBreaks[day] = [];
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

  // Days off management functions
  const addDayOff = (dateRange, reason = "") => {
    const { start, end } = dateRange;
    const startDate = moment(start);
    const endDate = end ? moment(end) : startDate;

    // Generate array of all dates in the range
    const daysToAdd = [];
    let currentDate = startDate.clone();

    while (currentDate.isSameOrBefore(endDate)) {
      const dateString = currentDate.format("YYYY-MM-DD");

      // Check if date already exists
      const existingDaysOff = formData.daysOff || [];
      if (!existingDaysOff.some((dayOff) => dayOff.date === dateString)) {
        daysToAdd.push({
          date: dateString,
          reason: reason,
          addedAt: new Date().toISOString(),
        });
      }
      currentDate.add(1, "day");
    }

    if (daysToAdd.length === 0) {
      Alert.alert("Error", "All selected dates are already marked as days off");
      return;
    }

    setFormData((prev) => ({
      ...prev,
      daysOff: [...(prev.daysOff || []), ...daysToAdd],
    }));

    // Reset states
    setShowDatePicker(false);
    setShowReasonModal(false);
    setDayOffReason("");
    setSelectedDateForReason(null);
    setSelectedStartDate(null);
    setSelectedEndDate(null);
  };

  const handleDatePickerChange = (event, selectedDate) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }

    if (event.type === "set" && selectedDate) {
      setSelectedDateForReason(selectedDate);
      setShowReasonModal(true);
      if (Platform.OS === "ios") {
        setShowDatePicker(false);
      }
    } else if (event.type === "dismissed") {
      setShowDatePicker(false);
    }
  };

  const handleAddDayOff = () => {
    if (selectedDateForReason) {
      addDayOff(selectedDateForReason, dayOffReason.trim());
    }
  };

  const handleCancelDayOff = () => {
    setShowReasonModal(false);
    setDayOffReason("");
    setSelectedDateForReason(null);
    setSelectedStartDate(null);
    setSelectedEndDate(null);
    if (Platform.OS === "ios") {
      setShowDatePicker(false);
    }
  };

  const removeDayOff = (dateToRemove) => {
    Alert.alert(
      "Remove Day Off",
      "Are you sure you want to remove this day off?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => {
            setFormData({
              ...formData,
              daysOff: (formData.daysOff || []).filter(
                (dayOff) => dayOff.date !== dateToRemove
              ),
            });
          },
        },
      ]
    );
  };

  const getCalendarDays = () => {
    const days = [];
    const startOfMonth = moment(newDayOffDate).startOf("month");
    const endOfMonth = moment(newDayOffDate).endOf("month");
    let currentDate = startOfMonth.clone().startOf("week");
    const endDate = endOfMonth.clone().endOf("week");

    while (currentDate.isSameOrBefore(endDate, "day")) {
      const week = [];
      for (let i = 0; i < 7; i++) {
        week.push(currentDate.clone());
        currentDate.add(1, "days");
      }
      days.push(week);
    }

    return days;
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea]}>
        <ThemedView style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={mainColor} />
        </ThemedView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea]}>
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={mainColor} />
          </TouchableOpacity>
          <ThemedText style={styles.title}>Edit Staff Member</ThemedText>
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
                      setShouldDeleteImage(true);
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

          {/* Days Off Section */}
          <View style={styles.section}>
            <View style={styles.daysOffHeader}>
              <View>
                <ThemedText style={[styles.sectionTitle, { color: mainColor }]}>
                  Days Off
                </ThemedText>
                <ThemedText style={styles.sectionSubtitle}>
                  Manage vacation days, sick leave, and other unavailable dates
                </ThemedText>
              </View>
              <TouchableOpacity
                style={[styles.addDayOffButton, { backgroundColor: mainColor }]}
                onPress={() => setShowDatePicker(true)}
              >
                <Ionicons name="calendar-outline" size={18} color="#FFFFFF" />
                <ThemedText style={styles.addDayOffText}>
                  Add Day Off
                </ThemedText>
              </TouchableOpacity>
            </View>

            {(formData.daysOff || []).length > 0 ? (
              <View style={styles.daysOffList}>
                {(formData.daysOff || [])
                  .sort((a, b) => new Date(a.date) - new Date(b.date))
                  .map((dayOff, index) => (
                    <View key={index} style={styles.dayOffCard}>
                      <View style={styles.dayOffInfo}>
                        <ThemedText style={styles.dayOffDate}>
                          {moment(dayOff.date).format("dddd, MMMM D, YYYY")}
                        </ThemedText>
                        {dayOff.reason && (
                          <ThemedText style={styles.dayOffReason}>
                            {dayOff.reason}
                          </ThemedText>
                        )}
                        <ThemedText style={styles.dayOffAdded}>
                          Added: {moment(dayOff.addedAt).format("MMM D, YYYY")}
                        </ThemedText>
                      </View>
                      <TouchableOpacity
                        style={styles.removeDayOffButton}
                        onPress={() => removeDayOff(dayOff.date)}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={18}
                          color="#DC2626"
                        />
                      </TouchableOpacity>
                    </View>
                  ))}
              </View>
            ) : (
              <View style={styles.emptyDaysOff}>
                <ThemedText style={styles.emptyDaysOffText}>
                  No days off scheduled
                </ThemedText>
              </View>
            )}
          </View>

          {errors.submit && (
            <ThemedText style={styles.errorText}>{errors.submit}</ThemedText>
          )}
        </ScrollView>

        {/* Date Picker Modal */}
        {showDatePicker && (
          <Modal
            visible={showDatePicker}
            transparent={true}
            animationType="slide"
            onRequestClose={() => setShowDatePicker(false)}
          >
            <View style={styles.datePickerModalOverlay}>
              <View style={styles.datePickerModalContent}>
                <View style={styles.datePickerHeader}>
                  <TouchableOpacity
                    onPress={() => setShowDatePicker(false)}
                    style={styles.datePickerCancelButton}
                  >
                    <ThemedText style={styles.datePickerCancelText}>
                      Cancel
                    </ThemedText>
                  </TouchableOpacity>
                  <View style={styles.datePickerTitleContainer}>
                    <ThemedText style={styles.datePickerTitle}>
                      Select Date(s)
                    </ThemedText>
                    <ThemedText style={styles.datePickerInstruction}>
                      Tap once for single day, twice for range
                    </ThemedText>
                  </View>
                  <TouchableOpacity
                    onPress={() => {
                      if (selectedStartDate) {
                        const endDate = selectedEndDate || selectedStartDate;
                        setSelectedDateForReason({
                          start: selectedStartDate,
                          end: endDate,
                        });
                        setShowReasonModal(true);
                        setShowDatePicker(false);
                      }
                    }}
                    style={styles.datePickerConfirmButton}
                  >
                    <ThemedText
                      style={[
                        styles.datePickerConfirmText,
                        { color: mainColor },
                      ]}
                    >
                      Done
                    </ThemedText>
                  </TouchableOpacity>
                </View>
                <View style={styles.datePickerContainer}>
                  <View style={styles.customDatePicker}>
                    {/* Month Navigation */}
                    <View style={styles.monthNavigation}>
                      <TouchableOpacity
                        onPress={() => {
                          const prevMonth = moment(newDayOffDate).subtract(
                            1,
                            "month"
                          );
                          if (prevMonth.isSameOrAfter(moment(), "month")) {
                            setNewDayOffDate(prevMonth);
                          }
                        }}
                        style={styles.monthNavButton}
                      >
                        <Ionicons
                          name="chevron-back"
                          size={28}
                          color={mainColor}
                        />
                      </TouchableOpacity>

                      <ThemedText style={styles.monthTitle}>
                        {moment(newDayOffDate).format("MMMM YYYY")}
                      </ThemedText>

                      <TouchableOpacity
                        onPress={() => {
                          setNewDayOffDate(
                            moment(newDayOffDate).add(1, "month")
                          );
                        }}
                        style={styles.monthNavButton}
                      >
                        <Ionicons
                          name="chevron-forward"
                          size={28}
                          color={mainColor}
                        />
                      </TouchableOpacity>
                    </View>

                    {/* Calendar Grid */}
                    <View style={styles.calendarGrid}>
                      {/* Week days header */}
                      <View style={styles.weekDaysRow}>
                        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(
                          (day, index) => (
                            <ThemedText key={index} style={styles.weekDayText}>
                              {day}
                            </ThemedText>
                          )
                        )}
                      </View>

                      {/* Calendar days */}
                      {getCalendarDays().map((week, weekIndex) => (
                        <View key={weekIndex} style={styles.weekRow}>
                          {week.map((day, dayIndex) => {
                            const isToday =
                              day && moment(day).isSame(moment(), "day");
                            const isStartDate =
                              day &&
                              selectedStartDate &&
                              moment(day).isSame(selectedStartDate, "day");
                            const isEndDate =
                              day &&
                              selectedEndDate &&
                              moment(day).isSame(selectedEndDate, "day");
                            const isInRange =
                              day &&
                              selectedStartDate &&
                              selectedEndDate &&
                              moment(day).isBetween(
                                selectedStartDate,
                                selectedEndDate,
                                "day",
                                "[]"
                              );
                            const isPast =
                              day && moment(day).isBefore(moment(), "day");
                            const isCurrentMonth =
                              day && moment(day).isSame(newDayOffDate, "month");

                            return (
                              <TouchableOpacity
                                key={dayIndex}
                                style={[
                                  styles.dayButton,
                                  (isStartDate || isEndDate) && {
                                    backgroundColor: mainColor,
                                  },
                                  isInRange &&
                                    !isStartDate &&
                                    !isEndDate && {
                                      backgroundColor: `${mainColor}30`,
                                    },
                                  isToday &&
                                    !isStartDate &&
                                    !isEndDate &&
                                    !isInRange && {
                                      borderColor: mainColor,
                                      borderWidth: 1,
                                    },
                                  isPast && { opacity: 0.3 },
                                  !isCurrentMonth && { opacity: 0.3 },
                                ]}
                                onPress={() => {
                                  if (day && !isPast) {
                                    if (
                                      !selectedStartDate ||
                                      (selectedStartDate && selectedEndDate)
                                    ) {
                                      // Start new selection
                                      setSelectedStartDate(moment(day));
                                      setSelectedEndDate(null);
                                    } else if (
                                      selectedStartDate &&
                                      !selectedEndDate
                                    ) {
                                      // Complete selection
                                      if (
                                        moment(day).isSameOrAfter(
                                          selectedStartDate
                                        )
                                      ) {
                                        setSelectedEndDate(moment(day));
                                      } else {
                                        setSelectedEndDate(selectedStartDate);
                                        setSelectedStartDate(moment(day));
                                      }
                                    }
                                  }
                                }}
                                disabled={!day || isPast}
                              >
                                <ThemedText
                                  style={[
                                    styles.dayText,
                                    (isStartDate || isEndDate) && {
                                      color: "#FFFFFF",
                                      fontWeight: "600",
                                    },
                                    isInRange &&
                                      !isStartDate &&
                                      !isEndDate && {
                                        color: mainColor,
                                        fontWeight: "500",
                                      },
                                    !isCurrentMonth && { color: "#CED4DA" },
                                  ]}
                                >
                                  {day ? moment(day).format("D") : ""}
                                </ThemedText>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      ))}
                    </View>
                  </View>
                </View>
              </View>
            </View>
          </Modal>
        )}

        {/* Reason Input Modal */}
        <Modal
          visible={showReasonModal}
          transparent={true}
          animationType="slide"
          onRequestClose={handleCancelDayOff}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <ThemedText style={styles.modalTitle}>Add Day Off</ThemedText>
              <ThemedText style={styles.modalSubtitle}>
                {selectedDateForReason
                  ? selectedDateForReason.start &&
                    selectedDateForReason.end &&
                    !moment(selectedDateForReason.start).isSame(
                      selectedDateForReason.end,
                      "day"
                    )
                    ? `${moment(selectedDateForReason.start).format(
                        "MMM D"
                      )} - ${moment(selectedDateForReason.end).format(
                        "MMM D, YYYY"
                      )}`
                    : moment(selectedDateForReason.start).format(
                        "dddd, MMMM D, YYYY"
                      )
                  : ""}
              </ThemedText>

              <ThemedInput
                label="Reason (Optional)"
                value={dayOffReason}
                onChangeText={setDayOffReason}
                placeholder="e.g., Vacation, Sick leave, Personal day"
                multiline={true}
                style={styles.reasonInput}
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={handleCancelDayOff}
                >
                  <ThemedText style={styles.cancelButtonText}>
                    Cancel
                  </ThemedText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.modalButton,
                    styles.confirmButton,
                    { backgroundColor: mainColor },
                  ]}
                  onPress={handleAddDayOff}
                >
                  <ThemedText style={styles.confirmButtonText}>
                    Add Day Off
                  </ThemedText>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <View style={styles.footer}>
          <ThemedButton
            title={saving ? "Saving..." : "Update Staff Member"}
            onPress={handleSubmit}
            disabled={saving}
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
  // Days Off Styles
  daysOffHeader: {
    flexDirection: "column",
    alignItems: "center",
    marginBottom: 16,
    gap: 16,
  },
  addDayOffButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
    minHeight: 44, // Ensure minimum touch target
  },
  addDayOffText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "500",
  },
  daysOffList: {
    gap: 12,
  },
  dayOffCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FEF2F2",
    borderRadius: 8,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: "#DC2626",
  },
  dayOffInfo: {
    flex: 1,
  },
  dayOffDate: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  dayOffReason: {
    fontSize: 14,
    color: "#DC2626",
    marginBottom: 4,
  },
  dayOffAdded: {
    fontSize: 12,
    color: "#6B7280",
  },
  removeDayOffButton: {
    padding: 8,
    minHeight: 44, // Ensure minimum touch target
  },
  emptyDaysOff: {
    backgroundColor: "#F8F9FA",
    borderRadius: 8,
    padding: 20,
    alignItems: "center",
  },
  emptyDaysOffText: {
    fontSize: 14,
    color: "#9CA3AF",
    fontStyle: "italic",
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 24,
    width: "100%",
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#000",
    textAlign: "center",
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 16,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 20,
  },
  reasonInput: {
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
  },
  cancelButton: {
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#D1D5DB",
  },
  confirmButton: {
    // backgroundColor will be set dynamically to mainColor
  },
  cancelButtonText: {
    color: "#6B7280",
    fontSize: 16,
    fontWeight: "500",
  },
  confirmButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "500",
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
  datePickerModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  datePickerModalContent: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    paddingTop: 20,
    width: "95%",
    maxWidth: 360,
    height: 420,
    maxHeight: "75%",
  },
  datePickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E9ECEF",
    height: 70,
  },
  datePickerCancelButton: {
    padding: 8,
    minWidth: 60,
  },
  datePickerCancelText: {
    color: "#6B7280",
    fontSize: 16,
    fontWeight: "500",
  },
  datePickerTitleContainer: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 8,
  },
  datePickerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
    textAlign: "center",
    marginBottom: 4,
  },
  datePickerInstruction: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "center",
    marginTop: 2,
  },
  datePickerConfirmButton: {
    padding: 8,
    minWidth: 60,
  },
  datePickerConfirmText: {
    fontSize: 16,
    fontWeight: "500",
  },
  datePickerContainer: {
    height: 320,
    overflow: "hidden",
  },
  customDatePicker: {
    height: 320,
    overflow: "hidden",
  },
  monthNavigation: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E9ECEF",
    marginBottom: 12,
    height: 50,
  },
  monthNavButton: {
    padding: 10,
    borderRadius: 8,
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  monthTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#000",
    flex: 1,
    textAlign: "center",
  },
  calendarGrid: {
    height: 240,
    paddingHorizontal: 4,
  },
  weekDaysRow: {
    flexDirection: "row",
    marginBottom: 4,
    paddingHorizontal: 2,
    height: 24,
  },
  weekDayText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#6B7280",
    textAlign: "center",
    flex: 1,
    paddingVertical: 4,
  },
  weekRow: {
    flexDirection: "row",
    marginBottom: 2,
    paddingHorizontal: 2,
    height: 36,
  },
  dayButton: {
    flex: 1,
    height: 34,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 1,
  },
  dayText: {
    fontSize: 12,
    color: "#000",
    textAlign: "center",
    fontWeight: "400",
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
