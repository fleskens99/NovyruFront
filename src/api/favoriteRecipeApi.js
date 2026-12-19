import api from "./axiosApi.js";

export function getFavorites(userId) {
  return api.get(`/users/${userId}/favorites`)
    .then(response => response.data);
}

export function getFavoriteRecipes(userId) {
  return api.get(`/users/${userId}/favorites/recipes`)
    .then(response => response.data);
}

export function addFavorite(userId, recipeId) {
  const id = Number(recipeId);

  if (!Number.isInteger(id) || id <= 0) {
    return Promise.reject(
      new Error(`Invalid recipe ID: ${recipeId}`)
    );
  }

  return api.post(`/users/${userId}/favorites`, {
    recipeId: id,
  })
    .then(response => response.data)
    .catch(error => {
      console.error("Favorite API error:", {
        status: error.response?.status,
        data: error.response?.data,
        recipeId: id,
      });

      throw error;
    });
}

export function removeFavorite(userId, recipeId) {
  return api.delete(`/users/${userId}/favorites/${recipeId}`)
    .then(() => undefined);
}

export function checkFavorite(userId, recipeId) {
  return api.get(`/users/${userId}/favorites/${recipeId}/status`)
    .then(response => response.data.favorite);
}