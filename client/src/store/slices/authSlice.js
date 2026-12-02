import { createSlice } from "@reduxjs/toolkit";

const storedUser = localStorage.getItem("user");
const storedToken = localStorage.getItem("accessToken");

const initialState = {
  user: storedUser ? JSON.parse(storedUser) : null,
  accessToken: storedToken || null,
  isAuthenticated: !!storedToken,
  // false until the startup token check completes — prevents flash of wrong UI
  authReady: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      const { user, accessToken } = action.payload;
      state.user = user;
      state.accessToken = accessToken;
      state.isAuthenticated = true;
      state.authReady = true;
      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("accessToken", accessToken);
    },
    // Called after startup check succeeds — refreshes user data from server
    setAuthReady: (state, action) => {
      state.user = action.payload.user;
      state.isAuthenticated = true;
      state.authReady = true;
    },
    // Called when startup check fails or token is missing
    clearAuth: (state) => {
      state.user = null;
      state.accessToken = null;
      state.isAuthenticated = false;
      state.authReady = true;
      localStorage.removeItem("user");
      localStorage.removeItem("accessToken");
    },
    logout: (state) => {
      state.user = null;
      state.accessToken = null;
      state.isAuthenticated = false;
      state.authReady = true;
      localStorage.removeItem("user");
      localStorage.removeItem("accessToken");
    },
  },
});

export const { setCredentials, setAuthReady, clearAuth, logout } = authSlice.actions;
export default authSlice.reducer;
