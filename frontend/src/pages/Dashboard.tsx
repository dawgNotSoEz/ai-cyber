import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, FileWarning, Timer } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { StatCard } from "../components/StatCard";
import { api } from "../services/api";
import { titleCase } from "../lib/utils";

const fallback = {
  incidents: { total: 0, open: 0, critical: 0, resolved: 0 },
  severityDistribution: {},
  categoryDistribution: {},
  analystPerformance: [],
  monthlyTrend: []
};

export function Dashboard() {
  const { data } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => (await api.get("/dashboard/stats")).data.data,
    retry: false
  });
  const stats = data ?? fallback;
  const severityData = Object.entries(stats.severityDistribution).map(([name, value]) => ({ name, value }));
  const categoryData = Object.entries(stats.categoryDistribution).map(([name, value]) => ({ name: titleCase(name), value }));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total incidents" value={stats.incidents.total} icon={<FileWarning />} />
        <StatCard label="Open incidents" value={stats.incidents.open} icon={<Timer />} tone="amber" />
        <StatCard label="Critical incidents" value={stats.incidents.critical} icon={<AlertTriangle />} tone="rose" />
        <StatCard label="Resolved incidents" value={stats.incidents.resolved} icon={<CheckCircle2 />} tone="green" />
      </div>
      <div className="grid gap-6 xl:grid-cols-5">
        <div className="glass rounded-lg p-5 xl:col-span-3">
          <h2 className="mb-4 text-lg font-semibold">Monthly incident trend</h2>
          <div className="h-72">
            <ResponsiveContainer>
              <LineChart data={stats.monthlyTrend}>
                <CartesianGrid stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="month" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid rgba(125,211,252,.2)" }} />
                <Line dataKey="created" stroke="#22d3ee" strokeWidth={3} />
                <Line dataKey="resolved" stroke="#34d399" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="glass rounded-lg p-5 xl:col-span-2">
          <h2 className="mb-4 text-lg font-semibold">Attack type distribution</h2>
          <div className="h-72">
            <ResponsiveContainer>
              <PieChart>
                <Pie dataKey="value" data={categoryData} outerRadius={95} label>
                  {categoryData.map((_, index) => (
                    <Cell key={index} fill={["#22d3ee", "#34d399", "#fbbf24", "#fb7185", "#a78bfa"][index % 5]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid rgba(125,211,252,.2)" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div className="glass rounded-lg p-5">
        <h2 className="mb-4 text-lg font-semibold">Severity bar graph</h2>
        <div className="h-72">
          <ResponsiveContainer>
            <BarChart data={severityData}>
              <CartesianGrid stroke="rgba(148,163,184,0.18)" />
              <XAxis dataKey="name" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid rgba(125,211,252,.2)" }} />
              <Bar dataKey="value" fill="#22d3ee" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
