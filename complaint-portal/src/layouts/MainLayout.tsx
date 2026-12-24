
import { Outlet } from "react-router-dom";
import Sidebar from "../components/layout/Sidebar";
import Header from "../components/layout/Header";

function MainLayout() {
  return (
    <div className="app-container flex min-h-screen bg-slate-50">
      <Sidebar />

      <main className="main-content min-w-0 flex-1">
        <Header />

        <section className="page-content min-w-0">
          <Outlet />
        </section>
      </main>
    </div>
  );
}

export default MainLayout;