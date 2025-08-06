import React, { useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { verifyPhone } from "../utils/auth";

export default function Verify() {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { userId, verificationId } = useLocalSearchParams();
  const router = useRouter();

  const handleVerify = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await verifyPhone(verificationId, code, userId);

      if (result.success) {
        router.replace("/home");
      } else {
        setError(result.error);
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // ... rest of the component
}
