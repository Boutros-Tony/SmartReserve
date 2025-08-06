"use dom";

import { useEffect } from "react";

export default function RecaptchaContainer() {
  useEffect(() => {
    // Initialize reCAPTCHA script
    const script = document.createElement("script");
    script.src = "https://www.google.com/recaptcha/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);

    return () => {
      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear();
        delete window.recaptchaVerifier;
      }
      // Safe script cleanup - check if script still exists before removing
      if (script && script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, []);

  return (
    <div
      id="recaptcha-container"
      className="g-recaptcha"
      style={{ display: "none" }}
    />
  );
}
