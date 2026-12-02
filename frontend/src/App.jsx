import { Navigate, Route, Routes, Link, useLocation } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import Login from "./pages/Login";
import Register from "./pages/Register";
import HealthStatus from "./components/HealthStatus";
import NavBar from "./components/NavBar";
import PitcherCheckIn from "./pages/PitcherCheckIn";
import OutingLog from "./pages/OutingLog";
import Dashboard from "./pages/StaffDashboard";
import PitcherDetail from "./pages/PitcherDetail";
import HighRiskAlerts from "./components/HighRiskAlerts";
import AlertTrend from "./pages/AlertTrend";
import SessionHistory from "./pages/SessionHistory";

function RequireRole({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <p>Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

// Generic home page for any signed-in user (no automatic redirect)
function Home() {
  const { user, loading } = useAuth();
  if (loading) return <p>Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;

  const isPitcher = user.role === "pitcher";
  const linkStyle = {
    padding: "12px 20px",
    background: "#2447c4",
    color: "#fff",
    borderRadius: 8,
    textDecoration: "none",
    fontWeight: 600,
  };

  return (
    <>
      <NavBar active="home" />
      <main style={{ maxWidth: 720, margin: "64px auto", padding: "0 24px", fontFamily: "Inter, system-ui, sans-serif", color: "#0b1730" }}>
        <h1 style={{ fontSize: 32, margin: "0 0 8px", color: "#0b1730" }}>Welcome to PitchIQ</h1>
        <p style={{ color: "#5b6578", margin: "0 0 24px" }}>Signed in as {user.username}.</p>
        {isPitcher && (
          <div style={{ display: "flex", gap: 12, marginBottom: 32 }}>
            <Link to="/check-in" style={linkStyle}>Daily check-in</Link>
          </div>
        )}
        <HealthStatus />
      </main>
    </>
  );
}

// Main app component
export default function App() {
  const { user, logout } = useAuth();
  const location = useLocation();
  return (
    // Displays the health status of the API
    <>
    {user && (user.role === "manager" || user.role === "admin") &&
        location.pathname !== "/" &&
        location.pathname !== "/session-history" &&
      location.pathname !== "/dashboard" &&
      location.pathname !== "/outing-log" && (
        <HighRiskAlerts compact />
    )}

    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/dashboard" element={<RequireRole roles={["manager", "admin"]}><Dashboard /></RequireRole>} />
      <Route path="/alerts/:alertId" element={<RequireRole roles={["manager", "admin"]}><AlertTrend /></RequireRole>} />
      <Route path="/check-in" element={<RequireRole roles={["pitcher"]}><PitcherCheckIn /></RequireRole>} />
      <Route path="/session-history" element={<RequireRole roles={["manager", "admin"]}><SessionHistory /></RequireRole>} />
      <Route path="/pitchers/:pitcherId" element={<RequireRole roles={["manager", "admin"]}><PitcherDetail /></RequireRole>} />
      <Route path="/outing-log" element={<RequireRole roles={["manager", "admin"]}><OutingLog /></RequireRole>} />
    </Routes>
  </>
  );
}