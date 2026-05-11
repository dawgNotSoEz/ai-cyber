import { useQuery } from "@tanstack/react-query";
import { api } from "../services/api";
import type { User } from "../types";

export function Users() {
  const { data, error } = useQuery({ queryKey: ["users"], queryFn: async () => (await api.get("/users")).data.data as User[], retry: false });
  if (error) return <div className="glass rounded-lg p-6">Admin role required to view user management.</div>;
  return (
    <div className="glass overflow-hidden rounded-lg">
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="border-b border-line text-xs uppercase text-slate-400">
          <tr><th className="p-4">User</th><th className="p-4">Organization</th><th className="p-4">Role</th><th className="p-4">Status</th></tr>
        </thead>
        <tbody>
          {(data ?? []).map((user) => (
            <tr key={user.id} className="border-b border-line">
              <td className="p-4"><p className="font-semibold">{user.fullName}</p><p className="text-slate-400">{user.email}</p></td>
              <td className="p-4">{user.organization}</td>
              <td className="p-4">{user.role}</td>
              <td className="p-4">{user.isActive ? "Active" : "Disabled"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
