// Smart Land Intelligence — Crop recommendation engine
// Simulates a Random-Forest style scoring model in TypeScript.

export type SoilType = "Sandy" | "Clay" | "Loamy";
export type WaterLevel = "Low" | "Medium" | "High";
export type RiskLevel = "Low" | "Medium" | "High";
export type PlotType = "Field" | "Terrace";

export interface LandLocation {
  label: string;          // human-readable place ("My Field" / "Nashik, MH" / "19.123, 72.456")
  source: "gps" | "manual";
  lat?: number;
  lon?: number;
}

export interface WeatherForecast {
  currentTempC: number;
  seasonalAvgTempC: number;
  seasonalRainfallMm: number;
  fetchedAt: string;
}

export interface LandInput {
  location: LandLocation;
  plotType: PlotType;
  areaAcres: number;     // size of the land in acres (for Field) — for Terrace this stores area in *square feet* converted via areaUnit
  areaUnit?: "acre" | "sqft"; // unit user provided the area in
  soilType: SoilType;
  nitrogen: number;      // kg/ha (auto-inferred from location)
  phosphorus: number;    // kg/ha
  potassium: number;     // kg/ha
  ph: number;
  water: WaterLevel;
  temperature: number;   // °C
  rainfall: number;      // mm
  weather?: WeatherForecast;
  soilRegion?: string;   // human label of the inferred soil region
  organicCarbonPct?: number;
}

interface CropProfile {
  name: string;
  emoji: string;
  soils: SoilType[];
  water: WaterLevel[];
  phRange: [number, number];
  tempRange: [number, number];
  rainRange: [number, number];
  npkIdeal: { n: number; p: number; k: number };
  yieldPerAcre: number;     // quintals
  marketPricePerQuintal: number; // ₹ (today's mandi price)
  costPerAcre: number;      // ₹
  waterDependence: number;  // 0-1 (1 = very thirsty)
  growthDays: number;       // crop duration sowing → harvest
  // Expected price drift at harvest vs today (e.g. 0.05 = +5%, -0.08 = -8%)
  // Driven by historical seasonality of arrivals at harvest peak.
  harvestPriceTrend: number;
  // Volatility band ± around the trend (e.g. 0.06 = ±6%)
  priceVolatility: number;
}

