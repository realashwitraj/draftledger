import "@fontsource/figtree/800.css";
import "@fontsource/figtree/900.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FlightHero } from "@/components/flight/FlightHero";
import { OnePlace, OwnIt, Routes, TakeOff } from "@/components/flight/Sections";
import { SmoothScroll } from "@/components/flight/SmoothScroll";
import { StudioTour } from "@/components/flight/StudioTour";

export default function HomePage() {
  return (
    <main id="main-content">
      <SmoothScroll />
      <div className="flight-route" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M12 22L3 4L12 8L21 4Z" />
        </svg>
      </div>
      <SiteHeader activePath="overview" />
      <FlightHero />
      <OnePlace />
      <StudioTour />
      <Routes />
      <OwnIt />
      <TakeOff />
      <SiteFooter />
    </main>
  );
}
