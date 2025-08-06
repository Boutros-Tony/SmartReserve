import { ref, get, set, push } from "firebase/database";
import { database } from "@/utils/firebase";

export const getServices = async () => {
  try {
    const servicesRef = ref(database, "services");
    const snapshot = await get(servicesRef);

    if (snapshot.exists()) {
      const servicesData = snapshot.val();
      const services = Object.entries(servicesData).map(([id, data]) => ({
        id,
        ...data,
      }));
      return { success: true, data: services };
    }

    return { success: true, data: [] };
  } catch (error) {
    console.error("Error fetching services:", error);
    return { success: false, error: error.message };
  }
};

export const getServiceById = async (serviceId) => {
  try {
    const serviceRef = ref(database, `services/${serviceId}`);
    const snapshot = await get(serviceRef);

    if (snapshot.exists()) {
      const serviceData = snapshot.val();
      return { success: true, data: { id: serviceId, ...serviceData } };
    }

    return { success: false, error: "Service not found" };
  } catch (error) {
    console.error("Error fetching service:", error);
    return { success: false, error: error.message };
  }
};

export const updateService = async (serviceId, serviceData) => {
  try {
    const serviceRef = ref(database, `services/${serviceId}`);
    await set(serviceRef, {
      ...serviceData,
      updatedAt: new Date().toISOString(),
    });
    return { success: true };
  } catch (error) {
    console.error("Error updating service:", error);
    return { success: false, error: error.message };
  }
};

export const deleteService = async (serviceId) => {
  try {
    const serviceRef = ref(database, `services/${serviceId}`);
    await set(serviceRef, null);
    return { success: true };
  } catch (error) {
    console.error("Error deleting service:", error);
    return { success: false, error: error.message };
  }
};

export const addService = async (serviceData) => {
  try {
    const servicesRef = ref(database, "services");
    const newServiceRef = push(servicesRef);
    await set(newServiceRef, {
      ...serviceData,
      createdAt: new Date().toISOString(),
    });
    return { success: true };
  } catch (error) {
    console.error("Error adding service:", error);
    return { success: false, error: error.message };
  }
};

// Helper function to add initial services (you can run this once)
export const addInitialServices = async () => {
  const initialServices = [
    {
      id: "service_1",
      label: "Hair Cut",
      description: "Classic haircut with modern styling",
      price: 30,
      duration: 45,
      value: "haircut",
      type: "individual",
    },
    {
      id: "service_2",
      label: "Beard Trim",
      description: "Professional beard grooming and shaping",
      price: 20,
      duration: 30,
      value: "beard",
      type: "individual",
    },
    {
      id: "service_3",
      label: "Hair Wash",
      description: "Refreshing hair wash and conditioning",
      price: 15,
      duration: 20,
      value: "wash",
      type: "individual",
    },
    {
      id: "package_1",
      label: "Hair & Beard Package",
      description: "Complete hair and beard grooming package - save 10%!",
      price: 45, // 10% discount from individual prices (30+20=50, package=45)
      duration: 75, // Total time for both services
      value: "hair-beard-package",
      type: "package",
      includes: ["service_1", "service_2"], // Hair Cut + Beard Trim
      excludes: ["service_1", "service_2"], // Cannot be booked with individual services
    },
    {
      id: "package_2",
      label: "Full Service Package",
      description: "Hair cut, wash, and beard trim - premium experience!",
      price: 55, // Discount from 65 (30+15+20)
      duration: 95, // Total time
      value: "full-service-package",
      type: "package",
      includes: ["service_1", "service_2", "service_3"], // All services
      excludes: ["service_1", "service_2", "service_3"], // Conflicts with all individual services
    },
  ];

  try {
    // Clear existing services first (optional)
    const servicesRef = ref(database, "services");
    await set(servicesRef, null);

    // Add new services with specific IDs
    for (const service of initialServices) {
      const serviceRef = ref(database, `services/${service.id}`);
      await set(serviceRef, {
        ...service,
        createdAt: new Date().toISOString(),
      });
    }
    console.log("✅ Initial services with packages created successfully!");
    return { success: true };
  } catch (error) {
    console.error("Error adding initial services:", error);
    return { success: false, error: error.message };
  }
};
