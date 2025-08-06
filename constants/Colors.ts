/**
 * Dynamic color system that reads from environment variables
 * This allows easy customization for different hair dresser businesses
 */

// Get colors from environment variables with fallback defaults
const getEnvColor = (envVar: string, fallback: string): string => {
  return process.env[envVar] || fallback;
};

const tintColorLight = getEnvColor("EXPO_PUBLIC_ACCENT_COLOR", "#0a7ea4");
const tintColorDark = "#fff";
const mainColor = getEnvColor("EXPO_PUBLIC_PRIMARY_COLOR", "#96897B");
const mediumColor = getEnvColor("EXPO_PUBLIC_SECONDARY_COLOR", "#C2BAB2");
const lightColor = getEnvColor("EXPO_PUBLIC_LIGHT_COLOR", "#EDEBE8");

export const Colors = {
  light: {
    text: "#11181C",
    background: "#fff",
    tint: tintColorLight,
    icon: "#687076",
    tabIconDefault: "#687076",
    tabIconSelected: tintColorLight,
    mainColor: mainColor,
    mediumColor: mediumColor,
    lightColor: lightColor,
    border: "#e1e1e1",
    cardBackground: "#f9f9f9",
    placeholder: "#999",
  },
  dark: {
    text: "#11181C",
    background: "#fff",
    tint: tintColorLight,
    icon: "#687076",
    tabIconDefault: "#687076",
    tabIconSelected: tintColorLight,
    mainColor: mainColor,
    mediumColor: mediumColor,
    lightColor: lightColor,
    border: "#e1e1e1",
    cardBackground: "#f9f9f9",
    placeholder: "#999",
  },
};

// Export individual colors for easy access
export const BrandColors = {
  primary: mainColor,
  secondary: mediumColor,
  light: lightColor,
  accent: tintColorLight,
  splash: getEnvColor("EXPO_PUBLIC_SPLASH_BACKGROUND", "#FFFAE5"),
};
