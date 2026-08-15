import { subcategoriesMap } from "./categoryMap";

export interface Project {
  id: string;
  title: string;
  location: string;
  /** CMS category name — primary filter key for the exhibition header */
  category: string;
  mainCategory: "Architecture" | "Interiors" | "Landscape" | "Planning" | "Products";
  subCategory: string;
  year: string;
  shortDescription: string;
  longDescription: string;
  mainImage: string;
  gallery: string[];
  stats: { label: string; value: string }[];
  latitude?: number;
  longitude?: number;
}

const imagePool = [
  "/images/monolith_pavilion.jpg",
  "/images/pavilion_detail.jpg",
  "/images/helix_tower.jpg",
  "/images/helix_detail.jpg",
  "/images/obsidian_library.jpg",
  "/images/library_detail.jpg",
  "/images/dune_canopy.jpg",
  "/images/dune_detail.jpg"
];

const adjectives = [
  "Monolith", "Obsidian", "Helix", "Aura", "Dune", "Zenith", "Glacier", "Solaria", "Canyon", "Mirage",
  "Nexus", "Aqua", "Terra", "Elysian", "Quartz", "Silt", "Basalt", "Boreal", "Apex", "Eclipse",
  "Oasis", "Vanguard", "Summit", "Lumina", "Equinox", "Hale", "Vapor", "Tundra", "Estuary", "Chronos",
  "Vortex", "Aether", "Zephyr", "Solstis", "Nova", "Stellar", "Titan", "Crest", "Vale", "Haven"
];

const typologies: Record<string, string[]> = {
  // Architecture
  Culture: ["Museum", "Library", "Theatre", "Gallery", "Pavilion", "Auditorium", "Archive", "Exhibition Hall", "Arts Center", "Heritage Hub"],
  Education: ["University Hall", "Research Lab", "Academy", "School", "Science Center", "Campus Hub", "Innovation Lab", "Library Wing", "Lecture Theatre", "Institute"],
  Work: ["HQ", "Office Tower", "Innovation Hub", "Workspace", "Co-working Studio", "Business Park", "Corporate Center", "Creative Block", "Tech Labs", "Vanguard Offices"],
  Hospitality: ["Resort", "Spa Pavilion", "Eco-Lodge", "Boutique Hotel", "Retreat", "Wellness Center", "Sanctuary", "Lakeside Cabins", "Alpine Inn", "Desert Oasis"],
  Residential: ["Tower", "Villa", "Terraces", "Penthouses", "Lofts", "Co-housing", "Garden Apartments", "Sky Condos", "Canopy House", "Waterfront Suites"],
  Infrastructure: ["Bridge", "Transit Hub", "Ferry Terminal", "Port Authority", "Aqueduct", "Viaduct", "Station", "Skyway", "Eco-Passage", "Gateway"],
  Space: ["Observatory", "Research Station", "Biosphere Dome", "Lunar Habitat", "Celestial Pavilion", "Astro-Hub", "Analog Station", "Meteorological Lab", "Horizon Platform", "Sky Deck"],
  Sports: ["Arena", "Stadium", "Velodrome", "Aquatic Center", "Athletic Hub", "Climbing Dome", "Training Complex", "Sports Pavilion", "Alpine Ski Lodge", "Recreation Center"],
  Health: ["Medical Center", "Healing Sanctuary", "Therapeutic Gardens", "Wellness Clinic", "Recovery Retreat", "Bio-Research Lab", "Hydro-Therapy Baths", "Holistic Hub", "Care Center", "Sanatorium"],
  
  // Interiors
  Workplace: ["Executive Suite", "Creative Studio", "Design Atelier", "Finance Floor", "Tech Lab Interiors", "Meeting Vault", "Boardroom", "HQ Lobby", "Lounge", "Atrium Cafe"],
  Retail: ["Boutique", "Showroom", "Flagship Store", "Concept Shop", "Artisan Arcade", "Exhibition Pavilion", "Gallery Shop", "Market Vault", "Apothecary", "Atelier"],
  
  // Landscape
  "Civic Spaces": ["Plaza", "Boardwalk", "Amphitheatre", "Public Square", "Promenade", "Waterfront Park", "Urban Common", "Memorial Plaza", "Sculpture Court", "Meeting Ground"],
  Parks: ["Botanical Garden", "Eco-Reserve", "Forest Trail", "Urban Park", "Wetland Sanctuary", "Wildlife Corridor", "Boreal Forest", "Canopy Walkway", "Riverfront Park", "Rooftop Park"],
  Gardens: ["Zen Garden", "Desert Garden", "Hydro-Active Meadow", "Sculpture Garden", "Botanical Conservatory", "Rock Garden", "Terraced Meadow", "Greenhouse", "Water Garden", "Atrium Oasis"],
  "Balconies & Terraces": ["Rooftop Terrace", "Sky Garden", "Green Roof", "Observation Deck", "Viewing Platform", "Terraced Deck", "Canopy Balcony", "Zen Terrace", "Sunset Platform", "Lounge Deck"],
  
  // Planning
  Campus: ["Master Plan", "Research District", "Innovation Zone", "Medical Campus", "Tech District", "University Quarter", "Creative Hub", "Knowledge Center", "Science Park", "Academic District"],
  City: ["Eco-District", "Waterfront Masterplan", "Urban Extension", "Green Corridor", "Mixed-Use Quarter", "Resilient District", "Smart City Zone", "Historic Quarter", "Civic Center", "Harbor Development"],
  Region: ["Ecological Corridor", "Transit Network Plan", "Coastal Protection Plan", "Delta Management", "Forestry Reserve Plan", "Highline Connection", "Territorial Strategy", "Boreal Trail", "Valley Integration", "Biosphere Network"],
  
  // Products
  Lighting: ["Pendant Light", "Sconce", "Floor Lamp", "Chandelier", "Desk Light", "OLED Ring", "Outdoor Pathlight", "Ambient Bar", "Celestial Fixture", "Lumina Bulb"],
  Furniture: ["Lounge Chair", "Desk", "Dining Table", "Bench", "Sofas", "Stool", "Cabinet", "Console", "Chaise", "Modular Shelving"],
  "Consumer Products": ["Aero Headset", "Chronos Timepiece", "Eco Flask", "Design Tablet", "Soundbar", "Keypad", "Stylus", "Smart Glass Frame", "Sensor Pod", "Modular Hub"],
  Mobility: ["Electric Shuttle", "Cargo Pod", "Aero Bicycle", "Skate-Deck", "Urban Scooter", "Transit Capsule", "Drone Box", "eVTOL Cabin", "Cable Car", "Monorail Shell"],
  Installations: ["Mirror Pavilion", "Light Tunnel", "Sound Pod", "Wind Harp", "Fog Canopy", "Kinetic Sculpture", "Shadow Arch", "Bio-Dome", "Prism Wall", "Interactive Shell"]
};
const locations = [
  "Lofoten, Norway", "Tokyo, Japan", "Reykjavík, Iceland", "Liwa, UAE", "Paris, France", "Seoul, South Korea",
  "Atacama Desert, Chile", "Zermatt, Switzerland", "Tuscany, Italy", "Utah, USA", "Gobi Desert, Mongolia",
  "Boston, USA", "Split, Croatia", "São Paulo, Brazil", "Vienna, Austria", "Denver, USA", "Mekong Delta, Vietnam",
  "Faroe Islands", "Yukon, Canada", "Shanghai, China", "Berlin, Germany", "Sahara Desert, Morocco", "London, UK",
  "Queenstown, New Zealand", "Helsinki, Finland", "New York City, USA", "Maui, USA", "Baden-Baden, Germany",
  "Svalbard, Norway", "Lisbon, Portugal", "Copenhagen, Denmark", "Sydney, Australia", "Cape Town, South Africa",
  "Vancouver, Canada", "Kyoto, Japan", "Barcelona, Spain", "Seattle, USA", "Munich, Germany", "Milan, Italy"
];

