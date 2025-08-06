import { ref, set } from "firebase/database";
import { database } from "./firebase";

const staffData = {
  1: {
    id: "1",
    name: "Salah Salameh",
    role: "Senior Stylist",
    experience: "10+ years",
    workingHours: {
      monday: { start: "09:00", end: "17:00" },
      tuesday: { start: "09:00", end: "17:00" },
      wednesday: { start: "09:00", end: "17:00" },
      thursday: { start: "09:00", end: "17:00" },
      friday: { start: "09:00", end: "17:00" },
      saturday: { start: "10:00", end: "15:00" },
    },
    breaks: {
      monday: [{ start: "12:00", end: "13:00" }],
      tuesday: [{ start: "12:00", end: "13:00" }],
      wednesday: [{ start: "12:00", end: "13:00" }],
      thursday: [{ start: "12:00", end: "13:00" }],
      friday: [{ start: "12:00", end: "13:00" }],
      saturday: [{ start: "12:30", end: "13:00" }],
    },
  },
  2: {
    id: "2",
    name: "John Doe",
    role: "Stylist",
    experience: "5+ years",
    workingHours: {
      monday: { start: "09:00", end: "17:00" },
      tuesday: { start: "09:00", end: "17:00" },
      wednesday: { start: "09:00", end: "17:00" },
      thursday: { start: "09:00", end: "17:00" },
      friday: { start: "09:00", end: "17:00" },
    },
    breaks: {
      monday: [{ start: "13:00", end: "14:00" }],
      tuesday: [{ start: "13:00", end: "14:00" }],
      wednesday: [{ start: "13:00", end: "14:00" }],
      thursday: [{ start: "13:00", end: "14:00" }],
      friday: [{ start: "13:00", end: "14:00" }],
    },
  },
};

export const initializeStaffData = async () => {
  try {
    const staffRef = ref(database, "staff");
    await set(staffRef, staffData);
    console.log("Staff data initialized successfully");
  } catch (error) {
    console.error("Error initializing staff data:", error);
  }
};
