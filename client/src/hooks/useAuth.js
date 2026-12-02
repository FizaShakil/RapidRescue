import { useSelector } from "react-redux";

// Returns auth state from the Redux store
const useAuth = () => {
  return useSelector((state) => state.auth);
};

export default useAuth;
