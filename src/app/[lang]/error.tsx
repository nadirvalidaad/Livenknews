"use client";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="grid justify-items-center gap-4 py-12 text-center">
      <p>खबर अभी लोड नहीं हो सकी।<br />This page could not be loaded.</p>
      <button onClick={reset} className="btn-primary">दोबारा कोशिश करें · Retry</button>
    </div>
  );
}
