
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import api, { errorMessage } from "../api/client";
import "../styles/register.css";

// Sign up page for users -- Register as a pitcher or manager (admins are still assigned by an admin)

export default function Register() {
    const { register } = useAuth();
    const navigate = useNavigate();

  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    role: "",
      teamName: "",
      team: "",
  });
  const [teams, setTeams] = useState([]);
  const [teamsLoading, setTeamsLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

    useEffect(() => {
        const fetchTeams = async () => {
            try {
                const response = await api.get("/teams/");
                setTeams(response.data);
            } catch (err) {
                setError(errorMessage(err));
                console.error("Team loading error:", err);
            } finally {
                setTeamsLoading(false);
            }
        };

        void fetchTeams();
    }, []);

    const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const user = await register(form.username, form.email, form.password, form.role, form.teamName, form.team);
      navigate(user.role === "pitcher" ? "/check-in" : "/dashboard");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="register-page">
      <main className="register-card">
        <div className="register-brand">
          <span className="register-brand-mark">P</span>
          <span className="register-brand-name">PitchIQ</span>
        </div>

        <div className="register-heading">
          <span className="register-eyebrow">PLAYER & TEAM PORTAL</span>
          <h1>Create Account</h1>
          <p>Set up your PitchIQ account to get started.</p>
        </div>

        <form onSubmit={onSubmit} className="register-form">
          <div className="register-field">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              name="username"
              placeholder="Choose a username"
              value={form.username}
              onChange={onChange}
              autoComplete="username"
              required
            />
          </div>

          <div className="register-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="Enter your email"
              value={form.email}
              onChange={onChange}
              autoComplete="email"
              required
            />
          </div>

          <div className="register-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="Create a password"
              value={form.password}
              onChange={onChange}
              autoComplete="new-password"
              required
            />
          </div>

          <div className="register-field">
            <label htmlFor="role">Account Type</label>
            <select
              id="role"
              name="role"
              value={form.role}
              onChange={onChange}
              required
            >
              <option value="" disabled>Select account type</option>
              <option value="pitcher">Pitcher</option>
              <option value="manager">Manager</option>
            </select>
          </div>

            {form.role === "manager" && (
                <div className="register-field">
                    <label htmlFor="teamName">Team Name</label>
                    <input
                        id="teamName"
                        name="teamName"
                        placeholder="Enter your team name"
                        value={form.teamName}
                        onChange={onChange}
                        required
                    />
                </div>
            )}

            {form.role === "pitcher" && (
                <div className="register-field">
                    <label htmlFor="team">Select Team</label>
                    <select
                        id="team"
                        name="team"
                        value={form.team}
                        onChange={onChange}
                        required
                        disabled={teamsLoading || teams.length === 0}
                    >
                        <option value="">
                            {teamsLoading ? "Loading teams..." : "Select a team"}
                        </option>

                        {teams.map((team) => (
                            <option key={team.id} value={team.id}>
                                {team.name}
                            </option>
                        ))}
                    </select>
                </div>
            )}

          {error && (
            <p className="register-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="register-submit"
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <div className="register-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </div>
      </main>
    </div>
  );
}
