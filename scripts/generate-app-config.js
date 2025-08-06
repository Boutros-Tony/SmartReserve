#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config();

// Helper function to get environment variable with fallback
const getEnvVar = (key, fallback) => process.env[key] || fallback;

// Generate dynamic app.json configuration
const generateAppConfig = () => {
  const config = {
    expo: {
      name: getEnvVar("EXPO_PUBLIC_APP_DISPLAY_NAME", "Smart Reserve"),
      slug: getEnvVar("EXPO_PUBLIC_APP_SLUG", "smart-reserve"),
      version: "1.1.2",
      orientation: "portrait",
      icon: `./assets/${getEnvVar("EXPO_PUBLIC_ICON_PATH", "images/light-ios-icon.png")}`,
      scheme: getEnvVar("EXPO_PUBLIC_APP_SCHEME", "smartreserve"),
      userInterfaceStyle: "automatic",
      newArchEnabled: true,
      splash: {
        image: `./assets/${getEnvVar("EXPO_PUBLIC_SPLASH_ICON_PATH", "images/splash-screen-icon.png")}`,
        resizeMode: "contain",
        backgroundColor: getEnvVar("EXPO_PUBLIC_SPLASH_BACKGROUND", "#FFFAE5")
      },
      updates: {
        fallbackToCacheTimeout: 0,
        url: `https://u.expo.dev/${getEnvVar("EXPO_PUBLIC_EAS_PROJECT_ID", "a93372c3-fc5f-4cc2-a87c-c0c8c3b456f2")}`,
        enabled: true,
        checkAutomatically: "ON_LOAD"
      },
      extra: {
        eas: {
          projectId: getEnvVar("EXPO_PUBLIC_EAS_PROJECT_ID", "a93372c3-fc5f-4cc2-a87c-c0c8c3b456f2")
        },
        router: {
          origin: false
        }
      },
      ios: {
        supportsTablet: false,
        bundleIdentifier: getEnvVar("EXPO_PUBLIC_BUNDLE_IDENTIFIER", "com.smartreserve.app"),
        buildNumber: "12",
        icon: `./assets/${getEnvVar("EXPO_PUBLIC_ICON_PATH", "images/light-ios-icon.png")}`,
        googleServicesFile: "./GoogleService-Info.plist",
        infoPlist: {
          UIBackgroundModes: ["remote-notification", "remote-notification"],
          NSPhotoLibraryUsageDescription: "This app uses the photo library to let you choose product images",
          NSCameraUsageDescription: "This app uses the camera to let you take product photos",
          ITSAppUsesNonExemptEncryption: false,
          LSApplicationQueriesSchemes: [
            "whatsapp",
            "sms",
            "mailto",
            "tel",
            "whatsapp",
            "sms",
            "mailto",
            "tel"
          ]
        }
      },
      android: {
        adaptiveIcon: {
          foregroundImage: `./assets/${getEnvVar("EXPO_PUBLIC_ANDROID_ICON_PATH", "icons/android-icon.png")}`,
          backgroundColor: getEnvVar("EXPO_PUBLIC_SPLASH_BACKGROUND", "#FFFAE5")
        },
        icon: `./assets/${getEnvVar("EXPO_PUBLIC_ANDROID_ICON_PATH", "icons/android-icon.png")}`,
        notification: {
          icon: `./assets/${getEnvVar("EXPO_PUBLIC_NOTIFICATION_ICON_PATH", "images/notification-icon.png")}`,
          color: getEnvVar("EXPO_PUBLIC_SPLASH_BACKGROUND", "#FFFAE5")
        },
        package: getEnvVar("EXPO_PUBLIC_BUNDLE_IDENTIFIER", "com.smartreserve.app"),
        versionCode: 12,
        googleServicesFile: "./google-services.json",
        permissions: [
          "android.permission.CAMERA",
          "android.permission.READ_EXTERNAL_STORAGE",
          "android.permission.WRITE_EXTERNAL_STORAGE",
          "android.permission.RECEIVE_BOOT_COMPLETED",
          "android.permission.VIBRATE",
          "android.permission.WAKE_LOCK",
          "android.permission.RECORD_AUDIO",
          "android.permission.CAMERA",
          "android.permission.READ_EXTERNAL_STORAGE",
          "android.permission.WRITE_EXTERNAL_STORAGE",
          "android.permission.RECEIVE_BOOT_COMPLETED",
          "android.permission.VIBRATE",
          "android.permission.WAKE_LOCK",
          "android.permission.RECORD_AUDIO"
        ]
      },
      web: {
        bundler: "metro",
        output: "static",
        favicon: `./assets/${getEnvVar("EXPO_PUBLIC_ICON_PATH", "images/tinted-ios-icon.png")}`
      },
      plugins: [
        "expo-router",
        "expo-updates",
        [
          "expo-splash-screen",
          {
            image: `./assets/${getEnvVar("EXPO_PUBLIC_SPLASH_ICON_PATH", "icons/splashscreen-icon.png")}`,
            resizeMode: "contain",
            backgroundColor: getEnvVar("EXPO_PUBLIC_SPLASH_BACKGROUND", "#FFFAE5"),
            imageWidth: 200
          }
        ],
        [
          "expo-font",
          {
            fonts: [
              "./assets/fonts/SpaceMonoRegular.ttf",
              "./assets/fonts/RobotoCondensed-Black.ttf"
            ]
          }
        ],
        [
          "expo-notifications",
          {
            icon: `./assets/${getEnvVar("EXPO_PUBLIC_NOTIFICATION_ICON_PATH", "images/notification-icon.png")}`,
            color: getEnvVar("EXPO_PUBLIC_SPLASH_BACKGROUND", "#FFFAE5")
          }
        ],
        [
          "expo-image-picker",
          {
            photosPermission: "This app uses the photo library to let you choose product images.",
            cameraPermission: "This app uses the camera to let you take product photos."
          }
        ],
        "expo-av"
      ],
      experiments: {
        typedRoutes: true
      },
      assetBundlePatterns: ["**/*", "assets/fonts/*"],
      owner: getEnvVar("EXPO_PUBLIC_EAS_OWNER", "boutrostony"),
      runtimeVersion: "1.1.2"
    }
  };

  return config;
};

// Write the configuration to app.json
const writeAppConfig = () => {
  const config = generateAppConfig();
  const configPath = path.join(__dirname, '..', 'app.json');
  
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  console.log('✅ app.json generated successfully with environment variables');
};

// Run if called directly
if (require.main === module) {
  writeAppConfig();
}

module.exports = { generateAppConfig, writeAppConfig };