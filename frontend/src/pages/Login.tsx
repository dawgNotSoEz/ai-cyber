import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Shield } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../store/auth";
import { Button } from "../components/Button";

export function Login() {
  const navigate = useNavigate();
  const setSession = useAuth((state) => state.setSession);
  const [email, setEmail] = useState("admin@sentinelx.com");
  const [password, setPassword] = useState("AdminPass123!@#");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const res = await api.post("/auth/login", { email, password });
      setSession(res.data.data.user, res.data.data.accessToken);
      navigate("/app/dashboard");
    } catch {
      setError("Login failed. Check credentials and backend availability.");
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 text-white">
      <form onSubmit={submit} className="glass w-full max-w-md rounded-lg p-8">
        <div className="mb-8 flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-lg bg-cyan-300/10 text-cyanx">
            <Shield />
          </div>
          <div>
            <h1 className="text-2xl font-bold">SentinelX Login</h1>
            <p className="text-sm text-slate-400">Use seeded admin credentials after setup.</p>
          </div>
        </div>
        <label className="mb-4 block text-sm">
          Email
          <input className="input mt-2" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="mb-5 block text-sm">
          Password
          <input className="input mt-2" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        {error && <p className="mb-4 rounded-lg border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">{error}</p>}
        <Button className="w-full" type="submit">
          Login
        </Button>
        <p className="mt-5 text-center text-sm text-slate-400">
          New organization? <Link className="text-cyanx" to="/register">Create account</Link>
        </p>
        <Link className="mt-3 block text-center text-sm text-cyanx" to="/reset-password">Forgot password?</Link>
      </form>
    </main>
  );
}
