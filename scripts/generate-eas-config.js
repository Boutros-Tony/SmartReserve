#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config();

// Helper function to get environment variable with fallback
const getEnvVar = (key, fallback) => process.env[key] || fallback;

// Generate dynamic EAS configuration
const generateEasConfig = () => {
  const config = {
    cli: {
      version: ">= 3.13.3",
      appVersionSource: "remote"
    },
    build: {
      development: {
        developmentClient: true,
        distribution: "internal",
        android: {
          buildType: "apk"
        },
        channel: "development"
      },
      "development-simulator": {
        developmentClient: true,
        distribution: "internal",
        ios: {
          simulator: true
        },
        channel: "development-simulator"
      },
      preview: {
        distribution: "internal",
        channel: "preview"
      },
      production: {
        autoIncrement: true,
        ios: {
          resourceClass: "m-medium"
        },
        android: {
          resourceClass: "medium"
        },
        channel: "production"
      }
    },
    submit: {
      production: {
        ios: {
          appleId: getEnvVar("EXPO_PUBLIC_APPLE_ID", "info@smartreserve.com"),
          ascAppId: getEnvVar("EXPO_PUBLIC_ASC_APP_ID", "your-app-store-connect-id")
        }
      }
    }
  };

  return config;
};

// Write the configuration to eas.json
const writeEasConfig = () => {
  const config = generateEasConfig();
  const configPath = path.join(__dirname, '..', 'eas.json');
  
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  console.log('✅ eas.json generated successfully with environment variables');
};

// Run if called directly
if (require.main === module) {
  writeEasConfig();
}

module.exports = { generateEasConfig, writeEasConfig };