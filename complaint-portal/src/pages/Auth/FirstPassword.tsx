import { textLink } from "../../components/common/styles";
import PasswordForm from "../../components/common/PasswordForm";
import { useAuth } from "../../context/AuthContext";
import Logo from "../../assets/NkanaLogo.png";

/** Shown in place of the whole portal until a temporary password is changed. */
export default function FirstPassword() {
  const { user, logout } = useAuth();
  return (
    <main className="water flex min-h-screen items-center justify-center p-4 sm:p-6">
      <section className="w-full max-w-md rounded-[20px] bg-white p-7 shadow-2xl sm:p-9">
        <img src={Logo} alt="Nkana Water logo" className="h-16 w-16 object-contain" />
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#102F46]">Welcome, {user?.staffName.split(" ")[0]}</h1>
        <p className="mb-6 mt-2 text-sm leading-6 text-[#5F6F7B]">
          Choose your own password before you start. After this, only you will know it.
        </p>
        <PasswordForm currentLabel="Temporary password" submitLabel="Save and open the portal" />
        <button type="button" onClick={() => void logout()} className={`mt-5 text-sm ${textLink}`}>Sign out</button>
      </section>
    </main>
  );
}
