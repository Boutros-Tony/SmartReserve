import { ref, set, get, push, remove, update } from "firebase/database";
import { database } from "./firebase";

// Admin functions for managing drinks
export const addDrink = async (drinkData) => {
  try {
    const drinksRef = ref(database, "drinks");
    const newDrinkRef = push(drinksRef);

    const drink = {
      ...drinkData,
      id: newDrinkRef.key,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await set(newDrinkRef, drink);
    return { success: true, data: drink };
  } catch (error) {
    console.error("Error adding drink:", error);
    return { success: false, error: error.message };
  }
};

export const getAllDrinks = async () => {
  try {
    const drinksRef = ref(database, "drinks");
    const snapshot = await get(drinksRef);

    if (snapshot.exists()) {
      const drinks = [];
      snapshot.forEach((childSnapshot) => {
        drinks.push({
          id: childSnapshot.key,
          ...childSnapshot.val(),
        });
      });

      // Sort by name
      drinks.sort((a, b) => a.name.localeCompare(b.name));
      return { success: true, data: drinks };
    }

    return { success: true, data: [] };
  } catch (error) {
    console.error("Error getting drinks:", error);
    return { success: false, error: error.message };
  }
};

export const updateDrink = async (drinkId, drinkData) => {
  try {
    const drinkRef = ref(database, `drinks/${drinkId}`);

    const updatedDrink = {
      ...drinkData,
      updatedAt: new Date().toISOString(),
    };

    await update(drinkRef, updatedDrink);
    return { success: true, data: updatedDrink };
  } catch (error) {
    console.error("Error updating drink:", error);
    return { success: false, error: error.message };
  }
};

export const deleteDrink = async (drinkId) => {
  try {
    const drinkRef = ref(database, `drinks/${drinkId}`);
    await remove(drinkRef);
    return { success: true };
  } catch (error) {
    console.error("Error deleting drink:", error);
    return { success: false, error: error.message };
  }
};

// User functions for drink selection
export const selectUserDrink = async (userId, drinkId) => {
  try {
    const userDrinkRef = ref(database, `users/${userId}/selectedDrink`);

    // Get drink details
    const drinkRef = ref(database, `drinks/${drinkId}`);
    const drinkSnapshot = await get(drinkRef);

    if (!drinkSnapshot.exists()) {
      return { success: false, error: "Drink not found" };
    }

    const drinkData = drinkSnapshot.val();

    await set(userDrinkRef, {
      drinkId,
      name: drinkData.name,
      description: drinkData.description,
      selectedAt: new Date().toISOString(),
    });

    return { success: true, data: drinkData };
  } catch (error) {
    console.error("Error selecting drink:", error);
    return { success: false, error: error.message };
  }
};

export const getUserSelectedDrink = async (userId) => {
  try {
    const userDrinkRef = ref(database, `users/${userId}/selectedDrink`);
    const snapshot = await get(userDrinkRef);

    if (snapshot.exists()) {
      return { success: true, data: snapshot.val() };
    }

    return { success: true, data: null };
  } catch (error) {
    console.error("Error getting user selected drink:", error);
    return { success: false, error: error.message };
  }
};

export const removeUserDrink = async (userId) => {
  try {
    const userDrinkRef = ref(database, `users/${userId}/selectedDrink`);
    await remove(userDrinkRef);
    return { success: true };
  } catch (error) {
    console.error("Error removing user drink:", error);
    return { success: false, error: error.message };
  }
};

// Initialize default drinks (run once)
export const initializeDefaultDrinks = async () => {
  try {
    const drinksRef = ref(database, "drinks");
    const snapshot = await get(drinksRef);

    // Only initialize if no drinks exist
    if (!snapshot.exists()) {
      const defaultDrinks = [
        {
          name: "Nescafe 2 in 1",
          description: "Classic instant coffee with coffee and creamer",
          category: "coffee",
          available: true,
        },
        {
          name: "Nescafe 3 in 1",
          description: "Instant coffee with coffee, creamer, and sugar",
          category: "coffee",
          available: true,
        },
        {
          name: "Espresso",
          description: "Rich and bold espresso shot",
          category: "coffee",
          available: true,
        },
        {
          name: "Nescafe Gold",
          description: "Premium instant coffee blend",
          category: "coffee",
          available: true,
        },
      ];

      const promises = defaultDrinks.map((drink) => addDrink(drink));
      await Promise.all(promises);

      console.log("✅ Default drinks initialized");
      return { success: true, message: "Default drinks added successfully" };
    }

    return { success: true, message: "Drinks already exist" };
  } catch (error) {
    console.error("Error initializing default drinks:", error);
    return { success: false, error: error.message };
  }
};
