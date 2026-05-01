import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Sprout, Loader2, MapPin, Crosshair, CloudSun, FlaskConical, Mountain, Wheat } from "lucide-react";
import { toast } from "sonner";
import type { LandInput, WaterLevel, LandLocation, WeatherForecast, PlotType } from "@/lib/cropEngine";
import { fetchWeather, geocodePlace, type WeatherSnapshot } from "@/lib/weather";
import { inferSoilFromLocation, type InferredSoil } from "@/lib/soilInference";

interface Props {
  onAnalyze: (input: LandInput) => void;
  loading?: boolean;
}

const defaults: LandInput = {
  location: { label: "", source: "manual" },
  plotType: "Field",
  areaAcres: 1,
  areaUnit: "acre",
  soilType: "Loamy",
  nitrogen: 80,
  phosphorus: 45,
  potassium: 50,
  ph: 6.5,
  water: "Medium",
  temperature: 26,
  rainfall: 800,
};

export const LandForm = ({ onAnalyze, loading }: Props) => {
  const [data, setData] = useState<LandInput>(defaults);
  const [locating, setLocating] = useState(false);
  const [fetchingWx, setFetchingWx] = useState(false);
  const [wx, setWx] = useState<WeatherSnapshot | null>(null);
  const [soil, setSoil] = useState<InferredSoil | null>(null);

  const update = <K extends keyof LandInput>(key: K, value: LandInput[K]) =>
    setData((d) => ({ ...d, [key]: value }));

  const setLocation = (loc: LandLocation) => update("location", loc);

  const applyInferredSoil = (lat: number, lon: number, snap: WeatherSnapshot) => {
    const inferred = inferSoilFromLocation({
      lat,
      lon,
      seasonalRainfallMm: snap.seasonalRainfallMm,
      seasonalAvgTempC: snap.seasonalAvgTempC,
    });
    setSoil(inferred);
    setData((d) => ({
      ...d,
      soilType: inferred.soilType,
      nitrogen: inferred.nitrogen,
      phosphorus: inferred.phosphorus,
      potassium: inferred.potassium,
      ph: inferred.ph,
      soilRegion: inferred.region,
      organicCarbonPct: inferred.organicCarbonPct,
    }));
    toast.success(`Soil analyzed: ${inferred.soilType} · pH ${inferred.ph}`);
  };

  const loadWeatherFor = async (lat: number, lon: number) => {
    setFetchingWx(true);
    try {
      const snap = await fetchWeather(lat, lon);
      setWx(snap);
      setData((d) => ({ ...d, temperature: snap.currentTempC, rainfall: snap.seasonalRainfallMm }));
      toast.success(`Weather loaded · ${snap.currentTempC}°C, ~${snap.seasonalRainfallMm}mm projected`);
      applyInferredSoil(lat, lon, snap);
    } catch {
      toast.error("Could not load weather forecast");
    } finally {
      setFetchingWx(false);
    }
  };

  const useGps = () => {
    if (!("geolocation" in navigator)) {
      toast.error("GPS is not available on this device");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = +pos.coords.latitude.toFixed(4);
        const lon = +pos.coords.longitude.toFixed(4);
        setLocation({ label: `${lat}°, ${lon}°`, source: "gps", lat, lon });
        toast.success("Location captured from GPS");
        setLocating(false);
        await loadWeatherFor(lat, lon);
      },
      (err) => {
        toast.error(err.message || "Could not access your location");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const resolveManualLocation = async () => {
    const q = data.location.label.trim();
    if (!q) {
      toast.error("Enter a place name first");
      return;
    }
    setFetchingWx(true);
    try {
      const geo = await geocodePlace(q);
      if (!geo) {
        toast.error(`Could not find "${q}"`);
        setFetchingWx(false);
        return;
      }
      setLocation({ label: geo.label, source: "manual", lat: geo.lat, lon: geo.lon });
      await loadWeatherFor(geo.lat, geo.lon);
    } catch {
      toast.error("Failed to look up location");
      setFetchingWx(false);
    }
  };

  return (
    <Card className="p-6 md:p-8 shadow-card border-border/60 bg-gradient-card">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
          <Sprout className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-semibold text-foreground">Analyze your land</h2>
          <p className="text-sm text-muted-foreground">Location → AI infers soil & climate automatically</p>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!data.location.label.trim()) {
            toast.error("Please set a location (use GPS or enter manually)");
            return;
          }
          if (!data.location.lat || !soil) {
            toast.error("Wait for the location & soil analysis to finish");
            return;
          }
          if (!data.areaAcres || data.areaAcres <= 0) {
            toast.error("Enter a valid area");
            return;
          }
          const weather: WeatherForecast | undefined = wx
            ? {
                currentTempC: wx.currentTempC,
                seasonalAvgTempC: wx.seasonalAvgTempC,
                seasonalRainfallMm: wx.seasonalRainfallMm,
                fetchedAt: wx.fetchedAt,
              }
            : undefined;
          onAnalyze({ ...data, weather });
        }}
        className="grid grid-cols-1 sm:grid-cols-2 gap-5"
      >
        {/* Step 1: Location */}
        <div className="sm:col-span-2 space-y-2">
          <Label className="text-sm font-medium flex items-center gap-1.5">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">1</span>
            <MapPin className="h-3.5 w-3.5 text-primary" /> Field Location
          </Label>
          <div className="flex gap-2">
            <Input
              placeholder="City / village (e.g. Nashik)"
              value={data.location.label}
              onChange={(e) =>
                setLocation({ label: e.target.value, source: "manual", lat: undefined, lon: undefined })
              }
              onBlur={() => {
                if (data.location.source === "manual" && data.location.label.trim() && !data.location.lat) {
                  resolveManualLocation();
                }
              }}
              className="bg-background flex-1"
            />
            <Button type="button" variant="outline" onClick={useGps} disabled={locating || fetchingWx} className="shrink-0">
              {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}
              Use GPS
            </Button>
          </div>
          {data.location.lat != null && (
            <p className="text-[11px] text-muted-foreground">
              📍 {data.location.label} · {data.location.lat}°, {data.location.lon}°
            </p>
          )}

          {(fetchingWx || wx) && (
            <div className="mt-2 rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-primary mb-1">
                <CloudSun className="h-3.5 w-3.5" />
                {fetchingWx ? "Fetching live weather…" : "Live weather & seasonal forecast"}
              </div>
              {wx && (
                <div className="grid grid-cols-3 gap-2 text-muted-foreground">
                  <div><span className="font-semibold text-foreground">{wx.currentTempC}°C</span><div>now</div></div>
                  <div><span className="font-semibold text-foreground">{wx.seasonalAvgTempC}°C</span><div>{wx.forecastDays}-day avg</div></div>
                  <div><span className="font-semibold text-foreground">{wx.seasonalRainfallMm} mm</span><div>~120-day rain</div></div>
                </div>
              )}
            </div>
          )}

          {soil && (
            <div className="mt-2 rounded-lg border border-accent/30 bg-accent/5 p-3 text-xs">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 font-semibold text-foreground">
                  <FlaskConical className="h-3.5 w-3.5 text-accent" />
                  AI soil analysis
                </div>
                <span className="text-[10px] text-muted-foreground">{soil.confidence}% confidence</span>
              </div>
              <div className="text-foreground font-medium">{soil.soilType} soil · {soil.region}</div>
              <div className="grid grid-cols-4 gap-2 mt-2 text-muted-foreground">
                <div><span className="font-semibold text-foreground">{soil.nitrogen}</span><div>N kg/ha</div></div>
                <div><span className="font-semibold text-foreground">{soil.phosphorus}</span><div>P kg/ha</div></div>
                <div><span className="font-semibold text-foreground">{soil.potassium}</span><div>K kg/ha</div></div>
                <div><span className="font-semibold text-foreground">{soil.ph}</span><div>pH</div></div>
              </div>
              <div className="text-[10px] text-muted-foreground mt-1.5">
                Organic carbon ≈ {soil.organicCarbonPct}%
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-medium flex items-center gap-1.5">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">2</span>
            Plot Type
          </Label>
          <Select
            value={data.plotType}
            onValueChange={(v) => {
              const pt = v as PlotType;
              setData((d) => ({
                ...d,
                plotType: pt,
                areaUnit: pt === "Terrace" ? "sqft" : "acre",
                areaAcres: pt === "Terrace" ? 100 : 1, // 100 sqft default for terrace
              }));
            }}
          >
            <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Field">
                <span className="flex items-center gap-2"><Wheat className="h-3.5 w-3.5" /> Field (open farmland)</span>
              </SelectItem>
              <SelectItem value="Terrace">
                <span className="flex items-center gap-2"><Mountain className="h-3.5 w-3.5" /> Home terrace garden</span>
              </SelectItem>
            </SelectContent>
          </Select>
          {data.plotType === "Terrace" && (
            <p className="text-[11px] text-muted-foreground">
              🏠 Rooftop / balcony · we'll suggest vegetables, greens & herbs.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="areaAcres" className="text-sm font-medium">
            Area{" "}
            <span className="text-muted-foreground font-normal">
              ({data.plotType === "Terrace" ? "sq ft" : "acres"})
            </span>
          </Label>
          <Input
            id="areaAcres"
            type="number"
            min={data.plotType === "Terrace" ? "1" : "0.05"}
            step={data.plotType === "Terrace" ? "1" : "0.05"}
            value={data.areaAcres}
            onChange={(e) => update("areaAcres", Number(e.target.value))}
            className="bg-background"
          />
          {data.plotType === "Terrace" && (
            <p className="text-[11px] text-muted-foreground">
              Tip: a small balcony ≈ 30 sq ft, a typical terrace ≈ 200–600 sq ft.
            </p>
          )}
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label className="text-sm font-medium">Water Availability</Label>
          <Select value={data.water} onValueChange={(v) => update("water", v as WaterLevel)}>
            <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Low">Low — rain-fed only</SelectItem>
              <SelectItem value="Medium">Medium — partial irrigation</SelectItem>
              <SelectItem value="High">High — full irrigation</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="sm:col-span-2 pt-2">
          <Button type="submit" variant="hero" size="lg" className="w-full" disabled={loading || fetchingWx}>
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Analyzing…</> : "Get AI recommendations"}
          </Button>
          <p className="text-[11px] text-muted-foreground text-center mt-2">
            Lowest-risk crops are recommended first.
          </p>
        </div>
      </form>
    </Card>
  );
};
