import api from "./axiosApi.js";

export async function getAccountData(userId, config) {
  const id = Number(userId);
  if (id !== userId || !Number.isSafeInteger(id) || id < 1) {
    throw new Error("Invalid account ID");
  }

  const { data } = await api.get(`/users/${id}/account`, config);
  const account = data?.data ?? data;
  const { user, statistics, recipes } = account ?? {};

  if (
    typeof user?.name !== "string" ||
    typeof user.email !== "string" ||
    !Number.isFinite(statistics?.recipesCreated) ||
    !Number.isFinite(statistics.recipesFavorited) ||
    !Number.isFinite(statistics.totalMinutes) ||
    !Array.isArray(recipes)
  ) {
    throw new Error("Invalid account response");
  }

  return account;
}
