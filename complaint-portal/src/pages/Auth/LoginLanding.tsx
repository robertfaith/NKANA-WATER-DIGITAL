import { useNavigate } from "react-router-dom";
import LoginLeft from "./LoginLeft";
import Login, { type LoginCredentials } from "./Login";
import { useAuth } from "../../context/AuthContext";

const Loginlanding = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleLogin = async (credentials: LoginCredentials) => {
    await login(credentials);
    navigate("/dashboard", { replace: true });
  };

  return (
    <main className="flex min-h-screen w-full flex-row bg-white">
      <LoginLeft />
      <Login onSubmit={handleLogin} />
    </main>
  );
};

export default Loginlanding;