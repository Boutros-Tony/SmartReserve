#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { generateAppConfig, writeAppConfig } = require('./generate-app-config');
const { generateEasConfig, writeEasConfig } = require('./generate-eas-config');

// Load environment variables
require('dotenv').config();

console.log('🚀 Smart Reserve Business Configuration');
console.log('=====================================');

// Validate required environment variables
const requiredEnvVars = [
  'EXPO_PUBLIC_BUSINESS_NAME',
  'EXPO_PUBLIC_APP_DISPLAY_NAME',
  'EXPO_PUBLIC_BUNDLE_IDENTIFIER',
  'EXPO_PUBLIC_FIREBASE_API_KEY',
  'EXPO_PUBLIC_FIREBASE_PROJECT_ID',
];

const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
  console.error('❌ Missing required environment variables:');
  missingVars.forEach(varName => console.error(`   - ${varName}`));
  console.error('\n💡 Please check your .env file and ensure all required variables are set.');
  console.error('   You can use .env.template as a reference.');
  process.exit(1);
}

// Generate configurations
console.log('📝 Generating app.json...');
writeAppConfig();

console.log('📝 Generating eas.json...');
writeEasConfig();

// Update .firebaserc with new project ID
const firebaseRcPath = path.join(__dirname, '..', '.firebaserc');
const firebaseRc = {
  projects: {
    default: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID
  }
};

fs.writeFileSync(firebaseRcPath, JSON.stringify(firebaseRc, null, 2));
console.log('📝 Updated .firebaserc with new project ID');

// Display configuration summary
console.log('\n✅ Configuration completed successfully!');
console.log('\n📋 Business Configuration Summary:');
console.log(`   Business Name: ${process.env.EXPO_PUBLIC_BUSINESS_NAME}`);
console.log(`   App Display Name: ${process.env.EXPO_PUBLIC_APP_DISPLAY_NAME}`);
console.log(`   Bundle ID: ${process.env.EXPO_PUBLIC_BUNDLE_IDENTIFIER}`);
console.log(`   Firebase Project: ${process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID}`);
console.log(`   Primary Color: ${process.env.EXPO_PUBLIC_PRIMARY_COLOR || '#96897B'}`);

console.log('\n🎨 Asset Configuration:');
console.log(`   Logo: assets/${process.env.EXPO_PUBLIC_LOGO_PATH || 'images/logo-white.png'}`);
console.log(`   App Icon: assets/${process.env.EXPO_PUBLIC_ICON_PATH || 'images/light-ios-icon.png'}`);
console.log(`   Android Icon: assets/${process.env.EXPO_PUBLIC_ANDROID_ICON_PATH || 'icons/android-icon.png'}`);

console.log('\n📱 Next Steps:');
console.log('   1. Replace assets in the assets/ directory with your business branding');
console.log('   2. Update Firebase configuration files (google-services.json, GoogleService-Info.plist)');
console.log('   3. Test the app: npm run start');
console.log('   4. Build for production: npx expo build');
console.log('\n🎉 Your Smart Reserve app is ready for customization!');