import { Card } from "@/components/ui/card";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";
import type { CropResult } from "@/lib/cropEngine";

interface Props {
  results: CropResult[];
}

export const ProfitChart = ({ results }: Props) => {
  const data = results.slice(0, 6).map((r) => ({
    name: r.name,
    profit: Math.round(r.profit / 1000),
    suitability: r.suitability,
  }));

  return (
    <Card className="p-6 bg-gradient-card shadow-card border-border/60">
      <h3 className="font-display text-xl font-semibold text-foreground mb-1">Profit comparison</h3>
      <p className="text-sm text-muted-foreground mb-5">Estimated profit per acre (in ₹ thousands)</p>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="name" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
            <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "0.75rem",
                boxShadow: "var(--shadow-card)",
              }}
              formatter={(value: number) => [`₹${value}k / acre`, "Profit"]}
            />
            <Bar dataKey="profit" radius={[8, 8, 0, 0]}>
              {data.map((d, i) => (
                <Cell key={i} fill={i === 0 ? "hsl(var(--accent))" : "hsl(var(--primary-glow))"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
