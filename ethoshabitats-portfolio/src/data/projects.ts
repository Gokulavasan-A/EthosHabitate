import type { TextAlign, TextSize } from "@/types/cms";

/**
 * Shapes the exhibition renders, plus the location lookup that gives a CMS
 * project its map pin.
 *
 * This module used to also generate several hundred placeholder projects
 * (`getFallbackProjects`) and hand them to the exhibition whenever the CMS
 * returned nothing. That is removed: on a live site an empty or unreachable
 * CMS would have filled the portfolio with invented work under the studio's
 * name. Nothing here produces project data any more — every project on the
 * site comes from the CMS.
 */

/**
 * One entry of a project's ordered reel. Images and copy live in the same
 * list so a text block authored between two photos in the CMS shows up in
 * exactly that position on the slide.
 */
export type ProjectBlock =
  | { type: "image"; url: string }
  | {
      type: "text";
      heading?: string;
      content: string;
      align?: TextAlign;
      size?: TextSize;
    };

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
  /**
   * Authored image/text side for the collapsed card. Optional — without one
   * the list falls back to alternating by position.
   */
  layout?: "default" | "reversed";
  gallery: string[];
  /**
   * Ordered image + text reel from the CMS. Optional: a project saved before
   * text blocks existed has images only, so consumers fall back to `gallery`.
   */
  blocks?: ProjectBlock[];
  stats: { label: string; value: string }[];
  latitude?: number;
  longitude?: number;
}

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
