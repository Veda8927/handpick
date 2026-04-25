export const APP_CONFIG = {
  name: "Handpick",
  tagline: "The person behind the skill.",
  description: "Discover and book individual skilled professionals with verified portfolios and transparent pricing. List for free during our pilot.",
  url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  supportEmail: "support@handpick.co",
  social: {
    instagram: "",
    twitter: "",
  },
} as const;

export type AppConfig = typeof APP_CONFIG;
