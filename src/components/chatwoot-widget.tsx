"use client";

import Script from "next/script";
import { CHATWOOT_BASE_URL, CHATWOOT_ENABLED, CHATWOOT_WEBSITE_TOKEN } from "@/lib/chat-config";

declare global {
  interface Window {
    chatwootSettings?: {
      hideMessageBubble: boolean;
      position: "right";
      locale: string;
      type: "standard";
    };
    chatwootSDK?: {
      run: (options: { websiteToken: string; baseUrl: string }) => void;
    };
    $chatwoot?: {
      toggle: (state?: "open" | "close") => void;
    };
  }
}

export default function ChatwootWidget() {
  if (!CHATWOOT_ENABLED) return null;

  const baseUrl = JSON.stringify(CHATWOOT_BASE_URL);
  const websiteToken = JSON.stringify(CHATWOOT_WEBSITE_TOKEN);

  return (
    <Script id="chatwoot-widget" strategy="afterInteractive">
      {`
        window.chatwootSettings = {
          hideMessageBubble: false,
          position: "right",
          locale: "en",
          type: "standard"
        };
        (function(d, t) {
          var BASE_URL = ${baseUrl};
          var g = d.createElement(t), s = d.getElementsByTagName(t)[0];
          g.src = BASE_URL + "/packs/js/sdk.js";
          g.async = true;
          s.parentNode.insertBefore(g, s);
          g.onload = function() {
            window.chatwootSDK.run({ websiteToken: ${websiteToken}, baseUrl: BASE_URL });
          };
        })(document, "script");
      `}
    </Script>
  );
}