const CROPS: CropProfile[] = [
  { name: "Rice",      emoji: "🌾", soils: ["Clay", "Loamy"],          water: ["High"],            phRange: [5.5, 7],   tempRange: [20, 35], rainRange: [1000, 2500], npkIdeal: { n: 100, p: 50, k: 50 }, yieldPerAcre: 22,  marketPricePerQuintal: 2100, costPerAcre: 28000, waterDependence: 0.95, growthDays: 130, harvestPriceTrend: -0.06, priceVolatility: 0.05 },
  { name: "Wheat",     emoji: "🌿", soils: ["Loamy", "Clay"],          water: ["Medium", "High"],  phRange: [6, 7.5],   tempRange: [10, 25], rainRange: [400, 1100],  npkIdeal: { n: 120, p: 60, k: 40 }, yieldPerAcre: 18,  marketPricePerQuintal: 2300, costPerAcre: 22000, waterDependence: 0.6,  growthDays: 140, harvestPriceTrend: -0.04, priceVolatility: 0.04 },
  { name: "Groundnut", emoji: "🥜", soils: ["Sandy", "Loamy"],         water: ["Low", "Medium"],   phRange: [6, 7.5],   tempRange: [20, 32], rainRange: [400, 900],   npkIdeal: { n: 25, p: 50, k: 75 },  yieldPerAcre: 9,   marketPricePerQuintal: 6200, costPerAcre: 24000, waterDependence: 0.3,  growthDays: 110, harvestPriceTrend: 0.05,  priceVolatility: 0.07 },
  { name: "Cotton",    emoji: "☁️", soils: ["Loamy", "Clay"],          water: ["Medium"],          phRange: [6, 8],     tempRange: [21, 35], rainRange: [500, 1100],  npkIdeal: { n: 100, p: 50, k: 50 }, yieldPerAcre: 7,   marketPricePerQuintal: 7000, costPerAcre: 32000, waterDependence: 0.55, growthDays: 180, harvestPriceTrend: 0.04,  priceVolatility: 0.09 },
  { name: "Maize",     emoji: "🌽", soils: ["Loamy", "Sandy"],         water: ["Medium"],          phRange: [5.5, 7.5], tempRange: [18, 32], rainRange: [500, 1200],  npkIdeal: { n: 120, p: 60, k: 40 }, yieldPerAcre: 24,  marketPricePerQuintal: 2000, costPerAcre: 20000, waterDependence: 0.5,  growthDays: 100, harvestPriceTrend: -0.03, priceVolatility: 0.05 },
  { name: "Sugarcane", emoji: "🎋", soils: ["Loamy", "Clay"],          water: ["High"],            phRange: [6, 7.5],   tempRange: [20, 35], rainRange: [1000, 2000], npkIdeal: { n: 150, p: 60, k: 60 }, yieldPerAcre: 350, marketPricePerQuintal: 320,  costPerAcre: 60000, waterDependence: 0.95, growthDays: 330, harvestPriceTrend: 0.03,  priceVolatility: 0.03 },
  { name: "Pulses",    emoji: "🫘", soils: ["Loamy", "Sandy", "Clay"], water: ["Low", "Medium"],   phRange: [6, 7.5],   tempRange: [18, 30], rainRange: [400, 900],   npkIdeal: { n: 20, p: 40, k: 20 },  yieldPerAcre: 8,   marketPricePerQuintal: 6500, costPerAcre: 18000, waterDependence: 0.25, growthDays: 110, harvestPriceTrend: 0.07,  priceVolatility: 0.08 },
  { name: "Millet",    emoji: "🌾", soils: ["Sandy", "Loamy"],         water: ["Low"],             phRange: [5, 8],     tempRange: [25, 35], rainRange: [300, 700],   npkIdeal: { n: 40, p: 20, k: 20 },  yieldPerAcre: 10,  marketPricePerQuintal: 2400, costPerAcre: 12000, waterDependence: 0.2,  growthDays: 90,  harvestPriceTrend: 0.06,  priceVolatility: 0.06 },
  { name: "Soybean",   emoji: "🌱", soils: ["Loamy", "Clay"],          water: ["Medium"],          phRange: [6, 7.5],   tempRange: [20, 30], rainRange: [600, 1200],  npkIdeal: { n: 30, p: 60, k: 40 },  yieldPerAcre: 12,  marketPricePerQuintal: 4500, costPerAcre: 18000, waterDependence: 0.45, growthDays: 100, harvestPriceTrend: 0.02,  priceVolatility: 0.07 },
  { name: "Tomato",    emoji: "🍅", soils: ["Loamy", "Sandy"],         water: ["Medium", "High"],  phRange: [6, 7],     tempRange: [18, 30], rainRange: [500, 1200],  npkIdeal: { n: 120, p: 80, k: 100 },yieldPerAcre: 180, marketPricePerQuintal: 1500, costPerAcre: 55000, waterDependence: 0.7,  growthDays: 90,  harvestPriceTrend: 0.10,  priceVolatility: 0.18 },
];

export interface CropResult {
  name: string;
  emoji: string;
  suitability: number;       // 0-100
  profit: number;            // ₹/acre — TODAY's price (baseline)
  revenue: number;
  cost: number;
  risk: RiskLevel;
  reason: string;
  // Harvest-time forecast
  growthDays: number;
  harvestDate: string;
  forecastPricePerQuintal: number;
  priceLow: number;
  priceHigh: number;
  harvestRevenue: number;
  harvestProfit: number;
  priceChangePct: number;
}

const inRange = (v: number, [lo, hi]: [number, number]) =>
  v >= lo && v <= hi ? 1 : Math.max(0, 1 - Math.min(Math.abs(v - lo), Math.abs(v - hi)) / ((hi - lo) || 1));

const npkScore = (input: LandInput, ideal: { n: number; p: number; k: number }) => {
  const diff = (a: number, b: number) => 1 - Math.min(1, Math.abs(a - b) / Math.max(b, 1));
  return (diff(input.nitrogen, ideal.n) + diff(input.phosphorus, ideal.p) + diff(input.potassium, ideal.k)) / 3;
};

const addDays = (d: Date, days: number) => {
  const r = new Date(d);
  r.setDate(r.getDate() + days);
  return r;
};

