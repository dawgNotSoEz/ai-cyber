import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../store/auth";

export function ProtectedRoute() {
  const token = useAuth((state) => state.token);
  return token ? <Outlet /> : <Navigate to="/login" replace />;
}
