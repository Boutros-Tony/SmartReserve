import { addInitialServices } from "./serviceUtils";
import { addInitialStaffWithServices } from "./staffUtils";

// Run this function to set up your database with the new structure
export const setupInitialData = async () => {
  try {
    console.log("Setting up initial services...");
    const servicesResult = await addInitialServices();

    if (!servicesResult.success) {
      throw new Error("Failed to add initial services");
    }

    console.log("Setting up initial staff with service relationships...");
    const staffResult = await addInitialStaffWithServices();

    if (!staffResult.success) {
      throw new Error("Failed to add initial staff");
    }

    console.log("✅ Database setup complete!");
    return { success: true, message: "Database initialized successfully" };
  } catch (error) {
    console.error("❌ Database setup failed:", error);
    return { success: false, error: error.message };
  }
};

// Individual setup functions for flexibility
export const setupServices = async () => {
  return await addInitialServices();
};

export const setupStaff = async () => {
  return await addInitialStaffWithServices();
};
