import axios from "axios";

// Get the base URL from environment or use window.location.origin in the browser
const baseURL = typeof window !== 'undefined' 
  ? `${window.location.origin}/api`
  : (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api');

// Add request interceptor to include token
export const axiosInstance = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // Important for sending cookies
});

function getTokenFromBrowserCookies(): string | null {
  if (typeof document === "undefined") return null;
  try {
    const cookies = document.cookie.split(";");
    const tokenCookie = cookies.find((cookie) =>
      cookie.trim().startsWith("token=")
    );
    return tokenCookie ? decodeURIComponent(tokenCookie.split("=")[1].trim()) : null;
  } catch {
    return null;
  }
}

// Add request interceptor to include token from cookie
axiosInstance.interceptors.request.use(
  async (config) => {
    const token = getTokenFromBrowserCookies();

    // If token exists, add it to headers
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

const fetchData = {
  get: async (url: string, params = {}) => {
    try {
      const token = getTokenFromBrowserCookies();

      const config = {
        params,
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      };

      const response = await axiosInstance.get(url, config);
      return response;
    } catch (error) {
      console.error("Error fetching data:", error);
      throw error;
    }
  },
  post: async (url: string, data = {}) => {
    try {
      const token = getTokenFromBrowserCookies();

      const config = {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      };

      const response = await axiosInstance.post(url, data, config);
      return response;
    } catch (error) {
      console.error("Error posting data:", error);
      throw error;
    }
  },
};

export default fetchData;
