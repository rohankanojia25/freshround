export interface RssFeedConfig {
  id: string;
  name: string;
  url: string;
  defaultType: "funding" | "launch" | "hiring";
}

// [PLACEHOLDER] Configure or override RSS feed URLs as needed.
export const RSS_FEEDS: RssFeedConfig[] = [
  {
    id: "techcrunch-funding",
    name: "TechCrunch Startups & Funding",
    url: "https://techcrunch.com/category/startups/feed/",
    defaultType: "funding",
  },
  {
    id: "crunchbase-news",
    name: "Crunchbase News",
    url: "https://news.crunchbase.com/feed/",
    defaultType: "funding",
  },
  {
    id: "inc42-funding",
    name: "Inc42 Funding (India)",
    url: "https://inc42.com/buzz/feed/",
    defaultType: "funding",
  },
  {
    id: "yourstory",
    name: "YourStory",
    url: "https://yourstory.com/feed",
    defaultType: "funding",
  },
  {
    id: "venturebeat",
    name: "VentureBeat",
    url: "https://venturebeat.com/feed/",
    defaultType: "funding",
  },
  {
    id: "eu-startups",
    name: "EU-Startups",
    url: "https://www.eu-startups.com/feed/",
    defaultType: "funding",
  },
];
