interface WelcomeBannerProps {
  name: string;
  image: string;
}

function WelcomeBanner({ name, image }: WelcomeBannerProps) {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-[#082B46] text-white shadow-sm">
      <img
        src={image}
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#031C30]/95 via-[#082B46]/80 to-[#082B46]/40" />

      <div className="relative px-6 py-9 sm:px-10 sm:py-12">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Welcome back, {name}!
        </h1>
        <p className="mt-2 max-w-md text-sm text-white/85 sm:text-base">
          Together for reliable water services in Zambia.
        </p>
      </div>
    </section>
  );
}

export default WelcomeBanner;