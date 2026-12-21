import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./CSS/LoginSignup.css";
import bgIntro from "../Components/Assets/bgintro.webp";
import SEO from "../Components/SEO/SEO";

const LoginSignup = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget =
    typeof location.state?.from === "string" && location.state.from.startsWith("/")
      ? location.state.from
      : "/";

  const [state, setState] = useState("Login");
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const handleGoogleResponse = useCallback(
    async (response) => {
      setErrorMsg("");
      try {
        const res = await fetch(
          `${import.meta.env.VITE_API_BACKEND_URL}/auth/google`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ credential: response.credential }),
          }
        );
        const data = await res.json();

        if (data.success) {
          localStorage.setItem("auth-token", data.token);
          localStorage.setItem(
            "user",
            JSON.stringify({
              name: data.name || "User",
              email: data.email || "",
            })
          );
          navigate(redirectTarget, { replace: true });
        } else {
          setErrorMsg(data.message || "Google authentication failed.");
        }
      } catch {
        setErrorMsg("Unable to reach authentication server. Please try again.");
      }
    },
    [navigate, redirectTarget]
  );

  /* ================= GOOGLE AUTH INIT ================= */
  useEffect(() => {
    if (!window.google || !import.meta.env.VITE_GOOGLE_CLIENT_ID) return;

    window.google.accounts.id.initialize({
      client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
      callback: handleGoogleResponse,
    });

    const btn = document.getElementById("google-btn");
    if (btn) {
      btn.innerHTML = "";
      window.google.accounts.id.renderButton(btn, {
        theme: "outline",
        size: "large",
        width: 300,
      });
    }
  }, [state, handleGoogleResponse]);

  const changeHandler = (e) => {
    setErrorMsg("");
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  /* ================= LOGIN ================= */
  const login = async () => {
    if (!formData.email.trim() || !formData.password) {
      setErrorMsg("Please enter your email and password.");
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg("");
      const res = await fetch(`${import.meta.env.VITE_API_BACKEND_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email.trim(),
          password: formData.password,
        }),
      });
      const data = await res.json();

      if (data.success) {
        localStorage.setItem("auth-token", data.token);
        localStorage.setItem(
          "user",
          JSON.stringify({
            name: data.name || "User",
            email: data.email || formData.email.trim(),
          })
        );
        navigate(redirectTarget, { replace: true });
      } else {
        setErrorMsg(data.message || data.errors || "Invalid email or password.");
      }
    } catch {
      setErrorMsg("Unable to connect to server. Please try again later.");
    } finally {
      setSubmitting(false);
    }
  };

  /* ================= SIGNUP ================= */
  const signup = async () => {
    const { name, email, password, confirmPassword } = formData;

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setErrorMsg("Please fill in all fields.");
      return;
    }
    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }
    if (!agreed) {
      setErrorMsg("Please agree to the terms and privacy policy.");
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg("");
      const res = await fetch(`${import.meta.env.VITE_API_BACKEND_URL}/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), password }),
      });
      const data = await res.json();

      if (data.success) {
        localStorage.setItem("auth-token", data.token);
        localStorage.setItem(
          "user",
          JSON.stringify({ name: data.name || name.trim(), email: data.email || email.trim() })
        );
        navigate(redirectTarget, { replace: true });
      } else {
        setErrorMsg(data.message || data.errors || "Signup failed. Please check your details.");
      }
    } catch {
      setErrorMsg("Unable to connect to server. Please try again later.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="loginsignup"
      style={{ background: `url(${bgIntro}) center/cover` }}
    >
      <SEO title="Account Login & Sign Up | Wink & Wear" robots="noindex, nofollow" />
      <form
        className="loginsignup-container"
        onSubmit={(e) => {
          e.preventDefault();
          if (state === "Login") login();
          else signup();
        }}
      >
        <h1>{state}</h1>

        <div className="loginsignup-fields">
          {state === "Sign Up" && (
            <input
              type="text"
              name="name"
              autoComplete="name"
              value={formData.name}
              onChange={changeHandler}
              placeholder="Your Name"
            />
          )}

          <input
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            value={formData.email}
            onChange={changeHandler}
            placeholder="Email"
          />

          <input
            type="password"
            name="password"
            autoComplete={state === "Login" ? "current-password" : "new-password"}
            value={formData.password}
            onChange={changeHandler}
            placeholder="Password"
          />

          {state === "Sign Up" && (
            <input
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              value={formData.confirmPassword}
              onChange={changeHandler}
              placeholder="Confirm Password"
            />
          )}
        </div>

        {errorMsg && (
          <p role="alert" style={{ color: "#e63946", fontSize: "0.9rem", margin: "10px 0 0" }}>
            {errorMsg}
          </p>
        )}

        <button type="submit" disabled={submitting}>
          {submitting ? "Please wait..." : "Continue"}
        </button>

        <div className="google-auth">
          <div className="google-auth-divider">
            <span>OR</span>
          </div>
          <div id="google-btn"></div>
        </div>

        {state === "Sign Up" ? (
          <p className="loginsignup-login">
            Already have an account?
            <span onClick={() => { setState("Login"); setErrorMsg(""); }}> Login here</span>
          </p>
        ) : (
          <p className="loginsignup-login">
            Create an account?
            <span onClick={() => { setState("Sign Up"); setErrorMsg(""); }}> Click here</span>
          </p>
        )}

        <label className="loginsignup-agree" style={{ cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => {
              setAgreed(e.target.checked);
              setErrorMsg("");
            }}
          />
          <span>I agree to the terms &amp; privacy policy</span>
        </label>
      </form>
    </div>
  );
};

export default LoginSignup;
