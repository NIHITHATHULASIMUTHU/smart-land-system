import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ClipboardList, Sprout, Droplets, Wrench, Beaker, Users, PackageOpen } from "lucide-react";
import { formatINR, type CropResult, type LandInput } from "@/lib/cropEngine";

interface Props {
  crop: CropResult;
  input: LandInput;
}

interface LineItem {
  icon: React.ComponentType<{ className?: string }>;
  category: string;
  detail: string;
  rate: string;
  qty: string;
  amount: number;
}

const SQFT_PER_ACRE = 43560;

function buildPlan(crop: CropResult, input: LandInput): { items: LineItem[]; total: number; areaLabel: string } {
  const isTerrace = input.plotType === "Terrace";
  const sqft = input.areaUnit === "sqft" ? input.areaAcres : input.areaAcres * SQFT_PER_ACRE;
  const acres = input.areaUnit === "acre" ? input.areaAcres : input.areaAcres / SQFT_PER_ACRE;
  const areaLabel = isTerrace ? `${Math.round(sqft)} sq ft` : `${acres.toFixed(2)} acre`;

  if (isTerrace) {
    // crop.cost is total terrace cost (costPerSqft * usableSqft from engine)
    const usable = Math.max(1, sqft * 0.8);
    const total = crop.cost;
    const seedAmt = Math.round(total * 0.15);
    const soilAmt = Math.round(total * 0.35);
    const containerAmt = Math.round(total * 0.20);
    const fertAmt = Math.round(total * 0.10);
    const waterAmt = Math.round(total * 0.10);
    const setupAmt = total - seedAmt - soilAmt - containerAmt - fertAmt - waterAmt;

    const items: LineItem[] = [
      { icon: Sprout, category: "Seeds / saplings", detail: `${crop.name} starter packs`, rate: `₹${Math.round(seedAmt / Math.max(1, usable / 4))}/pack`, qty: `${Math.ceil(usable / 4)} packs`, amount: seedAmt },
      { icon: PackageOpen, category: "Potting soil / cocopeat", detail: "Enriched garden mix", rate: "₹15 / kg", qty: `${Math.ceil(usable * 1.5)} kg`, amount: soilAmt },
      { icon: Wrench, category: "Containers / grow-bags", detail: "15–18 inch grow-bags", rate: "₹40 / bag", qty: `${Math.ceil(usable / 2)} bags`, amount: containerAmt },
      { icon: Beaker, category: "Fertilizer (organic)", detail: "Vermicompost + neem cake", rate: "₹25 / kg", qty: `${Math.ceil(usable * 0.4)} kg`, amount: fertAmt },
      { icon: Droplets, category: "Water (season)", detail: "Drip / hand watering", rate: "₹0.05 / L", qty: `${Math.ceil(usable * 30)} L`, amount: waterAmt },
      { icon: Users, category: "Setup & misc", detail: "Trays, labels, tools", rate: "lump sum", qty: "1 kit", amount: setupAmt },
    ];
    return { items, total, areaLabel };
  }

  // Field plan — crop.cost is per-acre
  const total = Math.round(crop.cost * acres);
  const seedAmt = Math.round(total * 0.12);
  const fertAmt = Math.round(total * 0.25);
  const waterAmt = Math.round(total * 0.18);
  const laborAmt = Math.round(total * 0.28);
  const machineryAmt = Math.round(total * 0.12);
  const setupAmt = total - seedAmt - fertAmt - waterAmt - laborAmt - machineryAmt;

  // Indicative seed rates (kg/acre)
  const seedRate: Record<string, number> = {
    Rice: 25, Wheat: 40, Groundnut: 40, Cotton: 4, Maize: 8,
    Sugarcane: 1500, Pulses: 12, Millet: 4, Soybean: 30, Tomato: 0.1,
  };
  const sRate = seedRate[crop.name] ?? 10;

  const items: LineItem[] = [
    { icon: Sprout, category: "Seeds", detail: `${crop.name} certified seed`, rate: `₹${Math.round(seedAmt / Math.max(0.01, sRate * acres))}/kg`, qty: `${(sRate * acres).toFixed(1)} kg`, amount: seedAmt },
    { icon: Beaker, category: "Fertilizer & nutrients", detail: "NPK + micronutrients", rate: "₹35 / kg", qty: `${Math.ceil((fertAmt / 35))} kg`, amount: fertAmt },
    { icon: Droplets, category: "Water / irrigation", detail: "Pump, channels, electricity", rate: "₹250 / hr", qty: `${Math.ceil(waterAmt / 250)} hr`, amount: waterAmt },
    { icon: Users, category: "Labor", detail: "Sowing, weeding, harvest", rate: "₹450 / day", qty: `${Math.ceil(laborAmt / 450)} person-days`, amount: laborAmt },
    { icon: Wrench, category: "Machinery & ploughing", detail: "Tractor, tiller, sprayer", rate: "₹800 / hr", qty: `${Math.ceil(machineryAmt / 800)} hr`, amount: machineryAmt },
    { icon: PackageOpen, category: "Setup & misc", detail: "Mulch, transport, storage", rate: "lump sum", qty: "—", amount: setupAmt },
  ];
  return { items, total, areaLabel };
}

