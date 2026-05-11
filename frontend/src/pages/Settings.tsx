export function Settings() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="glass rounded-lg p-6">
        <h2 className="text-xl font-semibold">System settings</h2>
        <div className="mt-5 space-y-4">
          {["Critical incident email alerts", "Evidence retention enforcement", "Deadline exceeded notifications"].map((setting) => (
            <label className="flex items-center justify-between rounded-lg border border-line p-4" key={setting}>
              <span>{setting}</span>
              <input type="checkbox" defaultChecked className="h-5 w-5 accent-cyan-300" />
            </label>
          ))}
        </div>
      </section>
      <section className="glass rounded-lg p-6">
        <h2 className="text-xl font-semibold">Railway environment</h2>
        <pre className="mt-5 overflow-auto rounded-lg border border-line bg-slate-950/70 p-4 text-xs text-slate-300">{`VITE_API_URL=https://your-backend.railway.app/api
DATABASE_URL=postgresql://...
JWT_ACCESS_SECRET=...
JWT_REFRESH_SECRET=...`}</pre>
      </section>
    </div>
  );
}
