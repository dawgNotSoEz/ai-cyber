import { FileDown, Trophy } from "lucide-react";
import { Button } from "../components/Button";

export function Reports() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="glass rounded-lg p-6">
        <h2 className="mb-3 flex items-center gap-2 text-xl font-semibold"><FileDown /> Executive incident report</h2>
        <p className="text-sm leading-6 text-slate-300">Generate board-ready summaries with incident timeline, AI reasoning, evidence hashes, response actions, and audit log references.</p>
        <Button className="mt-5">Export PDF</Button>
      </section>
      <section className="glass rounded-lg p-6">
        <h2 className="mb-3 flex items-center gap-2 text-xl font-semibold"><Trophy /> Analyst leaderboard</h2>
        <div className="space-y-3 text-sm">
          {["Maya Iyer", "Alex Morgan", "Riya Shah"].map((name, index) => (
            <div className="flex items-center justify-between rounded-lg border border-line p-3" key={name}>
              <span>{index + 1}. {name}</span>
              <span className="text-cyanx">{24 - index * 4} resolved</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
