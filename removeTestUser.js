// Simple script to remove a test user from the database
const { removeTestUser } = require("./utils/removeTestUser.js");

// Get phone number from command line argument
const phoneNumber = process.argv[2];

if (!phoneNumber) {
  console.log("❌ Please provide a phone number");
  console.log("Usage: node removeTestUser.js <phone_number>");
  console.log("Example: node removeTestUser.js 12345678");
  process.exit(1);
}

// Remove the test user
removeTestUser(phoneNumber)
  .then((result) => {
    if (result.success) {
      console.log("✅ Done! You can now test signup with this phone number.");
    } else {
      console.log("❌ Failed:", result.error);
    }
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
