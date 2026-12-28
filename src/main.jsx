import React from "react";
import ReactDOM from "react-dom/client";

import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import App from "./App";
import Login from "./Pages/Login";
import Register from "./Pages/Register";
import FavoritePage from "./Pages/Favorite";
import AccountPage from "./Pages/AccountPage";

import ProtectedRoute from "./components/Common/ProtectedRoute";
import Layout from "./components/Layout/Layout";

import "./Styling/index.css";

ReactDOM.createRoot(
  document.getElementById("root")
).render(

  <React.StrictMode>

    <BrowserRouter>

      <Layout>

        <Routes>

          {/* Homepage */}

          <Route
            path="/"
            element={<App />}
          />

          {/* Authentication */}

          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/register"
            element={<Register />}
          />

          {/* Account page */}

          <Route
            path="/account"
            element={
              <ProtectedRoute>
                <AccountPage />
              </ProtectedRoute>
            }
          />

          {/* Favorites page */}

          <Route
            path="/favorites"
            element={
              <ProtectedRoute>
                <FavoritePage />
              </ProtectedRoute>
            }
          />

          {/* Page not found */}

          <Route
            path="*"
            element={
              <div style={{ padding: "2rem" }}>
                <h1>Page not found</h1>
                <p>The requested page does not exist.</p>
              </div>
            }
          />

        </Routes>

      </Layout>

    </BrowserRouter>

  </React.StrictMode>
);