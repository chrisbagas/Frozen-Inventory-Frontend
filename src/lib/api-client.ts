import axios from "axios";

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Track in-flight refresh to avoid parallel refresh races
let refreshPromise: Promise<string | null> | null = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (
      error.response?.status === 401 &&
      !original._retry &&
      typeof window !== "undefined" &&
      window.location.pathname !== "/login"
    ) {
      original._retry = true;
      // Attempt token refresh
      if (!refreshPromise) {
        const refreshToken = localStorage.getItem("refresh_token");
        if (refreshToken) {
          refreshPromise = axios
            .post(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/refresh`, { refresh_token: refreshToken })
            .then((res) => {
              const newToken: string = res.data.access_token;
              localStorage.setItem("access_token", newToken);
              if (res.data.refresh_token) localStorage.setItem("refresh_token", res.data.refresh_token);
              return newToken;
            })
            .catch(() => null)
            .finally(() => { refreshPromise = null; });
        } else {
          refreshPromise = Promise.resolve(null);
        }
      }
      const newToken = await refreshPromise;
      if (newToken) {
        original.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(original);
      }
      // Refresh failed — redirect to login
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default apiClient;
