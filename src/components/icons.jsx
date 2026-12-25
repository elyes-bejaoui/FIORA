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
  box: <path d="m12 3 8 4v10l-8 4-8-4V7l8-4ZM4 7l8 4 8-4M12 11v10" />,
  wallet: <path d="M4 7h15v13H4zM4 7l11-4v4M19 11.500h-5v4h5" />,
  tag: <path d="M4 4h8l8.500 8.500-8 8L4 12V4ZM8 8h.01" />,
  grid: <path d="M4 4h16v16H4zM4 9.500h16M4 15h16M9.500 4v16M15 4v16" />,
  leaf: <path d="M5 19C4 10 9 4 20 4c0 11-6 16-15 15ZM5 19l8-8" />,
  heart: <path d="M12 20C6 16 4 12.500 4 9a4 4 0 0 1 8-1.500A4 4 0 0 1 20 9c0 3.500-2 7-8 11Z" />,
  building: <path d="M6 21V4h12v17M3 21h18M10 8h.01M14 8h.01M10 12h.01M14 12h.01M10 21v-4h4v4" />,
  sliders: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4" />,
  megaphone: <path d="M4 10v4h4l10 5V5L8 10H4ZM8 14l1 6h3l-1-4.500" />,
  shield: <path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6l-7-3Z" />,
};

export default function Icon({ name, size = 24 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

// Icônes des réseaux sociaux (formes pleines, reconnaissables)
const SOCIAL = {
  whatsapp: <><path d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.2 21.8l5.1-1.3A9.7 9.7 0 1 0 12 2.2Zm0 1.8a7.9 7.9 0 1 1-4.1 14.7l-.3-.2-3 .8.8-2.9-.2-.3A7.9 7.9 0 0 1 12 4Z" /><path d="M8.7 7.3c.3-.4.8-.4 1.1 0l1 1.6c.2.4.1.8-.2 1.1l-.5.5c.6 1.3 1.6 2.3 2.9 2.9l.5-.5c.3-.3.7-.4 1.1-.2l1.6 1c.4.3.4.8 0 1.1-.8.8-2 1.1-3.1.6a9 9 0 0 1-5-5c-.5-1.1-.2-2.3.6-3.1Z" /></>,
  facebook: <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.23 2.68.23v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" />,
  instagram: <path d="M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16zM12 0C8.74 0 8.33.01 7.05.07 2.7.27.27 2.69.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.2 4.36 2.62 6.78 6.98 6.98C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.2-4.35-2.62-6.78-6.98-6.98C15.67.01 15.26 0 12 0zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88z" />,
};
export function SocialIcon({ name, size = 20 }) {
  return (
    <svg className={`social-ic ${name}`} viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">{SOCIAL[name]}</svg>
  );
}