export function recommendCrops(input: LandInput): CropResult[] {
  const today = new Date();
  const wx = input.weather;

  return CROPS.map((c) => {
    // Use live forecast values when available — blend current temp with seasonal mean.
    const effTemp = wx ? (wx.currentTempC * 0.4 + wx.seasonalAvgTempC * 0.6) : input.temperature;
    // Scale forecast rainfall (over forecast window) to the crop growth period.
    const effRain = wx
      ? Math.round((wx.seasonalRainfallMm / 120) * c.growthDays)
      : input.rainfall;

    const soilOk = c.soils.includes(input.soilType) ? 1 : 0.35;
    const waterOk = c.water.includes(input.water) ? 1 : 0.4;
    const phOk = inRange(input.ph, c.phRange);
    const tempOk = inRange(effTemp, c.tempRange);
    const rainOk = inRange(effRain, c.rainRange);
    const npk = npkScore(input, c.npkIdeal);

    const suitability = Math.round(
      (soilOk * 0.18 + waterOk * 0.18 + phOk * 0.16 + tempOk * 0.16 + rainOk * 0.16 + npk * 0.16) * 100
    );

    // Yield scales with suitability
    const yieldFactor = 0.5 + (suitability / 100) * 0.6;
    const effectiveYield = c.yieldPerAcre * yieldFactor;
    const revenue = effectiveYield * c.marketPricePerQuintal;
    const profit = Math.round(revenue - c.costPerAcre);

    // ---- Harvest-time price forecast ----
    // Adverse weather (drought/flood vs crop needs) drives prices up at harvest.
    const rainStress = effRain < c.rainRange[0] * 0.7 ? 0.04 : effRain > c.rainRange[1] * 1.3 ? 0.03 : 0;
    const trend = c.harvestPriceTrend + rainStress;
    const forecastPricePerQuintal = Math.round(c.marketPricePerQuintal * (1 + trend));
    const priceLow = Math.round(forecastPricePerQuintal * (1 - c.priceVolatility));
    const priceHigh = Math.round(forecastPricePerQuintal * (1 + c.priceVolatility));
    const harvestRevenue = Math.round(effectiveYield * forecastPricePerQuintal);
    const harvestProfit = harvestRevenue - c.costPerAcre;
    const priceChangePct = Math.round(trend * 1000) / 10;
    const harvestDate = addDays(today, c.growthDays).toISOString();

    // Risk
    let riskScore = 0;
    if (input.water === "Low" && c.waterDependence > 0.6) riskScore += 2;
    if (input.water === "Medium" && c.waterDependence > 0.8) riskScore += 1;
    if (effRain < c.rainRange[0] * 0.7 || effRain > c.rainRange[1] * 1.3) riskScore += 1;
    if (suitability < 55) riskScore += 1;
    if (c.priceVolatility >= 0.12) riskScore += 1;
    // Terrace plots: penalize bulky/heavy-water crops (sugarcane, rice, cotton)
    if (input.plotType === "Terrace" && (c.waterDependence > 0.85 || c.yieldPerAcre > 100)) riskScore += 2;
    const risk: RiskLevel = riskScore >= 3 ? "High" : riskScore >= 1 ? "Medium" : "Low";

    const reasons: string[] = [];
    if (soilOk === 1) reasons.push(`thrives in ${input.soilType.toLowerCase()} soil`);
    if (waterOk === 1) reasons.push(`matches ${input.water.toLowerCase()} water availability`);
    if (phOk > 0.85) reasons.push(`pH ${input.ph} is optimal`);
    if (tempOk > 0.85) reasons.push(`forecast temp ${Math.round(effTemp)}°C is ideal`);
    if (rainOk > 0.85) reasons.push(`projected rainfall ${effRain}mm fits requirement`);
    if (reasons.length === 0) reasons.push("conditions are partially suitable");
    const reason = `${c.name} ${reasons.slice(0, 3).join(", ")}.`;

    return {
      name: c.name,
      emoji: c.emoji,
      suitability,
      profit,
      revenue: Math.round(revenue),
      cost: c.costPerAcre,
      risk,
      reason,
      growthDays: c.growthDays,
      harvestDate,
      forecastPricePerQuintal,
      priceLow,
      priceHigh,
      harvestRevenue,
      harvestProfit,
      priceChangePct,
    };
  })
    // Rank: LOW RISK FIRST, then by suitability + harvest profit.
    .sort((a, b) => {
      const riskOrder = { Low: 0, Medium: 1, High: 2 } as const;
      if (riskOrder[a.risk] !== riskOrder[b.risk]) return riskOrder[a.risk] - riskOrder[b.risk];
      const score = (r: CropResult) => r.suitability * 0.5 + (r.harvestProfit / 1000) * 0.5;
      return score(b) - score(a);
    });
}

export interface MixedCrop {
  primary: CropResult;
  secondary: CropResult;
  primaryShare: number; // %
  rationale: string;
}

export function suggestMixedCropping(results: CropResult[]): MixedCrop | null {
  if (results.length < 2) return null;
  const top = results[0];
  // Find a complementary crop: different risk profile or lower water need
  const complement =
    results.slice(1).find((r) => r.risk === "Low" && r.name !== top.name) ?? results[1];
  const primaryShare = top.suitability >= complement.suitability + 15 ? 65 : 55;
  return {
    primary: top,
    secondary: complement,
    primaryShare,
    rationale: `Combine ${top.name} (${primaryShare}%) with ${complement.name} (${100 - primaryShare}%) to balance profit with risk diversification and improve soil nutrient cycling.`,
  };
}

export const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export const formatHarvestDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
