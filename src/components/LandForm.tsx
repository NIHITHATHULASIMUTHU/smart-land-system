import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Sprout, Loader2, MapPin, Crosshair, CloudSun } from "lucide-react";
import { toast } from "sonner";
import type { LandInput, SoilType, WaterLevel, LandLocation, WeatherForecast } from "@/lib/cropEngine";
import { fetchWeather, geocodePlace, type WeatherSnapshot } from "@/lib/weather";

interface Props {
  onAnalyze: (input: LandInput) => void;
  loading?: boolean;
}

const defaults: LandInput = {
  location: { label: "", source: "manual" },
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

  const update = <K extends keyof LandInput>(key: K, value: LandInput[K]) =>
    setData((d) => ({ ...d, [key]: value }));

  const setLocation = (loc: LandLocation) => update("location", loc);

  const loadWeatherFor = async (lat: number, lon: number) => {
    setFetchingWx(true);
    try {
      const snap = await fetchWeather(lat, lon);
      setWx(snap);
      // Auto-fill temperature & rainfall fields with live data
      setData((d) => ({
        ...d,
        temperature: snap.currentTempC,
        rainfall: snap.seasonalRainfallMm,
      }));
      toast.success(`Weather loaded · ${snap.currentTempC}°C, ~${snap.seasonalRainfallMm}mm projected`);
    } catch (e) {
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

  const numField = (key: keyof LandInput, label: string, suffix?: string, step = "1") => (
    <div className="space-y-2">
      <Label htmlFor={key} className="text-sm font-medium">
        {label} {suffix && <span className="text-muted-foreground font-normal">({suffix})</span>}
      </Label>
      <Input
        id={key}
        type="number"
        step={step}
        value={data[key] as number}
        onChange={(e) => update(key, Number(e.target.value) as never)}
        className="bg-background"
      />
    </div>
  );

  return (
    <Card className="p-6 md:p-8 shadow-card border-border/60 bg-gradient-card">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
          <Sprout className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-semibold text-foreground">Analyze your land</h2>
          <p className="text-sm text-muted-foreground">Enter soil, water and climate details</p>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!data.location.label.trim()) {
            toast.error("Please set a location (use GPS or enter manually)");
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
        <div className="sm:col-span-2 space-y-2">
          <Label className="text-sm font-medium flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-primary" /> Field Location
          </Label>
          <div className="flex gap-2">
            <Input
              placeholder="City / village (e.g. Nashik)"
              value={data.location.label}
              onChange={(e) =>
                setLocation({
                  label: e.target.value,
                  source: "manual",
                  lat: undefined,
                  lon: undefined,
                })
              }
              onBlur={() => {
                if (data.location.source === "manual" && data.location.label.trim() && !data.location.lat) {
                  resolveManualLocation();
                }
              }}
              className="bg-background flex-1"
            />
            <Button
              type="button"
              variant="outline"
              onClick={useGps}
              disabled={locating || fetchingWx}
              className="shrink-0"
            >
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
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-medium">Soil Type</Label>
          <Select value={data.soilType} onValueChange={(v) => update("soilType", v as SoilType)}>
            <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Sandy">Sandy</SelectItem>
              <SelectItem value="Clay">Clay</SelectItem>
              <SelectItem value="Loamy">Loamy</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-medium">Water Availability</Label>
          <Select value={data.water} onValueChange={(v) => update("water", v as WaterLevel)}>
            <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Low">Low</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="High">High</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {numField("nitrogen", "Nitrogen (N)", "kg/ha")}
        {numField("phosphorus", "Phosphorus (P)", "kg/ha")}
        {numField("potassium", "Potassium (K)", "kg/ha")}
        {numField("ph", "Soil pH", "0–14", "0.1")}
        {numField("temperature", "Temperature", "°C")}
        {numField("rainfall", "Rainfall", "mm")}

        <div className="sm:col-span-2 pt-2">
          <Button type="submit" variant="hero" size="lg" className="w-full" disabled={loading || fetchingWx}>
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Analyzing…</> : "Get AI recommendations"}
          </Button>
        </div>
      </form>
    </Card>
  );
};
