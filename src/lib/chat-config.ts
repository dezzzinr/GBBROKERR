const rawWebsiteToken = process.env.NEXT_PUBLIC_CHATWOOT_WEBSITE_TOKEN?.trim() ?? "";
const rawBaseUrl = process.env.NEXT_PUBLIC_CHATWOOT_BASE_URL?.trim() || "https://app.chatwoot.com";

function getBaseUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.protocol === "http:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") return null;
    return url.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}

export const CHATWOOT_WEBSITE_TOKEN = /^[A-Za-z0-9_-]{1,200}$/.test(rawWebsiteToken) ? rawWebsiteToken : "";
export const CHATWOOT_BASE_URL = getBaseUrl(rawBaseUrl) ?? "https://app.chatwoot.com";
export const CHATWOOT_ENABLED = Boolean(CHATWOOT_WEBSITE_TOKEN);
