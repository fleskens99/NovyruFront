import api from "./axiosApi";

const PAGE_SIZE = 9;
const recipesCache = new Map();

// Cache each recipe page separately.
export function getRecipes(page = 1) {
  if (!Number.isInteger(page) || page < 1) {
    return Promise.reject(new Error("Invalid recipe page"));
  }

  if (!recipesCache.has(page)) {
    const promise = api
      .get("/recipes", {
        params: {
          page,
          per_page: PAGE_SIZE,
        },
      })
      .then(({ data }) => {
        const recipes = data?.data;
        const meta = data?.meta;

        const currentPage = meta?.current_page;
        const totalPages = meta?.last_page;

        if (
          !Array.isArray(recipes) ||
          !Number.isInteger(currentPage) ||
          !Number.isInteger(totalPages) ||
          totalPages < 1
        ) {
          throw new Error(
            "Invalid paginated recipe response"
          );
        }

        if (currentPage !== page) {
          throw new Error(
            `Requested recipe page ${page}, but received page ${currentPage}`
          );
        }

        return {
          recipes,
          currentPage,
          totalPages,
        };
      })
      .catch((error) => {
        recipesCache.delete(page);
        throw error;
      });

    recipesCache.set(page, promise);
  }

  return recipesCache.get(page);
}

export async function createRecipe(recipe) {
  const { data } = await api.post("/recipes", recipe);
  return data;
}


export async function updateRecipe(recipeId, recipe) {
  await api.put(`/recipes/${encodeURIComponent(recipeId)}`, recipe);
}

export async function deleteRecipe(recipeId) {
  await api.delete(`/recipes/${encodeURIComponent(recipeId)}`);
}
