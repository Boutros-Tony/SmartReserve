# Smart Reserve - Deployment Guide for Hair Dresser Businesses

This guide will walk you through deploying Smart Reserve for your hair dresser business.

## 🎯 Overview

Smart Reserve is a configurable hair dresser booking app that can be easily customized for different businesses through environment variables. You can change:

- Business name and branding
- Colors and logo
- Firebase backend connection
- App store settings
- Bundle identifiers

## 📋 Prerequisites

Before starting, ensure you have:

- [ ] Node.js installed (v16 or higher)
- [ ] Expo CLI installed (`npm install -g @expo/cli`)
- [ ] EAS CLI installed (`npm install -g eas-cli`)
- [ ] Firebase project created
- [ ] Apple Developer Account (for iOS)
- [ ] Google Play Console Account (for Android)

## 🚀 Step-by-Step Setup

### Step 1: Clone and Setup

```bash
# Clone the Smart Reserve project
git clone [your-smart-reserve-repo]
cd smart-reserve

# Install dependencies
npm install

# Quick setup for your business
./scripts/new-business-setup.sh "Your Salon Name"
```

### Step 2: Configure Environment Variables

Edit the `.env` file created in Step 1:

```bash
# Edit with your preferred editor
nano .env
```

**Required configurations:**

1. **Business Branding**
   ```env
   EXPO_PUBLIC_BUSINESS_NAME="Your Salon Name"
   EXPO_PUBLIC_APP_DISPLAY_NAME="Your Salon App"
   EXPO_PUBLIC_APP_SLUG="your-salon-app"
   EXPO_PUBLIC_BUNDLE_IDENTIFIER="com.yoursalon.app"
   ```

2. **Firebase Configuration**
   - Create a new Firebase project at https://console.firebase.google.com
   - Enable Authentication, Realtime Database, Storage, and Functions
   - Copy your config values to `.env`:
   ```env
   EXPO_PUBLIC_FIREBASE_API_KEY=your-api-key
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
   # ... other Firebase config
   ```

3. **Color Scheme**
   ```env
   EXPO_PUBLIC_PRIMARY_COLOR="#YOUR_PRIMARY_COLOR"
   EXPO_PUBLIC_SECONDARY_COLOR="#YOUR_SECONDARY_COLOR"
   EXPO_PUBLIC_ACCENT_COLOR="#YOUR_ACCENT_COLOR"
   ```

### Step 3: Replace Assets

Replace these files with your business branding:

```bash
# Main logos
assets/images/logo-white.png      # White version of your logo
assets/images/logo-black.png      # Black version of your logo

# App icons
assets/images/light-ios-icon.png  # iOS app icon (1024x1024)
assets/icons/android-icon.png     # Android app icon (512x512)

# Splash and notification icons
assets/images/splash-screen-icon.png
assets/images/notification-icon.png
```

### Step 4: Firebase Configuration Files

Download and replace Firebase configuration files:

1. **Android**: Download `google-services.json` from Firebase Console
2. **iOS**: Download `GoogleService-Info.plist` from Firebase Console
3. Replace the existing files in the project root

### Step 5: Generate Configuration

Run the configuration script to generate all config files:

```bash
npm run setup-business
```

This will:
- ✅ Generate `app.json` with your business settings
- ✅ Generate `eas.json` with app store configurations
- ✅ Update `.firebaserc` with your Firebase project
- ✅ Validate all environment variables

### Step 6: Test Locally

```bash
# Start development server
npm start

# Test on specific platforms
npm run ios     # iOS simulator
npm run android # Android emulator
npm run web     # Web browser
```

## 📱 App Store Deployment

### iOS App Store

1. **Setup EAS**
   ```bash
   eas login
   eas build:configure
   ```

2. **Update App Store Connect Info**
   ```env
   EXPO_PUBLIC_APPLE_ID="your-apple-id@email.com"
   EXPO_PUBLIC_ASC_APP_ID="your-app-store-connect-app-id"
   ```

3. **Build for iOS**
   ```bash
   npm run setup-business  # Regenerate config
   eas build --platform ios --profile production
   ```

4. **Submit to App Store**
   ```bash
   eas submit --platform ios
   ```

### Google Play Store

1. **Build for Android**
   ```bash
   npm run setup-business  # Regenerate config
   eas build --platform android --profile production
   ```

2. **Submit to Play Store**
   ```bash
   eas submit --platform android
   ```

## 🔧 Advanced Configuration

### Custom Colors

You can customize the entire color scheme:

```env
EXPO_PUBLIC_PRIMARY_COLOR="#8B4513"      # Brown
EXPO_PUBLIC_SECONDARY_COLOR="#DEB887"    # Burlywood  
EXPO_PUBLIC_LIGHT_COLOR="#F5F5DC"        # Beige
EXPO_PUBLIC_ACCENT_COLOR="#FF6347"       # Tomato
EXPO_PUBLIC_SPLASH_BACKGROUND="#FFF8DC"  # Cornsilk
```

### Asset Paths

If you organize assets differently:

```env
EXPO_PUBLIC_LOGO_PATH="branding/my-logo.png"
EXPO_PUBLIC_ICON_PATH="icons/my-app-icon.png"
```

### Multiple Environments

Create different `.env` files:
- `.env.development`
- `.env.staging`
- `.env.production`

## 🚨 Common Issues

### Issue: "Firebase project not found"
- **Solution**: Ensure `EXPO_PUBLIC_FIREBASE_PROJECT_ID` matches your Firebase project ID exactly

### Issue: "Bundle identifier already exists"
- **Solution**: Use a unique bundle identifier like `com.yourbusiness.salonapp`

### Issue: "Assets not found"
- **Solution**: Ensure asset paths in `.env` match actual file locations

### Issue: "Build fails with configuration errors"
- **Solution**: Run `npm run setup-business` to regenerate all config files

## 📞 Support Checklist

Before deployment, verify:

- [ ] `.env` file is properly configured
- [ ] Firebase project is set up with all required services
- [ ] All assets are replaced with your branding
- [ ] `google-services.json` and `GoogleService-Info.plist` are updated
- [ ] App builds successfully locally (`npm start`)
- [ ] Configuration generates without errors (`npm run setup-business`)
- [ ] Bundle identifier is unique
- [ ] App Store Connect / Play Console accounts are ready

## 🎉 Success!

Once deployed, your customers will have a fully branded hair dresser booking app with:

- ✨ Your business name and colors
- 📱 Your logo and branding
- 🔥 Your Firebase backend
- 📊 Independent user data and bookings
- 🏪 Separate app store presence

Each business gets a completely independent app while sharing the same proven codebase!