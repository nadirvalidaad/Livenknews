const paths = {
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  clock: "M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  reels: "M4 4h16v16H4zM4 9h16M9 4l2 5M14 4l2 5M10 12.500v5l4.500-2.500z",
  pin: "M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
  bookmark: "M6 3h12v18l-6-4.500L6 21z",
  menu: "M3 6h18M3 12h18M3 18h18",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4",
  close: "M5 5l14 14M19 5L5 19",
  chevron: "M9 6l6 6-6 6",
  share: "M18 8a3 3 0 100-6 3 3 0 000 6zM6 15a3 3 0 100-6 3 3 0 000 6zM18 22a3 3 0 100-6 3 3 0 000 6zM8.6 10.5l6.8-4M8.6 13.500l6.8 4",
  download: "M12 3v12M7 10l5 5 5-5M5 21h14",
  moon: "M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z",
  sun: "M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4",
  star: "M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2 7.5 14 3 9.6l6.2-.9z",
};

export function Icon({ name, className = "h-5 w-5", filled }: { name: keyof typeof paths; className?: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={paths[name]} />
    </svg>
  );
}
