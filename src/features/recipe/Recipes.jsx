import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

import { getRecipes } from "../../api/recipeApi";

import {
  getFavorites,
  getFavoriteRecipes,
  addFavorite,
  removeFavorite,
} from "../../api/favoriteRecipeApi";

import { getCurrentUser } from "../../api/helper/auth";
import RecipeCard from "./RecipeCard";
import RecipeImage from "./RecipeImage";

import "../../Styling/Recipe.css";

function Recipes({ onlyFavorites = false, emptyState = null }) {
  const navigate = useNavigate();
  const location = useLocation();

  // Recipe and favorite state.
  const [recipes, setRecipes] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [selectedRecipeId, setSelectedRecipeId] = useState(null);
  const [busyIds, setBusyIds] = useState([]);

  // Loading and error state.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [favoritesLoadError, setFavoritesLoadError] = useState(false);

  // Pagination state.
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [retryCount, setRetryCount] = useState(0);

  // Load recipes and the logged-in user's favorites.
  useEffect(() => {
    let active = true;

    async function loadRecipes() {
      setLoading(true);
      setError("");
      setLoadError("");
      setFavoritesLoadError(false);
      setRecipes([]);
      setSelectedRecipeId(null);

      try {
        const user = getCurrentUser();

        if (onlyFavorites) {
          // Favorites page: retrieve recipes from MySQL.
          if (!user) {
            if (active) {
              setFavoriteIds([]);
            }

            return;
          }

          const savedRecipes = await getFavoriteRecipes(
            user.id
          );

          if (!active) return;

          setRecipes(savedRecipes);

          setFavoriteIds(
            savedRecipes.map((recipe) => Number(recipe.id))
          );
        } else {
          // Homepage: retrieve the selected recipe page.
          const recipeData = await getRecipes(page);

          if (!active) return;

          setTotalPages(recipeData.totalPages);

          if (page > recipeData.totalPages) {
            setPage(recipeData.totalPages);
            return;
          }

          setRecipes(recipeData.recipes);

          // Retrieve the logged-in user's favorite IDs.
          if (user) {
            try {
              const savedIds = await getFavorites(user.id);

              if (active) {
                setFavoriteIds(savedIds.map(Number));
              }
            } catch (err) {
              console.error(
                "Failed to load favorite IDs:",
                err
              );

              if (active) {
                setFavoritesLoadError(true);
              }
            }
          } else {
            setFavoriteIds([]);
          }
        }
      } catch (err) {
        console.error("Failed to load recipes:", err);

        if (active) {
          setLoadError(
            onlyFavorites
              ? "Could not load saved favorites."
              : "Could not load recipes."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadRecipes();

    return () => {
      active = false;
    };
  }, [onlyFavorites, page, retryCount]);

  // Change the selected recipe page.
  function changePage(newPage) {
    if (
      onlyFavorites ||
      loading ||
      busyIds.length > 0 ||
      newPage < 1 ||
      newPage > totalPages ||
      newPage === page
    ) {
      return;
    }

    setSelectedRecipeId(null);
    setLoading(true);
    setPage(newPage);

    // Scroll back to the top when changing pages.
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? "instant" : "smooth",
    });
  }

  // Add or remove a favorite.
  async function toggleFavorite(recipeId) {
    const user = getCurrentUser();

    // Ask the user to log in before saving favorites.
    if (!user) {
      navigate("/login", {
        state: {
          message: "Please log in to save your favorite recipes.",
          from: location.pathname,
        },
      });

      return;
    }

    if (
      busyIds.includes(recipeId) ||
      favoritesLoadError
    ) {
      return;
    }

    const isFavorite = favoriteIds.includes(recipeId);

    setBusyIds((current) => [...current, recipeId]);
    setError("");

    try {
      if (isFavorite) {
        await removeFavorite(user.id, recipeId);

        setFavoriteIds((current) =>
          current.filter((id) => id !== recipeId)
        );

        if (onlyFavorites) {
          setRecipes((current) =>
            current.filter(
              (recipe) => Number(recipe.id) !== recipeId
            )
          );
        }
      } else {
        await addFavorite(user.id, recipeId);

        setFavoriteIds((current) =>
          current.includes(recipeId)
            ? current
            : [...current, recipeId]
        );
      }
    } catch (err) {
      console.error("Failed to update favorite:", err);

      setError(
        "Could not update this favorite. Please try again."
      );
    } finally {
      setBusyIds((current) =>
        current.filter((id) => id !== recipeId)
      );
    }
  }

  // Display a maximum of five page numbers.
  const startPage = Math.max(
    1,
    Math.min(page - 2, totalPages - 4)
  );

  const pageNumbers = Array.from(
    { length: Math.min(5, totalPages) },
    (_, index) => startPage + index
  );

  const paginationDisabled =
    loading || busyIds.length > 0;

  // Find the recipe selected for the details pop-up.
  const selectedRecipe = recipes.find(
    (recipe) => Number(recipe.id) === selectedRecipeId
  );

  return (
    <>
      {error && (
        <p className="recipe-error" role="alert">
          {error}
        </p>
      )}

      {favoritesLoadError && (
        <p className="recipe-error" role="alert">
          Could not load your saved favorites.
          Please refresh the page to try again.
        </p>
      )}

      {loading ? (
        <div className="recipe-message" role="status">
          Loading recipes...
        </div>
      ) : loadError ? (
        <div className="recipe-message" role="alert">
          <p>{loadError}</p>

          <button
            type="button"
            className="recipe-retry"
            onClick={() => {
              setLoading(true);
              setRetryCount((current) => current + 1);
            }}
          >
            Try again
          </button>
        </div>
      ) : recipes.length === 0 ? (
        onlyFavorites ? (
          emptyState
        ) : (
          <div className="recipe-message">
            No recipes found.
          </div>
        )
      ) : (
        <section
          className="recipe-grid"
          aria-label={
            onlyFavorites ? "Favorite recipes" : "Recipes"
          }
        >
          {recipes.map((recipe) => {
            const recipeId = Number(recipe.id);
            const favorited = favoriteIds.includes(recipeId);

            return (
              <article
                className="recipe-card"
                key={recipe.id}
                onClick={() => setSelectedRecipeId(recipeId)}
              >
                <button
                  type="button"
                  className={`recipe-star${
                    favorited ? " recipe-star--active" : ""
                  }`}
                  aria-label={`${
                    favorited ? "Remove" : "Add"
                  } ${recipe.name} ${
                    favorited ? "from" : "to"
                  } favorites`}
                  aria-pressed={favorited}
                  disabled={
                    busyIds.includes(recipeId) ||
                    favoritesLoadError
                  }
                  onClick={(event) => {
                    event.stopPropagation();
                    toggleFavorite(recipeId);
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    aria-hidden="true"
                  >
                    <path d="m12 2.8 2.87 5.81 6.41.93-4.64 4.52 1.1 6.38L12 17.43l-5.74 3.01 1.1-6.38L2.72 9.54l6.41-.93L12 2.8Z" />
                  </svg>
                </button>

                {/* Recipe image with cuisine fallback. */}
                <div className="recipe-image">
                  <RecipeImage recipe={recipe} />
                </div>

                <div className="recipe-content">
                  <span className="recipe-category">
                    {recipe.meal_type} • {recipe.difficulty} •{" "}
                    {recipe.prep_time} min
                  </span>

                  <h3 className="recipe-title">
                    {recipe.name}
                  </h3>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Pagination: only displayed on the homepage. */}
      {!onlyFavorites && totalPages > 1 && (
        <nav
          className="recipe-pagination"
          aria-label="Recipe pagination"
        >
          <div className="pagination-buttons">
            {/* Previous page button. */}
            <button
              type="button"
              aria-label="Previous page"
              disabled={paginationDisabled || page === 1}
              onClick={() => changePage(page - 1)}
            >
              ←
            </button>

            {/* Numbered page buttons. */}
            {pageNumbers.map((pageNumber) => (
              <button
                type="button"
                key={pageNumber}
                className={
                  page === pageNumber
                    ? "pagination-active"
                    : ""
                }
                aria-current={
                  page === pageNumber ? "page" : undefined
                }
                aria-label={`Page ${pageNumber}`}
                disabled={paginationDisabled}
                onClick={() => changePage(pageNumber)}
              >
                {pageNumber}
              </button>
            ))}

            {/* Next page button. */}
            <button
              type="button"
              aria-label="Next page"
              disabled={
                paginationDisabled || page >= totalPages
              }
              onClick={() => changePage(page + 1)}
            >
              →
            </button>
          </div>

          <p className="pagination-info" aria-live="polite">
            Page {page} of {totalPages}
          </p>
        </nav>
      )}

      {/* Recipe details pop-up. */}
      {selectedRecipe && (
        <RecipeCard
          recipe={selectedRecipe}
          onClose={() => setSelectedRecipeId(null)}
        />
      )}
    </>
  );
}

export default Recipes;