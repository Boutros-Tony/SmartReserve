#!/bin/bash

# Smart Reserve - New Business Setup Script
# This script helps set up a new hair dresser business quickly

echo "🚀 Smart Reserve - New Business Setup"
echo "======================================"

# Check if business name is provided
if [ -z "$1" ]; then
    echo "❌ Please provide a business name"
    echo "Usage: ./scripts/new-business-setup.sh \"Your Business Name\""
    exit 1
fi

BUSINESS_NAME="$1"
BUSINESS_SLUG=$(echo "$BUSINESS_NAME" | tr '[:upper:]' '[:lower:]' | sed 's/ /-/g' | sed 's/[^a-z0-9-]//g')
BUNDLE_ID="com.${BUSINESS_SLUG}.app"

echo "📝 Setting up for business: $BUSINESS_NAME"
echo "   Slug: $BUSINESS_SLUG"
echo "   Bundle ID: $BUNDLE_ID"
echo ""

# Check if .env already exists
if [ -f ".env" ]; then
    echo "⚠️  .env file already exists. Creating backup..."
    cp .env .env.backup.$(date +%s)
fi

# Copy template and create basic .env
echo "📋 Creating .env file from template..."
cp .env.template .env

# Update .env with basic business info
sed -i.bak "s/Smart Reserve/$BUSINESS_NAME/g" .env
sed -i.bak "s/smart-reserve/$BUSINESS_SLUG/g" .env
sed -i.bak "s/smartreserve/${BUSINESS_SLUG//[-]/}/g" .env
sed -i.bak "s/com.smartreserve.app/$BUNDLE_ID/g" .env
rm .env.bak

echo "✅ Basic configuration created!"
echo ""
echo "🔧 Next steps:"
echo "   1. Edit .env file with your Firebase configuration"
echo "   2. Replace Firebase config files:"
echo "      - google-services.json (Android)"
echo "      - GoogleService-Info.plist (iOS)"
echo "   3. Replace assets in assets/ directory with your branding"
echo "   4. Run: npm run setup-business"
echo "   5. Test: npm start"
echo ""
echo "📁 Important files to customize:"
echo "   - .env (Firebase config, colors, etc.)"
echo "   - assets/images/logo-white.png"
echo "   - assets/images/light-ios-icon.png"
echo "   - assets/icons/android-icon.png"
echo "   - google-services.json"
echo "   - GoogleService-Info.plist"
echo ""
echo "🎉 Setup complete! Edit .env and run 'npm run setup-business' when ready."