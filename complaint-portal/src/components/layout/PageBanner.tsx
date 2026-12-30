import Waves from "../common/Waves";

interface PageBannerProps {
  title: string;
  subtitle: string;
  image: string;
}

const fade = "linear-gradient(to right, transparent, #000 70%)";

function PageBanner({ title, subtitle, image }: PageBannerProps) {
  return (
    <section className="water relative overflow-hidden rounded-[20px] text-white">
      <img
        src={image}
        alt=""
        className="absolute inset-y-0 right-0 hidden h-full w-1/2 object-cover opacity-45 mix-blend-luminosity sm:block"
        style={{ maskImage: fade, WebkitMaskImage: fade }}
      />
      <Waves height={34} />

      <div className="relative px-6 pb-9 pt-6 sm:px-8 sm:pb-10 sm:pt-7">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-[32px] sm:leading-tight">{title}</h1>
        <p className="mt-1.5 max-w-xl text-sm text-white/85 sm:text-base">{subtitle}</p>
      </div>
    </section>
  );
}

export default PageBanner;
