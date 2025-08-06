import AsyncStorage from "@react-native-async-storage/async-storage";

const ONBOARDING_COMPLETED_KEY = "onboarding_completed";

export const setOnboardingCompleted = async () => {
  try {
    await AsyncStorage.setItem(ONBOARDING_COMPLETED_KEY, "true");
    return true;
  } catch (error) {
    console.error("Error saving onboarding state:", error);
    return false;
  }
};

export const getOnboardingCompleted = async () => {
  try {
    const value = await AsyncStorage.getItem(ONBOARDING_COMPLETED_KEY);
    return value === "true";
  } catch (error) {
    console.error("Error reading onboarding state:", error);
    return false;
  }
};

export const clearOnboardingCompleted = async () => {
  try {
    await AsyncStorage.removeItem(ONBOARDING_COMPLETED_KEY);
    return true;
  } catch (error) {
    console.error("Error clearing onboarding state:", error);
    return false;
  }
};
