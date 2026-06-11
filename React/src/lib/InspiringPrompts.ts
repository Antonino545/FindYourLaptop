export interface InspiringPrompt {
  emoji: string;
  textKey: string;
  queryIT: string;
  queryEN: string;
}

export const INSPIRING_PROMPTS: InspiringPrompt[] = [
  {
    emoji: "🎮",
    textKey: "prompt_gaming_office",
    queryIT: "laptop da gaming utilizzabile in ufficio",
    queryEN: "gaming laptop that I can use in office"
  },
  {
    emoji: "✈️",
    textKey: "prompt_travel",
    queryIT: "portatile leggero ed economico per viaggiare con buona batteria",
    queryEN: "cheap lightweight travel laptop with good battery life"
  },
  {
    emoji: "🎨",
    textKey: "prompt_creative",
    queryIT: "computer ad alte prestazioni per montaggio video e grafica",
    queryEN: "high performance computer for video editing and graphics"
  },
  {
    emoji: "💻",
    textKey: "prompt_everyday",
    queryIT: "computer semplice per netflix e studio economico",
    queryEN: "simple cheap laptop for netflix and studying"
  }
];
