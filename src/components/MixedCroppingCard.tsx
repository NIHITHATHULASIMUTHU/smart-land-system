import { Card } from "@/components/ui/card";
import { Layers, Lightbulb } from "lucide-react";
import type { MixedCrop } from "@/lib/cropEngine";

export const MixedCroppingCard = ({ mix }: { mix: MixedCrop }) => {
  const { primary, secondary, primaryShare, rationale } = mix;
  return (
    <Card className="p-6 md:p-7 bg-gradient-leaf text-primary-foreground shadow-card border-0 overflow-hidden relative">
      <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
      <div className="relative">
        <div className="flex items-center gap-2 text-sm font-medium opacity-90">
          <Layers className="h-4 w-4" />
          Suggested Mixed Cropping
        </div>
        <h3 className="font-display text-2xl md:text-3xl font-semibold mt-2">
          {primaryShare}% {primary.name} {primary.emoji} + {100 - primaryShare}% {secondary.name} {secondary.emoji}
        </h3>

        <div className="mt-5 h-3 rounded-full bg-white/20 overflow-hidden flex">
          <div className="bg-white/90" style={{ width: `${primaryShare}%` }} />
          <div className="bg-accent" style={{ width: `${100 - primaryShare}%` }} />
        </div>

        <div className="flex items-start gap-2 mt-5 text-sm opacity-95 leading-relaxed">
          <Lightbulb className="h-4 w-4 mt-0.5 shrink-0" />
          <p>{rationale}</p>
        </div>
      </div>
    </Card>
  );
};
