import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CareerVerse",
};

export default function CareerVersePage() {
  return (
    <main className="city-workspace" aria-labelledby="city-title">
      <h1 id="city-title" className="sr-only">CareerVerse</h1>
      <iframe
        className="city-workspace-frame"
        src="/careerverse/world"
        title="CareerVerse interactive city"
        allowFullScreen
      />
    </main>
  );
}
