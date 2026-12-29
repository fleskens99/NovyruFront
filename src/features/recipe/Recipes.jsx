import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

import { getRecipes } from "../../api/recipeApi";
import RecipeImage from "./RecipeImage";

import {
  getFavorites,
  getFavoriteRecipes,
  addFavorite,
  removeFavorite,
} from "../../api/favoriteRecipeApi";

import { getCurrentUser } from "../../api/helper/auth";
import RecipeCard from "./RecipeCard";

import "../../Styling/Recipe.css";

function Recipes({
  onlyFavorites = false,
  emptyState = null,
  recipes: suppliedRecipes,
  showFavoriteButton = true,
  renderCardContent,
  renderAfterRecipes,
}) {

  const navigate = useNavigate();
  const location = useLocation();

  const [fetchedRecipes, setRecipes] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [selectedRecipeId, setSelectedRecipeId] = useState(null);
  const [busyIds, setBusyIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [favoritesLoadError, setFavoritesLoadError] =
    useState(false);

  // Pagination states

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Allow other pages to provide their own recipes

  const hasSuppliedRecipes = Array.isArray(suppliedRecipes);

  const displayOnly =
    hasSuppliedRecipes && !showFavoriteButton;

  const recipes = hasSuppliedRecipes
    ? suppliedRecipes
    : fetchedRecipes;

  // Load recipes and favorites when required

  useEffect(() => {

    // Account page already receives recipes from its API.
    // No additional recipe or favorite API call is necessary.

    if (displayOnly) return;

    let active = true;

    async function loadRecipes() {

      setLoading(true);
      setError("");
      setFavoritesLoadError(false);

      try {

        const user = getCurrentUser();

        // Favorites page

        if (onlyFavorites && !hasSuppliedRecipes) {

          if (!user) {

            if (active) {
              setRecipes([]);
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

          // Homepage or externally supplied recipes

          if (!hasSuppliedRecipes) {

            const recipeData = await getRecipes(currentPage);

            if (!active) return;

            setRecipes(recipeData.recipes);
            setTotalPages(recipeData.totalPages);
          }

          // Load favorite IDs only when needed

          if (user && showFavoriteButton) {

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

          } else if (active) {

            setFavoriteIds([]);
          }
        }

      } catch (err) {

        console.error("Failed to load recipes:", err);

        if (active) {

          setError(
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

    // The effect handles request failures internally and returns its cleanup synchronously.
    void loadRecipes();

    return () => {
      active = false;
    };

  }, [
    onlyFavorites,
    hasSuppliedRecipes,
    showFavoriteButton,
    displayOnly,
    currentPage,
  ]);

  // Add or remove a favorite

  async function toggleFavorite(recipeId) {

    const user = getCurrentUser();

    if (!user) {

      return navigate("/login", {
        state: {
          message: "Please log in to save your favorite recipes.",
          from: location.pathname,
        },
      });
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

  // Navigate to a specific recipe page

  function goToPage(page) {

    if (
      page < 1 ||
      page > totalPages ||
      page === currentPage
    ) {
      return;
    }

    setSelectedRecipeId(null);
    setLoading(true);
    setCurrentPage(page);
  }

  // Generate visible pagination numbers

  function getPageNumbers() {

    // Display all pages when there are six or fewer

    if (totalPages <= 6) {

      return Array.from(
        { length: totalPages },
        (_, index) => index + 1
      );
    }

    // Display the first four pages

    if (currentPage <= 4) {

      return [
        1,
        2,
        3,
        4,
        "end",
        totalPages,
      ];
    }

    // Display the last four pages

    if (currentPage >= totalPages - 3) {

      return [
        1,
        "start",
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ];
    }

    // Display the current page and surrounding pages

    return [
      1,
      "start",
      currentPage - 1,
      currentPage,
      currentPage + 1,
      "end",
      totalPages,
    ];
  }

  // Loading state

  if (!displayOnly && loading) {

    return (
      <div className="recipe-message" role="status">
        Loading recipes...
      </div>
    );
  }

  // Recipe loading error

  if (!displayOnly && error && recipes.length === 0) {

    return (
      <div className="recipe-message" role="alert">
        {error}
      </div>
    );
  }

  // Favorites loading error

  if (
    !displayOnly &&
    onlyFavorites &&
    favoritesLoadError
  ) {

    return (
      <div className="recipe-message" role="alert">
        Could not load your favorites. Please try again.
      </div>
    );
  }

  const selectedRecipe = recipes.find(
    (recipe) => Number(recipe.id) === selectedRecipeId
  );

  return (
    <>

      {!displayOnly && error && (
        <p className="recipe-error" role="alert">
          {error}
        </p>
      )}

      {!displayOnly && favoritesLoadError && (
        <p className="recipe-error" role="alert">
          Could not load your saved favorites.
          Please refresh the page to try again.
        </p>
      )}

      {recipes.length === 0 ? (

        emptyState ?? (
          <div className="recipe-message">
            No recipes found.
          </div>
        )

      ) : (

        <section
          className="recipe-grid"
          aria-label={
            onlyFavorites
              ? "Favorite recipes"
              : "Recipes"
          }
        >

          {recipes.map((recipe) => {

            const recipeId = Number(recipe.id);

            const favorited =
              favoriteIds.includes(recipeId);

            return (

              <article
                className="recipe-card"
                key={recipe.id}
                onClick={() =>
                  setSelectedRecipeId(recipeId)
                }
              >

                {/* Favorite button */}

                {showFavoriteButton && (

                  <button
                    type="button"
                    className={`recipe-star${
                      favorited
                        ? " recipe-star--active"
                        : ""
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
                      toggleFavorite(recipeId).catch(() => {
                        setError("Could not update this favorite. Please try again.");
                      });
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

                )}

                {/* Recipe image */}

                <div className="recipe-image">

                  <RecipeImage
                    recipe={recipe}
                    loading="lazy"
                  />

                </div>

                {/* Recipe information */}

                {renderCardContent ? renderCardContent(recipe) : (
                  <div className="recipe-content">

                    <span className="recipe-category">

                      {recipe.meal_type} •{" "}
                      {recipe.difficulty} •{" "}
                      {recipe.prep_time} min

                    </span>

                    <h3 className="recipe-title">
                      {recipe.name}
                    </h3>

                  </div>
                )}

              </article>

            );
          })}

        </section>

      )}

      {/* Pagination: homepage only */}

      {!onlyFavorites &&
        !hasSuppliedRecipes &&
        !error &&
        totalPages > 1 && (

          <nav
            className="recipe-pagination"
            aria-label="Recipe pagination"
          >

            {/* Previous page arrow */}

            <button
              type="button"
              className="pagination-arrow"
              aria-label="Previous page"
              disabled={currentPage === 1}
              onClick={() => goToPage(currentPage - 1)}
            >

              ‹

            </button>

            {/* Page numbers */}

            {getPageNumbers().map((page) =>

              typeof page === "string" ? (

                <span
                  key={page}
                  className="pagination-dots"
                >

                  ...

                </span>

              ) : (

                <button
                  key={page}
                  type="button"
                  className={`pagination-number${
                    currentPage === page
                      ? " pagination-active"
                      : ""
                  }`}
                  aria-label={`Page ${page}`}
                  aria-current={
                    currentPage === page
                      ? "page"
                      : undefined
                  }
                  onClick={() => goToPage(page)}
                >

                  {page}

                </button>

              )
            )}

            {/* Next page arrow */}

            <button
              type="button"
              className="pagination-arrow"
              aria-label="Next page"
              disabled={currentPage === totalPages}
              onClick={() => goToPage(currentPage + 1)}
            >

              ›

            </button>

          </nav>

      )}

      {renderAfterRecipes?.(recipes)}

      {/* Reuse existing recipe detail component */}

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