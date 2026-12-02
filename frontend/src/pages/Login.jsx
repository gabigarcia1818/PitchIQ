
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { errorMessage } from "../api/client";
import "../styles/login.css";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const user = await login(form.username, form.password);
      navigate(user.role === "pitcher" ? "/check-in" : "/dashboard");
    } catch (err) {
      const isInvalidCredentials =
        err.response?.status === 401 &&
        err.config?.url?.endsWith("/auth/login/");

      setError(
        isInvalidCredentials
          ? "Invalid username or password"
          : errorMessage(err)
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <main className="login-card">
        <div className="login-brand">
          <span className="login-brand-mark">P</span>
          <span className="login-brand-name">PitchIQ</span>
        </div>

        <div className="login-heading">
          <span className="login-eyebrow">PLAYER & TEAM PORTAL</span>
          <h1>Welcome Back</h1>
          <p>Sign in to continue to your PitchIQ account.</p>
        </div>

        <form onSubmit={onSubmit} className="login-form">
          <div className="login-field">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              name="username"
              placeholder="Enter your username"
              value={form.username}
              onChange={onChange}
              autoComplete="username"
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={onChange}
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="login-submit"
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Logging in..." : "Sign In"}
          </button>
        </form>

        <div className="login-footer">
          Don't have an account? <Link to="/register">Create an account</Link>
        </div>
      </main>
    </div>
  );
}
