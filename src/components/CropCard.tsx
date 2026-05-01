import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { TrendingUp, TrendingDown, ShieldAlert, Sparkles, CalendarDays, LineChart } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatINR, formatHarvestDate, type CropResult } from "@/lib/cropEngine";

interface Props {
  crop: CropResult;
  rank: number;
  isBest?: boolean;
}

const riskStyles: Record<CropResult["risk"], string> = {
  Low: "bg-success/15 text-success border-success/30",
  Medium: "bg-warning/15 text-[hsl(var(--warning))] border-warning/30",
  High: "bg-danger/15 text-danger border-danger/30",
};

export const CropCard = ({ crop, rank, isBest }: Props) => {
  const priceUp = crop.priceChangePct >= 0;
  const TrendIcon = priceUp ? TrendingUp : TrendingDown;

  return (
    <Card
      className={cn(
        "relative p-6 bg-gradient-card shadow-card border-border/60 transition-all hover:-translate-y-1 hover:shadow-glow group overflow-hidden",
        isBest && "ring-2 ring-accent/60"
      )}
    >
      {isBest && (
        <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-gradient-accent text-accent-foreground text-xs font-semibold px-3 py-1.5 rounded-full shadow-soft">
          <Sparkles className="h-3.5 w-3.5" />
          Safest Pick
        </div>
      )}

      <div className="flex items-start gap-4">
        <div className="text-5xl leading-none">{crop.emoji}</div>
        <div className="flex-1 min-w-0">
          <div className="text-xs font-medium text-muted-foreground tracking-wider uppercase">
            Rank #{rank}
          </div>
          <h3 className="font-display text-2xl font-semibold text-foreground">{crop.name}</h3>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        <div>
          <div className="flex justify-between text-sm mb-1.5">
            <span className="text-muted-foreground">Suitability</span>
            <span className="font-semibold text-foreground">{crop.suitability}%</span>
          </div>
          <Progress value={crop.suitability} className="h-2" />
        </div>

        {/* Harvest forecast — predicted profit AT harvest time */}
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wide">
              <Sparkles className="h-3.5 w-3.5" /> Forecast at harvest
            </div>
            <div
              className={cn(
                "flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full",
                priceUp ? "bg-success/15 text-success" : "bg-danger/15 text-danger"
              )}
            >
              <TrendIcon className="h-3 w-3" />
              {priceUp ? "+" : ""}{crop.priceChangePct}% price
            </div>
          </div>
          <div className="font-display text-2xl font-semibold text-foreground">
            {formatINR(crop.harvestProfit)}
          </div>
          <div className="text-[11px] text-muted-foreground mt-0.5">
            projected profit {crop.profitLabel ?? "/ acre at harvest"}
          </div>
          <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-primary/15 text-[11px]">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5" />
              <span>{formatHarvestDate(crop.harvestDate)}</span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground justify-end">
              <LineChart className="h-3.5 w-3.5" />
              <span>₹{crop.priceLow}–{crop.priceHigh}/{crop.priceUnit ?? "qtl"}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-secondary/60 p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
              <TrendingUp className="h-3.5 w-3.5" /> Profit today
            </div>
            <div className="font-display text-base font-semibold text-foreground">
              {formatINR(crop.profit)}
            </div>
            <div className="text-[11px] text-muted-foreground">at current price</div>
          </div>
          <div className="rounded-xl bg-secondary/60 p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
              <ShieldAlert className="h-3.5 w-3.5" /> Risk Level
            </div>
            <Badge variant="outline" className={cn("font-semibold border", riskStyles[crop.risk])}>
              {crop.risk}
            </Badge>
            <div className="text-[11px] text-muted-foreground mt-1">{crop.growthDays}d to harvest</div>
          </div>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed pt-1 border-t border-border/60 mt-2">
          {crop.reason}
        </p>
      </div>
    </Card>
  );
};
