// Public links and feature switches. Empty string = hidden everywhere.
// LOW CLIENT ships without project-owned links: set them to your own URLs before a public release.
export const DISCORD_INVITE = "";
export const WEBSITE_URL = "";

// The invite gate belongs to the upstream Viento project (its signing key is not part of LOW CLIENT).
// Keep in sync with INVITE_GATE_ENABLED in src-tauri/src/invite.rs.
export const INVITE_GATE_ENABLED = false;

/** Servers in the "Popular servers" section of the Servers page. Live status comes from the server ping. */
export interface FeaturedServer {
  name: string;
  /** Empty address = the card stays hidden until one is set. */
  address: string;
  /** Two colours for the card background, used when no banner image is set. */
  colors: [string, string];
  /** Letters shown on the banner and in the small logo square when no logo image is set. */
  mark: string;
  /** Banner photo, e.g. "/servers/hypixel-banner.jpg" (file in public/servers). Optional. */
  banner?: string;
  /** Square logo, e.g. "/servers/hypixel-logo.png" (file in public/servers). Optional. */
  logo?: string;
}

export const FEATURED_SERVERS: FeaturedServer[] = [
  { name: "Hypixel", address: "mc.hypixel.net", colors: ["#f2a93b", "#6b2d0b"], mark: "H", banner: "/servers/hypixel-banner.jpg", logo: "/servers/hypixel-logo.png" },
  { name: "MCC Island", address: "mccisland.net", colors: ["#ff8fc2", "#f5b400"], mark: "M", banner: "/servers/mccisland-banner.jpg", logo: "/servers/mccisland-logo.png" },
  { name: "Complex Gaming", address: "play.complexgaming.net", colors: ["#4b5b6e", "#151b24"], mark: "CG", banner: "/servers/complexgaming-banner.jpg", logo: "/servers/complexgaming-logo.png" },
  { name: "Wynncraft", address: "play.wynncraft.com", colors: ["#6fd3ff", "#1d6b3a"], mark: "W", banner: "/servers/wynncraft-banner.jpg", logo: "/servers/wynncraft-logo.png" },
  { name: "EnchantedMC", address: "play.enchantedmc.net", colors: ["#a06bff", "#1f9e74"], mark: "E", banner: "/servers/enchantedmc-banner.jpg", logo: "/servers/enchantedmc-logo.png" },
  { name: "Purple Prison", address: "play.purpleprison.net", colors: ["#7c3aed", "#2b1450"], mark: "PP", banner: "/servers/purpleprison-banner.jpg", logo: "/servers/purpleprison-logo.png" },
  { name: "CubeCraft", address: "play.cubecraft.net", colors: ["#38bdf8", "#1e3a8a"], mark: "CC", banner: "/servers/cubecraft-banner.jpg", logo: "/servers/cubecraft-logo.png" },
  { name: "Mineplex", address: "play.mineplex.com", colors: ["#fb923c", "#7c2d12"], mark: "MP", banner: "/servers/mineplex-banner.jpg", logo: "/servers/mineplex-logo.png" },
  { name: "The Hive", address: "play.hivemc.com", colors: ["#facc15", "#3f2d05"], mark: "HV", banner: "/servers/thehive-banner.jpg", logo: "/servers/thehive-logo.png" },
  { name: "Minehut", address: "play.minehut.com", colors: ["#4ade80", "#14532d"], mark: "MH", banner: "/servers/minehut-banner.jpg", logo: "/servers/minehut-logo.png" },
  { name: "2b2t", address: "2b2t.org", colors: ["#e5e7eb", "#374151"], mark: "2B", banner: "/servers/2b2t-banner.jpg", logo: "/servers/2b2t-logo.png" },
  // CraftFrostia: set its address here to show the card (ice-blue and navy).
  { name: "CraftFrostia", address: "", colors: ["#9fe7ff", "#0c2440"], mark: "CF" },
];