export const PlantationPlan = ({ crop, input }: Props) => {
  const { items, total, areaLabel } = buildPlan(crop, input);

  return (
    <Card className="p-6 bg-gradient-card shadow-card border-border/60">
      <div className="flex items-start justify-between gap-4 flex-wrap mb-1">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-primary uppercase tracking-wider">
            <ClipboardList className="h-3.5 w-3.5" /> Plantation plan
          </div>
          <h3 className="font-display text-2xl font-semibold text-foreground mt-1">
            {crop.emoji} {crop.name} — setup cost breakdown
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Indicative budget for <span className="font-medium text-foreground">{areaLabel}</span> · {crop.growthDays} days to harvest
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted-foreground uppercase tracking-wider">Total setup</div>
          <div className="font-display text-2xl font-semibold text-foreground">{formatINR(total)}</div>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-border/60 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-secondary/50">
              <TableHead>Item</TableHead>
              <TableHead>Rate</TableHead>
              <TableHead>Quantity</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((it) => {
              const Icon = it.icon;
              return (
                <TableRow key={it.category}>
                  <TableCell>
                    <div className="flex items-start gap-2.5">
                      <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-foreground">{it.category}</div>
                        <div className="text-xs text-muted-foreground">{it.detail}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{it.rate}</TableCell>
                  <TableCell className="text-sm text-foreground">{it.qty}</TableCell>
                  <TableCell className="text-right font-semibold text-foreground">{formatINR(it.amount)}</TableCell>
                </TableRow>
              );
            })}
            <TableRow className="bg-primary/5">
              <TableCell colSpan={3} className="font-semibold text-foreground">Total estimated setup cost</TableCell>
              <TableCell className="text-right font-display text-lg font-semibold text-primary">{formatINR(total)}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      <div className="grid sm:grid-cols-3 gap-3 mt-4">
        <div className="rounded-xl bg-secondary/60 p-3">
          <div className="text-xs text-muted-foreground">Projected revenue</div>
          <div className="font-display text-base font-semibold text-foreground">{formatINR(crop.harvestRevenue * (input.plotType === "Field" ? (input.areaUnit === "acre" ? input.areaAcres : input.areaAcres / SQFT_PER_ACRE) : 1))}</div>
        </div>
        <div className="rounded-xl bg-secondary/60 p-3">
          <div className="text-xs text-muted-foreground">Net profit at harvest</div>
          <div className="font-display text-base font-semibold text-success">
            {formatINR(crop.harvestProfit * (input.plotType === "Field" ? (input.areaUnit === "acre" ? input.areaAcres : input.areaAcres / SQFT_PER_ACRE) : 1))}
          </div>
        </div>
        <div className="rounded-xl bg-secondary/60 p-3">
          <div className="text-xs text-muted-foreground">ROI</div>
          <div className="font-display text-base font-semibold text-foreground">
            {Math.round(((crop.harvestProfit / Math.max(1, crop.cost)) * 100))}%
          </div>
        </div>
      </div>

      <p className="text-[11px] text-muted-foreground mt-3 leading-relaxed">
        Rates are indicative averages for Indian markets and may vary by region, season, and supplier. Consult your local agri-extension officer for precise quotations.
      </p>
    </Card>
  );
};
