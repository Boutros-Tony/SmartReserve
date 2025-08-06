# Smart Reserve - Configurable Hair Dresser Booking App

Smart Reserve is a configurable version of the hair dresser booking application that can be easily customized for different businesses through environment variables.

## 🎯 Purpose

This system allows you to:
- Clone the app for multiple hair dresser businesses
- Customize branding (colors, logos, app name) through environment variables
- Configure Firebase connections for different projects
- Set up app store configurations without code changes
- Deploy to different app stores with unique bundle identifiers

## 🚀 Quick Setup

### 1. Environment Configuration

Copy the template file and configure for your business:

```bash
cp .env.template .env
```

Edit `.env` with your business details:

```bash
# Business Branding
EXPO_PUBLIC_BUSINESS_NAME="Your Salon Name"
EXPO_PUBLIC_APP_DISPLAY_NAME="Your Salon App"
EXPO_PUBLIC_APP_SLUG="your-salon-app"
EXPO_PUBLIC_APP_SCHEME="yoursalonapp"

# App Store Configuration
EXPO_PUBLIC_BUNDLE_IDENTIFIER="com.yoursalon.app"
EXPO_PUBLIC_APPLE_ID="your-apple-id@email.com"
EXPO_PUBLIC_ASC_APP_ID="your-app-store-connect-id"

# Color Scheme
EXPO_PUBLIC_PRIMARY_COLOR="#YOUR_PRIMARY_COLOR"
EXPO_PUBLIC_SECONDARY_COLOR="#YOUR_SECONDARY_COLOR"
EXPO_PUBLIC_LIGHT_COLOR="#YOUR_LIGHT_COLOR"
EXPO_PUBLIC_ACCENT_COLOR="#YOUR_ACCENT_COLOR"
EXPO_PUBLIC_SPLASH_BACKGROUND="#YOUR_SPLASH_COLOR"

# Firebase Configuration
EXPO_PUBLIC_FIREBASE_API_KEY=your-firebase-api-key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
# ... (add all Firebase config variables)
```

### 2. Asset Customization

Replace the following assets with your business branding:

- `assets/images/logo-white.png` - Main logo (white version)
- `assets/images/logo-black.png` - Main logo (black version)
- `assets/images/light-ios-icon.png` - iOS app icon
- `assets/icons/android-icon.png` - Android app icon
- `assets/images/splash-screen-icon.png` - Splash screen logo
- `assets/images/notification-icon.png` - Notification icon

### 3. Firebase Setup

1. Create a new Firebase project for your business
2. Download `google-services.json` (Android) and `GoogleService-Info.plist` (iOS)
3. Replace the existing files in the project root
4. Update your `.env` file with the new Firebase configuration

### 4. Generate Configuration

Run the configuration script to generate all necessary config files:

```bash
npm run config
```

This will:
- Generate `app.json` with your business configuration
- Generate `eas.json` with your app store settings
- Update `.firebaserc` with your Firebase project
- Validate your environment variables

## 📱 Available Scripts

```bash
# Generate configuration files
npm run config

# Start development server
npm start

# Generate config and run on iOS
npm run ios

# Generate config and run on Android  
npm run android

# Generate config and run on web
npm run web

# Run configuration script for new business
node scripts/configure-business.js
```

## 🎨 Customization Options

### Colors

All colors are configurable through environment variables:

- `EXPO_PUBLIC_PRIMARY_COLOR` - Main brand color
- `EXPO_PUBLIC_SECONDARY_COLOR` - Secondary brand color  
- `EXPO_PUBLIC_LIGHT_COLOR` - Light accent color
- `EXPO_PUBLIC_ACCENT_COLOR` - Accent/tint color
- `EXPO_PUBLIC_SPLASH_BACKGROUND` - Splash screen background

### Assets

Asset paths are configurable through environment variables:

- `EXPO_PUBLIC_LOGO_PATH` - Main logo path
- `EXPO_PUBLIC_ICON_PATH` - App icon path
- `EXPO_PUBLIC_ANDROID_ICON_PATH` - Android icon path
- `EXPO_PUBLIC_SPLASH_ICON_PATH` - Splash screen icon path
- `EXPO_PUBLIC_NOTIFICATION_ICON_PATH` - Notification icon path

### App Store Configuration

- `EXPO_PUBLIC_BUNDLE_IDENTIFIER` - Unique bundle identifier
- `EXPO_PUBLIC_APPLE_ID` - Apple ID for App Store Connect
- `EXPO_PUBLIC_ASC_APP_ID` - App Store Connect app ID
- `EXPO_PUBLIC_EAS_PROJECT_ID` - EAS project ID
- `EXPO_PUBLIC_EAS_OWNER` - EAS account owner

## 🔧 Technical Details

### Dynamic Configuration System

The app uses a dynamic configuration system that:

1. **Colors**: `constants/Colors.ts` reads colors from environment variables
2. **Assets**: `constants/Assets.ts` manages dynamic asset loading
3. **App Config**: `scripts/generate-app-config.js` generates `app.json`
4. **EAS Config**: `scripts/generate-eas-config.js` generates `eas.json`
5. **Business Config**: `scripts/configure-business.js` orchestrates everything

### File Structure

```
smart-reserve/
├── constants/
│   ├── Colors.ts          # Dynamic color system
│   └── Assets.ts          # Dynamic asset management
├── scripts/
│   ├── generate-app-config.js     # App.json generator
│   ├── generate-eas-config.js     # EAS.json generator
│   └── configure-business.js      # Main configuration script
├── .env.template          # Environment variable template
├── .env                   # Your business configuration
└── README-SMART-RESERVE.md # This documentation
```

## 🚀 Deployment

### For Development

1. Configure your `.env` file
2. Run `npm run config` to generate configurations
3. Run `npm start` to start development server

### For Production

1. Ensure all environment variables are set
2. Replace Firebase configuration files
3. Replace assets with your branding
4. Run `npm run config` to generate final configurations
5. Build with EAS: `npx eas build --platform all`

## 🔒 Security Notes

- Never commit `.env` files to version control
- Keep Firebase configuration files secure
- Use different Firebase projects for different businesses
- Each business should have unique bundle identifiers

## 📞 Support

This system allows you to easily create multiple branded versions of the hair dresser booking app. Each clone can be independently configured and deployed to app stores.

For technical support, refer to the original project documentation or contact the development team.