export const locationCoordinates: Record<string, { lat: number; lng: number }> = {
  "Lofoten, Norway": { lat: 68.1214, lng: 13.5385 },
  "Tokyo, Japan": { lat: 35.6762, lng: 139.6503 },
  "Reykjavík, Iceland": { lat: 64.1466, lng: -21.9426 },
  "Liwa, UAE": { lat: 22.9749, lng: 53.7853 },
  "Paris, France": { lat: 48.8566, lng: 2.3522 },
  "Seoul, South Korea": { lat: 37.5665, lng: 126.9780 },
  "Atacama Desert, Chile": { lat: -23.8634, lng: -69.1328 },
  "Zermatt, Switzerland": { lat: 46.0207, lng: 7.7491 },
  "Tuscany, Italy": { lat: 43.7711, lng: 11.2486 },
  "Utah, USA": { lat: 39.3210, lng: -111.0937 },
  "Gobi Desert, Mongolia": { lat: 42.5900, lng: 103.4300 },
  "Boston, USA": { lat: 42.3601, lng: -71.0589 },
  "Split, Croatia": { lat: 43.5081, lng: 16.4402 },
  "São Paulo, Brazil": { lat: -23.5505, lng: -46.6333 },
  "Vienna, Austria": { lat: 48.2082, lng: 16.3738 },
  "Denver, USA": { lat: 39.7392, lng: -104.9903 },
  "Mekong Delta, Vietnam": { lat: 10.0333, lng: 105.7833 },
  "Faroe Islands": { lat: 62.0079, lng: -6.7820 },
  "Yukon, Canada": { lat: 63.6333, lng: -135.7667 },
  "Shanghai, China": { lat: 31.2304, lng: 121.4737 },
  "Berlin, Germany": { lat: 52.5200, lng: 13.4050 },
  "Sahara Desert, Morocco": { lat: 31.2622, lng: -4.2407 },
  "London, UK": { lat: 51.5074, lng: -0.1278 },
  "Queenstown, New Zealand": { lat: -45.0312, lng: 168.6626 },
  "Helsinki, Finland": { lat: 60.1699, lng: 24.9384 },
  "New York City, USA": { lat: 40.7128, lng: -74.0060 },
  "Maui, USA": { lat: 20.7984, lng: -156.3319 },
  "Baden-Baden, Germany": { lat: 48.7615, lng: 8.2408 },
  "Svalbard, Norway": { lat: 78.9235, lng: 15.6677 },
  "Lisbon, Portugal": { lat: 38.7223, lng: -9.1393 },
  "Copenhagen, Denmark": { lat: 55.6761, lng: 12.5683 },
  "Sydney, Australia": { lat: -33.8688, lng: 151.2093 },
  "Cape Town, South Africa": { lat: -33.9249, lng: 18.4241 },
  "Vancouver, Canada": { lat: 49.2827, lng: -123.1207 },
  "Kyoto, Japan": { lat: 35.0116, lng: 135.7681 },
  "Barcelona, Spain": { lat: 41.3851, lng: 2.1734 },
  "Seattle, USA": { lat: 47.6062, lng: -122.3321 },
  "Munich, Germany": { lat: 48.1351, lng: 11.5820 },
  "Milan, Italy": { lat: 45.4642, lng: 9.1900 }
};

