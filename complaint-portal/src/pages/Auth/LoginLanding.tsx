import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import LoginLeft from "./LoginLeft";
import Login, { type LoginCredentials } from "./Login";
import LoadingScreen from "../../components/common/LoadingScreen";
import { useAuth } from "../../context/AuthContext";
import { MIN_LOADING_MS, wait } from "../../utils/minimumTime";

const Loginlanding = () => {
  const navigate = useNavigate();
  const { login, user } = useAuth();

  const [signingIn, setSigningIn] = useState(false);

  const handleLogin = async (credentials: LoginCredentials) => {
    setSigningIn(true);
    try {
      const minimum = wait(MIN_LOADING_MS);
      await login(credentials); // a wrong password stops here, without waiting
      await minimum;
      navigate("/dashboard", { replace: true });
    } finally {
      setSigningIn(false);
    }
  };

  if (user && !signingIn) return <Navigate to="/dashboard" replace />;

  return (
    <main className="flex min-h-screen w-full flex-row bg-white">
      <LoginLeft />
      <Login onSubmit={handleLogin} onForgotPassword={() => navigate("/forgot-password")} />
      {signingIn && <LoadingScreen overlay message="Signing you in" />}
    </main>
  );
};

export default Loginlanding;