const PATHS = {
  play: 'M6 4l14 8-14 8z',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  plus: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z',
  check: 'M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z',
  down: 'M4 8l8 8 8-8-1.5-1.5L12 13 5.500 6.500z',
  left: 'M16 4l-8 8 8 8 1.500-1.500L11 12l6.500-6.500z',
  right: 'M8 4l8 8-8 8-1.500-1.500L13 12 6.500 5.500z',
  close: 'M6 4.600L12 10.600l6-6L19.400 6l-6 6 6 6-1.400 1.400-6-6-6 6L4.600 18l6-6-6-6z',
  info: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 2a8 8 0 110 16 8 8 0 010-16zm-1 6h2v7h-2zm0-3h2v2h-2z',
  search: 'M10 3a7 7 0 105.500 11.300l5 5 1.400-1.400-5-5A7 7 0 0010 3zm0 2a5 5 0 110 10 5 5 0 010-10z',
  bell: 'M12 3a6 6 0 00-6 6v5l-2 3v1h16v-1l-2-3V9a6 6 0 00-6-6zm-2 17a2 2 0 004 0z',
  like: 'M2 10h4v11H2zM8 10l5-8c2 0 3 1.300 2.500 3.500L15 9h5c1.500 0 2.400 1.300 2 2.700l-2.500 8c-.300 1-1.200 1.300-2 1.300H8z',
  volume: 'M3 9v6h4l5 5V4L7 9zm12-1.500v9a5 5 0 000-9z',
  muted: 'M3 9v6h4l5 5V4L7 9zm12 0l2.500 2.500L20 9l1.200 1.200-2.500 2.500 2.500 2.500-1.200 1.200-2.500-2.500-2.500 2.500-1.200-1.200 2.500-2.500-2.500-2.500z',
  full: 'M3 3h7v2H5v5H3zm11 0h7v7h-2V5h-5zM3 14h2v5h5v2H3zm16 0h2v7h-7v-2h5z',
  back: 'M20 11H7.800l5.600-5.600L12 4l-8 8 8 8 1.400-1.400L7.800 13H20z',
  next: 'M5 4l11 8-11 8zM17 4h2v16h-2z',
  list: 'M4 5h16v2H4zm0 6h16v2H4zm0 6h16v2H4z',
  download: 'M11 3h2v10l3.500-3.500 1.400 1.400L12 16.800l-5.900-5.900 1.400-1.400L11 13zM4 19h16v2H4z',
  subtitles: 'M3 4h18a1 1 0 011 1v14a1 1 0 01-1 1H3a1 1 0 01-1-1V5a1 1 0 011-1zm2 7v2h5v-2zm7 0v2h7v-2zm-7 4v2h9v-2zm11 0v2h3v-2z',
  home: 'M12 3l9 8h-3v9h-4v-6h-4v6H6v-9H3z',
  edit: 'M3 17.200V21h3.800L18 9.800 14.200 6zM20.700 7a1 1 0 000-1.400l-2.300-2.300a1 1 0 00-1.400 0l-1.800 1.800L19 8.800z',
};

export type IconName = keyof typeof PATHS;

export default function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
