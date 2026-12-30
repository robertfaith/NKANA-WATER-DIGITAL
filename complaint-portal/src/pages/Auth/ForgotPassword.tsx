import { Link } from "react-router-dom";

import { primaryButton } from "../../components/common/styles";
import Logo from "../../assets/NkanaLogo.png";

export default function ForgotPassword() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F4F7FA] p-6">
      <section className="w-full max-w-md rounded-2xl border border-[#E4EBF0] bg-white p-8 text-center shadow-sm">
        <img src={Logo} alt="Nkana Water logo" className="mx-auto h-16 w-16 object-contain" />
        <h1 className="mt-5 text-xl font-bold text-[#102F46]">Forgot your password?</h1>
        <p className="mb-6 mt-3 text-sm leading-6 text-[#5F6F7B]">
          Contact a system administrator and give them your staff ID. They will give you a temporary
          password, and you choose a new one when you sign in.
        </p>
        <Link to="/login" className={primaryButton}>Back to sign in</Link>
      </section>
    </main>
  );
}
