import { createContext, useContext, useState, useEffect } from "react";
import { onAuthStateChanged, getAuth } from "firebase/auth";
import { ref, get } from "firebase/database";
import { database } from "@/utils/firebase";

const AuthContext = createContext({});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);
  const [redirectAfterAuth, setRedirectAfterAuth] = useState(null);

  // Helper function to fetch user data with retry logic
  const fetchUserData = async (firebaseUser, retryCount = 0) => {
    const maxRetries = 3;
    const retryDelay = 1000; // 1 second

    try {
      const userRef = ref(database, `users/${firebaseUser.uid}`);
      const snapshot = await get(userRef);
      const userData = snapshot.val();

      // If userData is null and we haven't exceeded retry limit, retry
      if (!userData && retryCount < maxRetries) {
        console.log(
          `User data not found, retrying... (${retryCount + 1}/${maxRetries})`
        );
        await new Promise((resolve) => setTimeout(resolve, retryDelay));
        return fetchUserData(firebaseUser, retryCount + 1);
      }

      return {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        emailVerified: firebaseUser.emailVerified,
        role: userData?.role || "user",
        ...userData,
      };
    } catch (error) {
      console.error("Error fetching user data:", error);
      // Return basic user info if database fetch fails
      return {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        emailVerified: firebaseUser.emailVerified,
        role: "user",
      };
    }
  };

  // Function to refresh user data - can be called externally
  const refreshUserData = async () => {
    const auth = getAuth();
    const currentUser = auth.currentUser;
    if (currentUser) {
      const userData = await fetchUserData(currentUser);
      setUser(userData);
      return userData;
    }
    return null;
  };

  useEffect(() => {
    const auth = getAuth();
    return onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userData = await fetchUserData(firebaseUser);
        setUser(userData);
        setIsGuest(false); // Clear guest mode when user signs in
      } else {
        setUser(null);
        // Don't automatically set guest mode here - let AppInitializer handle it
      }
      setLoading(false);
    });
  }, []);

  const enterGuestMode = () => {
    setIsGuest(true);
    setLoading(false);
  };

  const exitGuestMode = () => {
    setIsGuest(false);
  };

  const setAuthRedirect = (path, params = null) => {
    setRedirectAfterAuth({ path, params });
  };

  const clearAuthRedirect = () => {
    setRedirectAfterAuth(null);
  };

  const getAuthRedirect = () => {
    return redirectAfterAuth;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isGuest,
        enterGuestMode,
        exitGuestMode,
        redirectAfterAuth,
        setAuthRedirect,
        clearAuthRedirect,
        getAuthRedirect,
        refreshUserData,
      }}
    >
      {!loading && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
