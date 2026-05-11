import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import { Button } from "../components/Button";

export function ResetPassword() {
  const [form, setForm] = useState({ email: "", otp: "", password: "" });
  const [message, setMessage] = useState("");

  async function requestOtp() {
    await api.post("/auth/forgot-password", { email: form.email });
    setMessage("If the account exists, an OTP has been generated for email delivery.");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    await api.post("/auth/reset-password", form);
    setMessage("Password reset complete. Return to login.");
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 text-white">
      <form onSubmit={submit} className="glass w-full max-w-md rounded-lg p-8">
        <h1 className="text-2xl font-bold">Reset password</h1>
        <div className="mt-6 space-y-4">
          <input className="input" placeholder="Email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} />
          <Button className="w-full border border-line bg-transparent text-cyanx hover:bg-cyan-300/10" type="button" onClick={requestOtp}>
            Request OTP
          </Button>
          <input className="input" placeholder="6-digit OTP" value={form.otp} onChange={(event) => setForm((current) => ({ ...current, otp: event.target.value }))} />
          <input className="input" type="password" placeholder="New strong password" value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} />
        </div>
        {message && <p className="mt-4 text-sm text-mintx">{message}</p>}
        <Button className="mt-6 w-full" type="submit">
          Reset password
        </Button>
        <Link className="mt-5 block text-center text-sm text-cyanx" to="/login">Back to login</Link>
      </form>
    </main>
  );
}
