import api from "./axiosApi";

const path = userId => `/users/${userId}/meal-plan`;

export function getWeeks(userId, signal) {
  return api.get(path(userId), { signal }).then(response => response.data);
}

export async function addMeal(userId, recipeId, source, mealDate, mealType) {
  const { data } = await api.post(path(userId), { recipeId, source, mealDate, mealType });
  return data;
}
