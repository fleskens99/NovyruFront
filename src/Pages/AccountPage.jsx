import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { deleteRecipe } from "../api/recipeApi";
import { getAccountData } from "../api/accountApi";
import { getCurrentUser } from "../api/helper/auth";
import { logoutUser } from "../api/userApi";

import CreateRecipeDialog from "../features/recipe/CreateRecipeDialog";
import PersonalRecipeContent from "../features/recipe/PersonalRecipeContent";
import Recipes from "../features/recipe/Recipes";

import "../Styling/Account.css";

function AccountStat({ icon, value, label }) {

  return (
    <li className="account-stat">

      <span
        className="account-stat-icon"
        aria-hidden="true"
      >
        {icon}
      </span>

      <strong className="account-stat-value">
        {value}
      </strong>

      <span className="account-stat-label">
        {label}
      </span>

    </li>
  );
}

export default function AccountPage({ onCreateRecipe }) {

  const navigate = useNavigate();

  const userId = getCurrentUser()?.id;

  const [request, setRequest] = useState({
    status: "loading",
  });

  const [requestId, setRequestId] = useState(0);

  const [editor, setEditor] = useState(null);
  const [notice, setNotice] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [isLoggingOut, setIsLoggingOut] =
    useState(false);

  const [logoutError, setLogoutError] =
    useState("");

  // Load account information from the backend

  useEffect(() => {

    const controller = new AbortController();

    getAccountData(userId, {
      signal: controller.signal,
    })
      .then((data) => {

        if (!controller.signal.aborted) {

          setRequest({
            status: "success",
            data,
          });

        }
      })
      .catch((error) => {

        if (controller.signal.aborted) {
          return;
        }

        // Handle expired authentication sessions

        if (error.response?.status === 401) {

          sessionStorage.removeItem("user");

          navigate("/login", {
            replace: true,
            state: {
              message: "Your session has expired. Please log in again.",
              from: "/account",
            },
          });

          return;
        }

        // Handle other API errors

        console.error("Failed to load account:", error);

        setRequest({
          status: "error",
        });

      });

    return () => controller.abort();

  }, [userId, requestId, navigate]);

  // Retry if loading fails

  function retry() {

    setRequest({ status: "loading" });

    setRequestId((id) => id + 1);
  }

  // Log out the current user

  async function handleLogout() {

    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);
    setLogoutError("");

    try {

      // End the backend authentication session

      await logoutUser();

      // Remove the locally stored user

      sessionStorage.removeItem("user");

      // Redirect to the login page

      navigate("/login", {
        replace: true,
      });

    } catch (error) {

      console.error("Failed to log out:", error);

      setLogoutError(
        "Could not log out. Please try again."
      );

    } finally {

      setIsLoggingOut(false);
    }
  }

  async function handleDelete(recipe) {
    if (deleting) return;
    if (!window.confirm(`Delete “${recipe.name}” and its ingredients? This cannot be undone.`)) {
      return;
    }

    setDeleting(true);
    setNotice("");
    setDeleteError("");
    try {
      await deleteRecipe(recipe.id);
      setNotice("Recipe deleted.");
      retry();
    } catch (error) {
      if (error.response?.status === 401) {
        retry(); // The existing account request handles expired sessions.
      } else if (error.response?.status === 404) {
        setNotice("Recipe no longer available.");
        retry();
      } else {
        setDeleteError("Could not confirm deletion. Refresh your account before trying again.");
      }
    } finally {
      setDeleting(false);
    }
  }

  function createRecipe() {
    setNotice("");
    setDeleteError("");
    if (onCreateRecipe) {
      onCreateRecipe();
    } else {
      setEditor({ recipe: null });
    }
  }

  function editRecipe(recipe) {
    setNotice("");
    setDeleteError("");
    setEditor({ recipe });
  }

  function recipeSaved() {
    setNotice(editor.recipe ? "Recipe updated." : "Recipe created successfully.");
    setEditor(null);
    retry();
  }

  return (

    <div className="account-page">

      <div className="account-container">

        {/* Account heading and logout button */}

        <div className="account-header">

          <h1 className="account-title">
            Your account
          </h1>

          <button
            type="button"
            className="account-logout-btn"
            onClick={handleLogout}
            disabled={isLoggingOut || deleting}
          >

            {isLoggingOut ? "Logging out..." : "Log out"}

          </button>

        </div>

        {/* Logout error */}

        {logoutError && (

          <p
            className="account-logout-error"
            role="alert"
          >
            {logoutError}
          </p>

        )}

        {/* Loading state */}

        {request.status === "loading" && (

          <div
            className="account-panel account-message"
            role="status"
          >
            Loading your account...
          </div>

        )}

        {/* Error state */}

        {request.status === "error" && (

          <div
            className="account-panel account-message"
            role="alert"
          >

            <h2>Couldn't load your account</h2>

            <p>
              Please check your connection and try again.
            </p>

            <button
              type="button"
              className="btn-orange"
              onClick={retry}
            >
              Try again
            </button>

          </div>

        )}

        {editor && (
          <CreateRecipeDialog
            initialRecipe={editor.recipe}
            onCancel={() => setEditor(null)}
            onSaved={recipeSaved}
          />
        )}

        {deleteError && (
          <p className="account-logout-error" role="alert">{deleteError}</p>
        )}

        {notice && (
          <p className="account-creation-notice" role="status">
            {notice}
          </p>
        )}

        {/* Account information */}

        {request.status === "success" && (

          <AccountContent
            {...request.data}
            onCreateRecipe={createRecipe}
            onEditRecipe={editRecipe}
            onDeleteRecipe={handleDelete}
            deleting={deleting || isLoggingOut}
          />

        )}

      </div>

    </div>

  );
}

