import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../assets/handler.png";
import {
  Mail,
  Lock,
} from "lucide-react";

import { login } from "../services/api";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] = useState("");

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
        <p className="text-indigo-200">For school administrators</p>
      </div>

      <div className="flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <div className="mb-8">
          <img src={logo} alt="Handler" className="mb-4 h-14 w-14 lg:hidden" />
          <h1 className="text-2xl font-semibold text-gray-900">Log in to Handler</h1>
          <p className="mt-2 text-gray-500">Use your administrator email and password.</p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-500">
            {error}
          </div>
        )}

        {/* Form */}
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

      </div>
      </div>
    </div>
  );
}