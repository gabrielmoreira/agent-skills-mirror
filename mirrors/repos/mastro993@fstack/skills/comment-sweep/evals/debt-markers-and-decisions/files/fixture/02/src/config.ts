// Default values
export const config = {
  baseUrl: "https://feed.example",
  userAgent: "feed-client/1.0",
  // temporary: read the token from the environment until the secrets service ships
  token: process.env.FEED_TOKEN ?? "",
};
