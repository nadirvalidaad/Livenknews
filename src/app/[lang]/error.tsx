"use client";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="py-10 text-center">
      <p>खबर अभी लोड नहीं हो सकी। This page could not be loaded.</p>
      <button onClick={reset} className="mt-4 bg-navy px-4 py-2 text-white">Retry</button>
    </div>
  );
}
