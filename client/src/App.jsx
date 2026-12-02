import { useEffect } from "react";
import { BrowserRouter } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { setAuthReady, clearAuth } from "./store/slices/authSlice";
import { getCurrentUser } from "./services/auth.service";
import AppRoutes from "./routes/AppRoutes";
import Loader from "./components/common/Loader";

const AppInit = () => {
  const dispatch = useDispatch();
  const authReady = useSelector((state) => state.auth.authReady);
  const accessToken = useSelector((state) => state.auth.accessToken);

  useEffect(() => {
    const verify = async () => {
      if (!accessToken) {
        // No token stored — immediately mark ready, show guest UI
        dispatch(clearAuth());
        return;
      }

      try {
        // Verify the token is still accepted by the server
        const res = await getCurrentUser();
        dispatch(setAuthReady({ user: res.data.data }));
      } catch (_err) {
        // Token is expired, revoked, or invalid — clear everything
        dispatch(clearAuth());
      }
    };

    verify();
  // Only run once on mount
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Block rendering until we know the auth state — prevents navbar flash
  if (!authReady) return <Loader fullScreen />;

  return <AppRoutes />;
};

const App = () => {
  return (
    <BrowserRouter>
      <AppInit />
    </BrowserRouter>
  );
};

export default App;
