import { Link, Navigate, Outlet, Route, Routes } from "react-router-dom";

import Logo from "./assets/NkanaLogo.png";
import ThemeSelect from "./components/ThemeSelect";
import { canOpen, useAuth } from "./lib/auth";
import ApplicationPage from "./pages/ApplicationPage";
import Applications from "./pages/Applications";
import NewPassword from "./pages/NewPassword";
import SignIn from "./pages/SignIn";

const portal = (import.meta.env.VITE_PORTAL_URL as string | undefined) ?? `${window.location.protocol}//${window.location.hostname}:5173`;

function Layout() {
  const { user, signOut } = useAuth();
  if (user === undefined) return <p className="p-10 text-center text-dim" role="status">Opening…</p>;
  // Keeps the address, so a link to one application still opens it after signing in
  if (user === null) return <SignIn />;
  if (user.mustChangePassword) return <NewPassword />;

  return (
    <>
      <header className="water text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
            <img src={Logo} alt="" className="h-12 w-12 rounded-full bg-white object-contain p-0.5" />
            <span>
              <span className="font-display block text-lg leading-tight font-extrabold">Nkana Water</span>
              <span className="block text-sm text-[#a9ddea]">Water applications</span>
            </span>
          </Link>
          <div className="ml-auto flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <a href={portal} className="font-semibold text-[#d6e4f7] hover:text-white">Complaint portal</a>
            <span className="hidden font-semibold sm:block">{user.name}</span>
            <ThemeSelect />
            <button type="button" onClick={() => void signOut()} className="cursor-pointer rounded-lg bg-white/15 px-4 py-2 font-bold hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white">
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
        {canOpen(user.role) ? (
          <Outlet />
        ) : (
          <section className="panel mx-auto max-w-lg p-8">
            <h1 className="text-xl font-bold">Your role does not include applications</h1>
            <p className="mt-2 text-sm leading-6 text-dim">
              Customer service, supervisors, branch managers and management use this site. Your work is in the{" "}
              <a href={portal} className="link">complaint portal</a>.
            </p>
          </section>
        )}
      </main>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Applications />} />
        <Route path="applications" element={<Navigate to="/" replace />} />
        <Route path="applications/:id" element={<ApplicationPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