// Helper to generate a programmatic dataset containing exactly 20 projects per subcategory
const generateProjectsList = (): Project[] => {
  const list: Project[] = [];

  // Handcrafted seed projects to preserve visual identity
  const seeds = [
    {
      id: "monolith-pavilion",
      title: "Monolith Pavilion",
      location: "Lofoten, Norway",
      mainCategory: "Architecture" as const,
      subCategory: "Culture",
      year: "2025",
      shortDescription: "A brutalist concrete sanctuary emerging from the dark waters of a Norwegian fjord, framing the infinite horizon.",
      longDescription: "Positioned at the extreme edge of a volcanic rock shelf in Lofoten, the Monolith Pavilion is a testament to raw, exposed materials and natural contrast. Designed as a contemplation sanctuary, the structure uses high-durability board-formed concrete that will naturally weather and cultivate moss over decades. The main exhibition space features a single structural aperture framing the ocean, creating a live, shifting landscape painting that responds to the Arctic circle weather patterns.",
      mainImage: imagePool[0],
      gallery: [imagePool[0], imagePool[1], imagePool[4], imagePool[5]],
      stats: [
        { label: "Site Area", value: "1,200 m²" },
        { label: "Materiality", value: "Board-Formed Concrete" },
        { label: "Collaborators", value: "Nordic Structural Eng." }
      ]
    },
    {
      id: "helix-tower",
      title: "Helix Tower",
      location: "Tokyo, Japan",
      mainCategory: "Architecture" as const,
      subCategory: "Residential",
      year: "2026",
      shortDescription: "A twisting glass-and-steel vertical community redefining the density and air circulation of the contemporary skyline.",
      longDescription: "Helix Tower is an engineering marvel that integrates biophilic principles into high-density urban living. The structural form rotates 1.2 degrees per floor, minimizing wind resistance by 28% and creating pocket sky-gardens every three levels. Clad in highly reflective double-glazed structural panels, the tower shifts color dynamically with Tokyo's sunsets, blending technology, nature, and luxury residence into a singular, fluid vertical column.",
      mainImage: imagePool[2],
      gallery: [imagePool[2], imagePool[3], imagePool[6], imagePool[7]],
      stats: [
        { label: "Height", value: "285 meters" },
        { label: "Structural Grid", value: "Outrigger Steel Truss System" },
        { label: "Energy Rating", value: "LEED Platinum Certified" }
      ]
    },
    {
      id: "obsidian-library",
      title: "Obsidian Library",
      location: "Reykjavík, Iceland",
      mainCategory: "Architecture" as const,
      subCategory: "Culture",
      year: "2024",
      shortDescription: "A monolithic black granite structure housing ancient manuscripts, pierced by narrow light channels reflecting the Northern Lights.",
      longDescription: "The Obsidian Library references the volcanic basalt formations of the Icelandic landscape. Its exterior envelope is composed of local split-face basalt columns and polished black granite panels. During the day, the building appears as a massive, opaque volcanic fissure. At night, narrow slit windows emit a warm, golden ambient glow, echoing magma flows and contrasting beautifully against Iceland's dark winter horizons.",
      mainImage: imagePool[4],
      gallery: [imagePool[4], imagePool[5], imagePool[0], imagePool[1]],
      stats: [
        { label: "Volume Capacity", value: "120,000 Manuscripts" },
        { label: "Facade Finish", value: "Polished Black Basalt" },
        { label: "Award", value: "Nordic Architecture Prize" }
      ]
    },
    {
      id: "dune-canopy",
      title: "Dune Canopy",
      location: "Liwa, UAE",
      mainCategory: "Architecture" as const,
      subCategory: "Hospitality",
      year: "2025",
      shortDescription: "An organic resort of undulating sand-colored shells that merge seamlessly with the desert topography, creating self-shading microclimates.",
      longDescription: "Carved into the crimson dunes of the Empty Quarter, Dune Canopy is a luxury resort inspired by the fluid geometry of desert winds. The structural canopy consists of pre-cast sand-pigmented concrete shells that float over private terraces. The sweeping forms naturally channel cool evening breezes downward while providing comprehensive shade during intense daylight hours, creating a high-end luxury sanctuary that feels like a natural extension of the desert dunes.",
      mainImage: imagePool[6],
      gallery: [imagePool[6], imagePool[7], imagePool[2], imagePool[3]],
      stats: [
        { label: "Villas", value: "32 Private Sanctuary Units" },
        { label: "Materiality", value: "Local Sand-Concrete" },
        { label: "Cooling", value: "Subterranean Thermal Labyrinth" }
      ]
    }
  ];

  // Loop through all category keys and subcategories
  Object.keys(subcategoriesMap).forEach((categoryKey) => {
    const mainCat = categoryKey as "Architecture" | "Interiors" | "Landscape" | "Planning" | "Products";
    const subCategories = subcategoriesMap[mainCat];

    subCategories.forEach((subCat) => {
      // Find how many seeds already exist for this combination
      const matchingSeeds = seeds.filter(
        (s) => s.mainCategory === mainCat && s.subCategory.toLowerCase() === subCat.toLowerCase()
      );

      // Add the seeds to the list first (attaching coordinates)
      matchingSeeds.forEach((s) => {
        const coords = locationCoordinates[s.location] || { lat: 0, lng: 0 };
        list.push({
          ...s,
          category: s.mainCategory,
          latitude: coords.lat,
          longitude: coords.lng
        });
      });

      // Keep fallback light — CMS is the primary source
      const neededCount = Math.max(0, 2 - matchingSeeds.length);

      for (let i = 0; i < neededCount; i++) {
        const seedIndex = list.length;
        const adj = adjectives[(seedIndex * 17) % adjectives.length];
        const typoList = typologies[subCat] || typologies[mainCat === "Products" ? "Furniture" : "Culture"];
        const typo = typoList[i % typoList.length];
        const title = `${adj} ${typo}`;
        const id = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${seedIndex}`;
        const loc = locations[(seedIndex * 11) % locations.length];
        const yr = (2020 + (seedIndex % 7)).toString();

        const imgIndex = seedIndex % imagePool.length;
        const mainImage = imagePool[imgIndex];
        const gallery = [
          imagePool[imgIndex],
          imagePool[(imgIndex + 1) % imagePool.length],
          imagePool[(imgIndex + 2) % imagePool.length],
          imagePool[(imgIndex + 3) % imagePool.length]
        ];

        const coords = locationCoordinates[loc] || { lat: 0, lng: 0 };

        list.push({
          id,
          title,
          location: loc,
          category: mainCat,
          mainCategory: mainCat,
          subCategory: subCat,
          year: yr,
          shortDescription: `A premium research structure located in ${loc.split(",")[0]}, designed to blend materiality and environmental geometry.`,
          longDescription: `Located in the scenic landscapes of ${loc}, the ${title} project operates as an integration of local textures, modern spatial structure, and sustainable mechanics. The architectural configuration channels natural elements, maximizing local wind lines and solar parameters to reduce energy consumption, while materials remain unpolished, structural, and authentic to their context.`,
          mainImage,
          gallery,
          stats: [
            { label: "Site Area", value: `${(800 + (seedIndex * 123) % 2000)} m²` },
            { label: "Technique", value: `${mainCat} Framework ${yr}` },
            { label: "Rating", value: "Resilient Standard" }
          ],
          latitude: coords.lat,
          longitude: coords.lng
        });
      }
    });
  });

  return list;
};

// Generated on first access and cached — avoids building ~620 objects at
// module-import time for callers that only need a small lookup (e.g.
// locationCoordinates) from this module.
let cachedProjects: Project[] | null = null;

export function getFallbackProjects(): Project[] {
  if (!cachedProjects) {
    cachedProjects = generateProjectsList();
  }
  return cachedProjects;
}
