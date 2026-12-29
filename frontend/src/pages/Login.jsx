import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../assets/handler.png";
import {
  Mail,
  Lock,
  Phone,
  KeyRound,
} from "lucide-react";

import { login, tempLogin } from "../services/api";
import { clearSession } from "../services/session";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] = useState("");

  const [temporary, setTemporary] = useState(false);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");

  const handleTempSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const data = await tempLogin(phone, otp);
      clearSession();
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("username", data.username);
      localStorage.setItem("role", "temp");
      localStorage.setItem("expiresAt", String(Date.now() + data.expires_in * 1000));
      navigate("/attendance");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const data = await login(
        email,
        password
      );

      if (!data?.access_token) {
        throw new Error(
          "Login failed: No token received"
        );
      }

      clearSession();

      if (data?.username) {
        localStorage.setItem(
          "username",
          data.username
        );
      }

      localStorage.setItem(
        "token",
        data.access_token
      );

      navigate("/dashboard");
    } catch (err) {
      setError(
        err.message || "Login failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[2fr_3fr]">
      <div className="hidden flex-col justify-between bg-indigo-900 p-12 text-white lg:flex">
        <Link to="/" className="flex items-center gap-3">
          <img src={logo} alt="" className="h-12 w-12 rounded-xl bg-white p-1" />
          <span className="font-display text-2xl font-semibold">Handler</span>
        </Link>
        <p className="max-w-sm font-display text-3xl leading-snug">
          Today's register, student records and teacher details in one place.
        </p>
        <p className="text-indigo-200">For school staff</p>
      </div>

      <div className="flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <div className="mb-8">
          <img src={logo} alt="Handler" className="mb-4 h-14 w-14 lg:hidden" />
          <h1 className="text-2xl font-semibold text-gray-900">Log in to Handler</h1>
          <p className="mt-2 text-gray-500">
            {temporary ? "Use your mobile number and the OTP from the admin." : "Use your administrator email and password."}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg border border-gray-200 p-1">
          {[[false, "Admin"], [true, "Temporary user"]].map(([value, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={temporary === value}
              onClick={() => { setTemporary(value); setError(""); }}
              className={`rounded-md py-2 font-semibold ${temporary === value ? "bg-indigo-600 text-white" : "text-gray-600 hover:bg-gray-100"}`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-500">
            {error}
          </div>
        )}

        {temporary ? (
        <form onSubmit={handleTempSubmit} className="space-y-5">
          <label className="block text-sm font-medium text-gray-700">
            Mobile number
            <span className="mt-2 flex items-center rounded-lg border border-gray-300 bg-white px-4 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-100">
              <Phone size={18} className="text-gray-400" />
              <input type="tel" inputMode="numeric" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile number" className="w-full bg-transparent px-3 py-3 text-base text-gray-900 outline-none" />
            </span>
          </label>
          <label className="block text-sm font-medium text-gray-700">
            OTP
            <span className="mt-2 flex items-center rounded-lg border border-gray-300 bg-white px-4 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-100">
              <KeyRound size={18} className="text-gray-400" />
              <input inputMode="numeric" autoComplete="one-time-code" required maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="6-digit OTP" className="w-full bg-transparent px-3 py-3 text-base text-gray-900 outline-none" />
            </span>
          </label>
          <button type="submit" disabled={loading} className="w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700">
            {loading ? "Logging in..." : "Log in"}
          </button>
        </form>
        ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          {/* Email */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Email Address
            </label>

            <div className="flex items-center rounded-lg border border-gray-300 bg-white px-4 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-100">
              <Mail
                size={18}
                className="text-gray-400"
              />

              <input
                type="email"
                value={email}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                placeholder="Enter your email"
                autoComplete="username"
                required
                className="w-full bg-transparent px-3 py-3 text-base text-gray-900 outline-none"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Password
            </label>

            <div className="flex items-center rounded-lg border border-gray-300 bg-white px-4 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-100">
              <Lock
                size={18}
                className="text-gray-400"
              />

              <input
                type="password"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                className="w-full bg-transparent px-3 py-3 text-base text-gray-900 outline-none"
              />
            </div>
          </div>

          <p className="text-right">
            <Link to="/forgot-password" className="font-semibold text-indigo-600">Forgot password?</Link>
          </p>

          {/* Button */}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
          >
            {loading ? (
              "Logging in..."
            ) : (
              "Log in"
            )}
          </button>
        </form>
        )}

      </div>
      </div>
    </div>
  );
}