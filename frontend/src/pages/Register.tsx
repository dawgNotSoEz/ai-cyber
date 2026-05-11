import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { Button } from "../components/Button";

export function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", email: "", organization: "", password: "" });
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    await api.post("/auth/register", form);
    setMessage("Account created. You can sign in after verification is completed by an admin.");
    setTimeout(() => navigate("/login"), 900);
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 text-white">
      <form onSubmit={submit} className="glass w-full max-w-lg rounded-lg p-8">
        <h1 className="text-2xl font-bold">Register for SentinelX</h1>
        <div className="mt-6 grid gap-4">
          {(["fullName", "email", "organization", "password"] as const).map((field) => (
            <label key={field} className="text-sm capitalize">
              {field.replace(/([A-Z])/g, " $1")}
              <input
                className="input mt-2"
                type={field === "password" ? "password" : "text"}
                value={form[field]}
                onChange={(event) => setForm((current) => ({ ...current, [field]: event.target.value }))}
              />
            </label>
          ))}
        </div>
        {message && <p className="mt-4 text-sm text-mintx">{message}</p>}
        <Button className="mt-6 w-full" type="submit">
          Create account
        </Button>
        <p className="mt-5 text-center text-sm text-slate-400">
          Already registered? <Link className="text-cyanx" to="/login">Login</Link>
        </p>
      </form>
    </main>
  );
}
