import React, { useEffect } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";

export default function RecaptchaContainer() {
  // HTML content with reCAPTCHA container and script
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <script src="https://www.google.com/recaptcha/api.js" async defer></script>
      </head>
      <body>
        <div id="recaptcha-container"></div>
      </body>
    </html>
  `;

  return (
    <View style={{ height: 0, width: 0, overflow: "hidden" }}>
      <WebView
        source={{ html }}
        style={{ height: 0, width: 0 }}
        onMessage={(event) => {
          console.log("reCAPTCHA event:", event.nativeEvent.data);
        }}
      />
    </View>
  );
}
