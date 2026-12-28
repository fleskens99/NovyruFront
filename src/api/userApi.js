import api from "./axiosApi";

export const registerUser = (userData) => {
  return api.post("/users", userData)
    .then(response => response.data);
};

export const loginUser = (userData) => {
  return api.post("/users/login", userData)
    .then(response => response.data);
};

export const logoutUser = () => {
  return api.post("/users/logout");
};