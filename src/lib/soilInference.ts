// Heuristic AI-style soil & nutrient inference from location + climate.
// Uses latitude, elevation proxy, rainfall and temperature to estimate the
// dominant soil class and typical NPK + pH profile of the region.
// This is a deterministic stand-in for a remote soil-grid API.

import type { SoilType } from "./cropEngine";

export interface InferredSoil {
  soilType: SoilType;
  nitrogen: number;     // kg/ha
  phosphorus: number;   // kg/ha
  potassium: number;    // kg/ha
  ph: number;
  organicCarbonPct: number;
  region: string;       // human label e.g. "Tropical alluvial belt"
  confidence: number;   // 0-100
}

// Tiny pseudo-random but stable hash from coordinates so two nearby points
// share the same micro-variation.
const wobble = (lat: number, lon: number, span: number) => {
  const seed = Math.sin(lat * 12.9898 + lon * 78.233) * 43758.5453;
  const frac = seed - Math.floor(seed);
  return (frac - 0.5) * 2 * span;
};

export function inferSoilFromLocation(opts: {
  lat: number;
  lon: number;
  seasonalRainfallMm?: number;
  seasonalAvgTempC?: number;
}): InferredSoil {
  const { lat, lon, seasonalRainfallMm = 600, seasonalAvgTempC = 25 } = opts;
  const absLat = Math.abs(lat);

  // --- Soil classification ---
  let soilType: SoilType;
  let region: string;
  if (seasonalRainfallMm > 1100 && seasonalAvgTempC > 22) {
    soilType = "Clay";
    region = "Humid tropical / alluvial belt";
  } else if (seasonalRainfallMm < 500 || seasonalAvgTempC > 30) {
    soilType = "Sandy";
    region = "Arid / semi-arid plains";
  } else {
    soilType = "Loamy";
    region = "Temperate fertile plains";
  }

  // --- pH: drier = alkaline, wetter = acidic ---
  let ph = 7.2 - (seasonalRainfallMm - 600) / 1200 + wobble(lat, lon, 0.3);
  ph = Math.max(4.8, Math.min(8.5, +ph.toFixed(1)));

  // --- Organic carbon proxy (higher in cool, moist temperate regions) ---
  const organicCarbonPct = +Math.max(
    0.2,
    Math.min(2.5, 0.6 + (seasonalRainfallMm / 2000) - Math.abs(seasonalAvgTempC - 22) / 40 + wobble(lat, lon, 0.2))
  ).toFixed(2);

  // --- NPK estimates ---
  // Nitrogen scales with organic matter
  const nitrogen = Math.round(40 + organicCarbonPct * 70 + wobble(lat, lon, 10));
  // Phosphorus tends higher in loamy/clay, lower in sandy & high-rain leached soils
  const pBase = soilType === "Sandy" ? 25 : soilType === "Clay" ? 55 : 50;
  const phosphorus = Math.max(15, Math.round(pBase - (seasonalRainfallMm - 600) / 80 + wobble(lat, lon, 8)));
  // Potassium higher in clay (CEC) and lower in sandy
  const kBase = soilType === "Sandy" ? 40 : soilType === "Clay" ? 70 : 55;
  const potassium = Math.max(20, Math.round(kBase + wobble(lat, lon, 10)));

  // Confidence: lower at extreme latitudes (poles) and when no climate data
  const confidence = Math.round(Math.max(55, 92 - absLat / 2));

  return { soilType, nitrogen, phosphorus, potassium, ph, organicCarbonPct, region, confidence };
}
