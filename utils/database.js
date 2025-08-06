import { ref, set, get } from "firebase/database";
import { database } from "./firebase";

export const initializePromoCards = async () => {
  try {
    const promoCardsRef = ref(database, "promoCards");

    const initialCards = {
      card1: {
        backgroundColor: "#1C1C1E",
        title: "Time for\na treat!",
        message:
          "Select from our complimentary drink menu and make your salon visit even more enjoyable.",
        buttonTitle: "Select Now",
        buttonTextColor: "#1C1C1E",
        imageName: "splash-icon.png", // Just store image name
      },
      card2: {
        backgroundColor: "#F9A826",
        title: "SUNDAY\nFUNDAY",
        message:
          "Book a Sunday appointment and enjoy a complimentary deep conditioning treatment.",
        buttonTitle: "Book Now",
        buttonTextColor: "#F9A826",
        imageName: "adaptive-icon.png", // Just store image name
      },
    };

    await set(promoCardsRef, initialCards);
    console.log("Promo cards initialized successfully");
  } catch (error) {
    console.error("Error initializing promo cards:", error);
  }
};

// Function to add a new promo card
export const addPromoCard = async (cardData) => {
  try {
    const newCardRef = ref(database, `promoCards/${cardData.id}`);
    await set(newCardRef, {
      backgroundColor: cardData.backgroundColor,
      title: cardData.title,
      message: cardData.message,
      buttonTitle: cardData.buttonTitle,
      buttonTextColor: cardData.buttonTextColor,
      imageName: cardData.imageName,
    });
    return true;
  } catch (error) {
    console.error("Error adding promo card:", error);
    return false;
  }
};

// Function to update a promo card
export const updatePromoCard = async (cardId, cardData) => {
  try {
    const cardRef = ref(database, `promoCards/${cardId}`);
    await set(cardRef, cardData);
    return true;
  } catch (error) {
    console.error("Error updating promo card:", error);
    return false;
  }
};

// Function to delete a promo card
export const deletePromoCard = async (cardId) => {
  try {
    const cardRef = ref(database, `promoCards/${cardId}`);
    await set(cardRef, null);
    return true;
  } catch (error) {
    console.error("Error deleting promo card:", error);
    return false;
  }
};

// Function to fetch promo cards
export const fetchPromoCards = async () => {
  try {
    const cardsRef = ref(database, "promoCards");
    const snapshot = await get(cardsRef);

    if (snapshot.exists()) {
      const cards = Object.entries(snapshot.val()).map(([id, data]) => ({
        id,
        ...data,
      }));
      return { success: true, data: cards };
    }
    return { success: true, data: [] };
  } catch (error) {
    console.error("Error fetching promo cards:", error);
    return { success: false, error: error.message };
  }
};
