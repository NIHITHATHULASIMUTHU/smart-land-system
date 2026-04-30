import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { TrendingUp, ShieldAlert, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatINR, type CropResult } from "@/lib/cropEngine";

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
          Most Profitable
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

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="rounded-xl bg-secondary/60 p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
              <TrendingUp className="h-3.5 w-3.5" /> Expected Profit
            </div>
            <div className="font-display text-lg font-semibold text-primary">
              {formatINR(crop.profit)}
            </div>
            <div className="text-[11px] text-muted-foreground">per acre</div>
          </div>
          <div className="rounded-xl bg-secondary/60 p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
              <ShieldAlert className="h-3.5 w-3.5" /> Risk Level
            </div>
            <Badge variant="outline" className={cn("font-semibold border", riskStyles[crop.risk])}>
              {crop.risk}
            </Badge>
          </div>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed pt-1 border-t border-border/60 mt-2">
          {crop.reason}
        </p>
      </div>
    </Card>
  );
};
