import api from "./axiosApi";

export async function getAccountData(userId, config) {
  const response = await api.get(
    `/users/${encodeURIComponent(userId)}/account`,
    config
  );

  const account = response.data?.data ?? response.data;

  if (
    !account?.user ||
    typeof account.user.name !== "string" ||
    typeof account.user.email !== "string" ||
    !account.statistics ||
    !Number.isFinite(account.statistics.recipesCreated) ||
    !Number.isFinite(account.statistics.recipesFavorited) ||
    !Number.isFinite(account.statistics.totalMinutes) ||
    !Array.isArray(account.recipes)
  ) {
    throw new Error("Invalid account response");
  }

  return account;
}