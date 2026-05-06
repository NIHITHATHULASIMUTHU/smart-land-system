import { useMemo, useState } from "react";
import { LandForm } from "@/components/LandForm";
import { CropCard } from "@/components/CropCard";
import { ProfitChart } from "@/components/ProfitChart";
import { MixedCroppingCard } from "@/components/MixedCroppingCard";
import { PlantationPlan } from "@/components/PlantationPlan";
import { recommendCrops, suggestMixedCropping, type LandInput, type CropResult, type LandLocation } from "@/lib/cropEngine";
import { Leaf, Brain, BarChart3, MapPin, Crosshair } from "lucide-react";
import heroImg from "@/assets/hero-fields.jpg";

const Index = () => {
  const [results, setResults] = useState<CropResult[] | null>(null);
  const [analyzedLocation, setAnalyzedLocation] = useState<LandLocation | null>(null);
  const [analyzedInput, setAnalyzedInput] = useState<LandInput | null>(null);
  const [loading, setLoading] = useState(false);

  const handleAnalyze = (input: LandInput) => {
    setLoading(true);
    setTimeout(() => {
      setResults(recommendCrops(input));
      setAnalyzedLocation(input.location);
      setAnalyzedInput(input);
      setLoading(false);
      setTimeout(() => {
        document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    }, 600);
  };

  const mix = useMemo(() => (results ? suggestMixedCropping(results) : null), [results]);
  const top3 = results?.slice(0, 3) ?? [];
  const others = results?.slice(3) ?? [];

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <header className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={heroImg}
            alt="Aerial view of green farmland fields"
            width={1600}
            height={896}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-primary/85 via-primary/70 to-background" />
        </div>

        <div className="relative container mx-auto px-4 pt-10 pb-20 md:pt-14 md:pb-28">
          <div className="flex items-center gap-2 text-primary-foreground/90 text-sm font-medium">
            <div className="h-8 w-8 rounded-lg bg-white/15 backdrop-blur flex items-center justify-center">
              <Leaf className="h-4 w-4" />
            </div>
            Smart Land Intelligence
          </div>

          <div className="max-w-3xl mt-8">
            <h1 className="font-display text-4xl md:text-6xl font-semibold text-primary-foreground leading-[1.05] tracking-tight">
              Grow what your land grows best.
            </h1>
            <p className="mt-5 text-lg text-primary-foreground/85 max-w-2xl leading-relaxed">
              AI-powered crop recommendations using soil chemistry, water availability and climate —
              ranked by suitability, profit, and risk.
            </p>

            <div className="mt-8 flex flex-wrap gap-6 text-primary-foreground/90 text-sm">
              <div className="flex items-center gap-2"><Brain className="h-4 w-4" /> ML-driven scoring</div>
              <div className="flex items-center gap-2"><BarChart3 className="h-4 w-4" /> Profit forecasting</div>
              <div className="flex items-center gap-2"><Leaf className="h-4 w-4" /> Mixed cropping suggestions</div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 -mt-12 md:-mt-16 relative pb-20">
        <div className="grid lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2">
            <LandForm onAnalyze={handleAnalyze} loading={loading} />
          </div>

          <div className="lg:col-span-3" id="results">
            {!results ? (
              <div className="h-full min-h-[400px] rounded-2xl border-2 border-dashed border-border bg-card/50 flex flex-col items-center justify-center text-center p-10">
                <div className="text-5xl mb-4">🌱</div>
                <h3 className="font-display text-2xl font-semibold text-foreground">Your recommendations will appear here</h3>
                <p className="text-muted-foreground mt-2 max-w-sm">
                  Fill in your land details and let our AI rank the most suitable and profitable crops.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <div>
                  <div className="flex items-baseline justify-between mb-2">
                    <h2 className="font-display text-3xl font-semibold text-foreground">Top recommendations</h2>
                    <span className="text-sm text-muted-foreground">{results.length} crops analyzed</span>
                  </div>
                  {analyzedLocation && (
                    <div className="flex items-center gap-1.5 mb-4 text-sm text-muted-foreground">
                      {analyzedLocation.source === "gps" ? (
                        <Crosshair className="h-3.5 w-3.5 text-primary" />
                      ) : (
                        <MapPin className="h-3.5 w-3.5 text-primary" />
                      )}
                      <span>
                        {analyzedLocation.label}
                        <span className="ml-1.5 text-xs opacity-70">
                          ({analyzedLocation.source === "gps" ? "GPS" : "manual"})
                        </span>
                      </span>
                    </div>
                  )}
                  <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
                    {top3.map((c, i) => (
                      <CropCard key={c.name} crop={c} rank={i + 1} isBest={i === 0} />
                    ))}
                  </div>
                </div>

                {mix && <MixedCroppingCard mix={mix} />}

                {results[0] && analyzedInput && (
                  <PlantationPlan crop={results[0]} input={analyzedInput} />
                )}

                <ProfitChart results={results} />

                {others.length > 0 && (
                  <div>
                    <h3 className="font-display text-xl font-semibold text-foreground mb-3">Other viable options</h3>
                    <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
                      {others.map((c, i) => (
                        <CropCard key={c.name} crop={c} rank={i + 4} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-border/60 py-8 bg-secondary/30">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          Smart Land Intelligence • Recommendations are estimates based on agronomic models and sample market data.
        </div>
      </footer>
    </div>
  );
};

export default Index;
