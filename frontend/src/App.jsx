import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import Dashboard from "./pages/Dashboard";
import IncidentDetail from "./pages/IncidentDetail";
import Runbooks from "./pages/Runbooks";

export default function App() {
  return (
    <BrowserRouter>
      <nav className="navbar">
        <div className="navbar-inner">
          <div className="brand">
            <ShieldAlert size={20} color="#3b82f6" />
            <span>Incident & Runbook Hub</span>
          </div>
          <div className="nav-links">
            <NavLink to="/" end>Incidents</NavLink>
            <NavLink to="/runbooks">Runbooks</NavLink>
          </div>
        </div>
      </nav>

      <main className="container">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/incidents/:id" element={<IncidentDetail />} />
          <Route path="/runbooks" element={<Runbooks />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}