import API from "./http";

export const getUsersApi = () => API.get("/users");
