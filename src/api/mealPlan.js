import api from "./axiosApi";

const path = userId => `/users/${userId}/meal-plan`;

export function getWeeks(userId, signal) {
  return api.get(path(userId), { signal }).then(response => response.data);
}

export function createWeek(userId, start, name) {
  return api.post(path(userId), { start, name });
}

export function deleteWeek(userId, start) {
  return api.delete(`${path(userId)}/${start}`);
}

export function addMeal(userId, start, recipeId, day, meal) {
  return api.post(`${path(userId)}/${start}/meals`, {
    recipeId, day: day.toUpperCase(), meal: meal.toUpperCase(),
  });
}

export function removeMeal(userId, entryId) {
  return api.delete(`${path(userId)}/meals/${entryId}`);
}
