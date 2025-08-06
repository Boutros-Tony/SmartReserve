/**
 * Dynamic asset management system that reads from environment variables
 * This allows easy customization of logos and icons for different hair dresser businesses
 */

// Helper function to get asset path from environment variables with fallback
const getAssetPath = (envVar: string, fallback: string): any => {
  const path = process.env[envVar] || fallback;
  try {
    // Dynamic require for assets based on environment variables
    return require(`../assets/${path}`);
  } catch (error) {
    console.warn(`Asset not found at path: ${path}, using fallback`);
    return require(`../assets/${fallback}`);
  }
};

// Get asset paths from environment variables
const getAssetPaths = () => ({
  logo: process.env.EXPO_PUBLIC_LOGO_PATH || "images/logo-white.png",
  icon: process.env.EXPO_PUBLIC_ICON_PATH || "images/light-ios-icon.png",
  androidIcon: process.env.EXPO_PUBLIC_ANDROID_ICON_PATH || "icons/android-icon.png",
  splashIcon: process.env.EXPO_PUBLIC_SPLASH_ICON_PATH || "images/splash-screen-icon.png",
  notificationIcon: process.env.EXPO_PUBLIC_NOTIFICATION_ICON_PATH || "images/notification-icon.png",
});

export const Assets = {
  // Dynamic assets based on environment variables
  logo: getAssetPath("EXPO_PUBLIC_LOGO_PATH", "images/logo-white.png"),
  logoBlack: getAssetPath("EXPO_PUBLIC_LOGO_PATH", "images/logo-black.png"),
  icon: getAssetPath("EXPO_PUBLIC_ICON_PATH", "images/light-ios-icon.png"),
  
  // Static assets that don't change per business
  slides: {
    slide1: require("../assets/images/slide-1.png"),
    slide2: require("../assets/images/slide-2.png"),
    slide3: require("../assets/images/slide-3.png"),
    slide4: require("../assets/images/slide-4.png"),
    slide5: require("../assets/images/slide-5.png"),
  },
  
  styling: {
    styling1: require("../assets/images/styling-1.webp"),
    styling2: require("../assets/images/styling-2.webp"),
  },
  
  icons: {
    calendar: require("../assets/images/calendar-icon.png"),
    confirmation: require("../assets/images/confirmation-icon.png"),
    sundayFunday: require("../assets/images/sunday-funday.png"),
  },
};

// Export asset paths for use in configuration scripts
export const AssetPaths = getAssetPaths();

// Business name from environment variables
export const BusinessConfig = {
  name: process.env.EXPO_PUBLIC_BUSINESS_NAME || "Smart Reserve",
  displayName: process.env.EXPO_PUBLIC_APP_DISPLAY_NAME || "Smart Reserve",
  slug: process.env.EXPO_PUBLIC_APP_SLUG || "smart-reserve",
  scheme: process.env.EXPO_PUBLIC_APP_SCHEME || "smartreserve",
};