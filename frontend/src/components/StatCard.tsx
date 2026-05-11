import type { ReactNode } from "react";

export function StatCard({ label, value, icon, tone = "cyan" }: { label: string; value: ReactNode; icon: ReactNode; tone?: "cyan" | "green" | "rose" | "amber" }) {
  const colors = {
    cyan: "text-cyanx",
    green: "text-mintx",
    rose: "text-dangerx",
    amber: "text-amberx"
  };
  return (
    <div className="glass rounded-lg p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{label}</p>
        <div className={colors[tone]}>{icon}</div>
      </div>
      <div className="mt-3 text-3xl font-bold text-white">{value}</div>
    </div>
  );
}
