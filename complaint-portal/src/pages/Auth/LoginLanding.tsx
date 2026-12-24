import { useNavigate } from "react-router-dom";
import LoginLeft from "./LoginLeft";
import Login, { type LoginCredentials } from "./Login";
import { apiRequest } from "../../services/api";

const Loginlanding = () => {
  const navigate = useNavigate();

  const handleLogin = async (credentials: LoginCredentials) => {
    await apiRequest<{ user: { id: string; name: string; role: string } }>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({
          email: credentials.staffId,
          password: credentials.password,
        }),
      }
    );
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