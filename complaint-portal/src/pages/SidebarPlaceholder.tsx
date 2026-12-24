import { useLocation } from "react-router-dom";

function titleFromPath(pathname: string) {
  const segment = pathname.split("/").filter(Boolean).at(-1) ?? "Page";
  return segment
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export default function SidebarPlaceholder() {
  const { pathname } = useLocation();

  return (
    <div className="p-4 sm:p-6">
      <section className="rounded-2xl border border-[#E4EBF0] bg-white p-10 text-center shadow-sm">
        <h1 className="text-xl font-bold text-[#102F46]">{titleFromPath(pathname)}</h1>
        <p className="mt-2 text-sm text-[#5F6F7B]">
          This sidebar destination is connected and will be populated with its screen next.
        </p>
      </section>
    </div>
  );
}
