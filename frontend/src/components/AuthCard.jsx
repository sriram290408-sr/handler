import { Link } from "react-router-dom";
import logo from "../assets/handler.png";

export const authField = "mt-2 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-base font-normal text-gray-900";
export const authButton = "w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-70";

export default function AuthCard({ title, text, error, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <img src={logo} alt="Handler" className="mb-4 h-14 w-14" />
        <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
        <p className="mb-6 mt-2 text-gray-500">{text}</p>
        {error && <p role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-red-700">{error}</p>}
        {children}
        <p className="mt-5 text-center">
          <Link to="/login" className="font-semibold text-indigo-600">Back to log in</Link>
        </p>
      </div>
    </div>
  );
}