function AccountContent({
  user,
  statistics,
  recipes,
  onCreateRecipe,
  onEditRecipe,
  onDeleteRecipe,
  deleting,
}) {

  const hasRecipes = statistics.recipesCreated > 0;

  return (
    <>

      {/* Profile information */}

      <section
        className="account-panel account-profile"
        aria-label="Profile information"
      >

        <div
          className="account-avatar"
          aria-hidden="true"
        >
          {user.name.trim().charAt(0).toUpperCase()}
        </div>

        <div className="account-profile-info">

          <h2>{user.name}</h2>

          <p>{user.email}</p>

          <p className="account-profile-note">
            Your personal recipes are kept here with your account.
          </p>

        </div>

      </section>

      {/* Statistics from the backend */}

      <ul
        className="account-stats"
        aria-label="Recipe statistics"
      >

        <AccountStat
          icon="▤"
          value={statistics.recipesCreated}
          label="Recipes you created"
        />

        <AccountStat
          icon="☆"
          value={statistics.recipesFavorited}
          label="Recipes you favorited"
        />

        <AccountStat
          icon="◷"
          value={`${statistics.totalMinutes} min`}
          label="Minutes across your recipes"
        />

      </ul>

      {/* User recipes */}

      <section
        className="account-recipes"
        aria-labelledby="account-recipes-title"
      >

        <div className="account-recipes-header">

          <div>

            <h2 id="account-recipes-title">
              Your recipes
            </h2>

            <p>Keep all your own dishes in one place.</p>

          </div>

          {/* Only display + New when recipes exist */}

          {hasRecipes && (

            <button
              className="btn-orange account-create-btn"
              type="button"
              onClick={onCreateRecipe}
              disabled={deleting}
            >

              <span
                className="account-plus"
                aria-hidden="true"
              >
                +
              </span>

              New

            </button>

          )}

        </div>

        {/* Reuse the general Recipes component */}

        {hasRecipes ? (

          <Recipes
            recipes={recipes}
            showFavoriteButton={false}
            renderCardContent={(recipe) => (
              <PersonalRecipeContent
                recipe={recipe}
                onEdit={onEditRecipe}
                onDelete={onDeleteRecipe}
                deleting={deleting}
              />
            )}
          />

        ) : (

          <div className="account-empty">

            <button
              className="btn-orange account-create-btn"
              type="button"
              onClick={onCreateRecipe}
              disabled={deleting}
            >
              Create new recipe
            </button>

          </div>

        )}

      </section>

    </>

  );
}