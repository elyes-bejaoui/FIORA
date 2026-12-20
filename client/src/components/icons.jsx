// Icônes au trait, même style partout (remplacent les emojis de la navigation).
const PATHS = {
  home: <path d="M4 11.5 12 4l8 7.5M6 10v10h12V10" />,
  pot: <path d="M5 11h14v3H5zM6.5 14l1.5 7h8l1.5-7M12 11V6M12 8c0-3 2-5 5-5 0 3-2 5-5 5ZM12 9c0-2-1.500-3.500-4-3.500C8 7.500 9.500 9 12 9Z" />,
  bag: <path d="M5 8h14l1 13H4L5 8ZM9 10V6a3 3 0 0 1 6 0v4" />,
  book: <path d="M12 6c-2-1.500-5-2-8-2v15c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2ZM12 6v15" />,
  user: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c1.500-4 4.500-6 8-6s6.500 2 8 6" />,
  gift: <path d="M4 9h16v4H4zM5.5 13v8h13v-8M12 9v12M12 9C9 9 7 8 7 6s3-3 5 3c2-6 5-5 5-3s-2 3-5 3Z" />,
  camera: <path d="M4 8h4l1.500-3h5L16 8h4v11H4zM12 16.500a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400Z" />,
  chart: <path d="M4 20h16M7 16v-5M12 16V6M17 16v-8" />,
  shield: <path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6l-7-3Z" />,
};

export default function Icon({ name, size = 24 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}
