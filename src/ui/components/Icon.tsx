const paths = {
  download: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
  share: "M12 15V3m-4 4 4-4 4 4M8 10H5v11h14V10h-3",
  reset: "M4 4v6h6M4 10a8 8 0 1 1 1 7",
  shuffle:
    "M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3",
  expand: "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
  close: "M5 5l14 14M19 5 5 19",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  link: "M10 14l4-4m-5 1 5-5a4 4 0 0 1 6 6l-3 3m-2-2-5 5a4 4 0 0 1-6-6l3-3",
  rotateLeft: "M20 14a8 8 0 0 0-8-8H7m3-3L7 6l3 3M4 12h9v8H4z",
  rotateRight: "M4 14a8 8 0 0 1 8-8h5m-3-3 3 3-3 3M11 12h9v8h-9z",
  swap: "M4 7h16l-4-4m4 14H4l4 4",
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
