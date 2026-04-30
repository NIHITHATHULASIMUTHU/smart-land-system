import { Card } from "@/components/ui/card";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import type { CropResult } from "@/lib/cropEngine";

interface Props {
  results: CropResult[];
}

export const ProfitChart = ({ results }: Props) => {
  const data = results.slice(0, 6).map((r) => ({
    name: r.name,
    today: Math.round(r.profit / 1000),
    harvest: Math.round(r.harvestProfit / 1000),
  }));

  return (
    <Card className="p-6 bg-gradient-card shadow-card border-border/60">
      <h3 className="font-display text-xl font-semibold text-foreground mb-1">
        Profit forecast: today vs harvest
      </h3>
      <p className="text-sm text-muted-foreground mb-5">
        Predicted ₹/acre profit (in thousands) at current vs forecasted harvest-time prices
      </p>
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
              formatter={(value: number, key: string) => [
                `₹${value}k / acre`,
                key === "today" ? "Profit today" : "Profit at harvest",
              ]}
            />
            <Legend
              wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
              formatter={(v) => (v === "today" ? "Profit today" : "Profit at harvest")}
            />
            <Bar dataKey="today" fill="hsl(var(--primary-glow))" radius={[6, 6, 0, 0]} />
            <Bar dataKey="harvest" fill="hsl(var(--accent))" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
