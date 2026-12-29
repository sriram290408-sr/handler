import {
  createBrowserRouter,
  Navigate,
} from "react-router-dom";

import Landing from "../pages/Landing";
import Login from "../pages/Login";
import ForgotPassword from "../pages/ForgotPassword";
import AcceptInvite from "../pages/AcceptInvite";
import Dashboard from "../pages/Dashboard";
import Students from "../pages/Students";
import Teachers from "../pages/Teachers";
import Attendance from "../pages/Attendance";
import Messages from "../pages/Messages";
import Access from "../pages/Access";
import StudentAnalysis from "../pages/StudentAnalysis";

import ProtectedLayout from "../layouts/ProtectedLayout";
import ProtectedRoute from "../components/ProtectedRoute";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Landing />,
  },

  {
    path: "/login",
    element: <Login />,
  },

  {
    path: "/forgot-password",
    element: <ForgotPassword />,
  },

  {
    path: "/accept-invite",
    element: <AcceptInvite />,
  },

  {
    path: "/",
    element: (
      <ProtectedRoute>
        <ProtectedLayout />
      </ProtectedRoute>
    ),

    children: [
      {
        path: "dashboard",
        element: <Dashboard />,
      },

      {
        path: "students",
        element: <Students />,
      },

      {
        path: "teachers",
        element: <Teachers />,
      },

      {
        path: "attendance",
        element: <Attendance />,
      },

      {
        path: "access",
        element: <Access />,
      },

      {
        path: "messages",
        element: <Messages />,
      },

      {
        path: "attendance/:id",
        element: <StudentAnalysis />,
      },
    ],
  },

  {
    path: "*",
    element: <Navigate to="/dashboard" replace />,
  },
], { basename: import.meta.env.BASE_URL });

export default router;