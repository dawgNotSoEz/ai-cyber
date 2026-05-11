import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck } from "lucide-react";

export function Landing() {
  return (
    <main className="min-h-screen text-white">
      <section className="relative flex min-h-[88vh] items-center overflow-hidden px-6 py-16">
        <div className="absolute inset-0 opacity-30">
          <div className="h-full w-full bg-[linear-gradient(rgba(34,211,238,0.14)_1px,transparent_1px),linear-gradient(90deg,rgba(34,211,238,0.14)_1px,transparent_1px)] bg-[size:48px_48px]" />
        </div>
        <div className="relative mx-auto max-w-6xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-300/10 px-4 py-2 text-sm text-cyanx">
            <ShieldCheck size={16} />
            AI-powered cyber incident command
          </div>
          <h1 className="max-w-4xl text-5xl font-black leading-tight sm:text-7xl">SentinelX</h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
            Detect, report, assign, investigate, and resolve cybersecurity incidents with an enterprise SOC workflow, forensic evidence handling, audit trails, and AI-assisted severity analysis.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link className="inline-flex items-center gap-2 rounded-lg bg-cyanx px-5 py-3 font-semibold text-slate-950 shadow-glow" to="/login">
              Open console <ArrowRight size={18} />
            </Link>
            <Link className="inline-flex items-center rounded-lg border border-line px-5 py-3 font-semibold text-slate-200" to="/register">
              Register organization
            </Link>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-4 px-6 pb-12 md:grid-cols-3">
        {["AI severity scoring", "Chain of custody", "Role-based response"].map((item) => (
          <div key={item} className="glass rounded-lg p-5 text-slate-200">
            <p className="font-semibold text-white">{item}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
