import type { VideoEntry } from '../data/videos';

export default function VideoThumb({
  video,
  color,
}: {
  video: VideoEntry;
  color: string;
}) {
  const gradientId = `thumb-${video.id.replace(/[^A-Za-z0-9]/g, '')}`;
  return (
    <svg
      className="video-thumb"
      viewBox="0 0 320 180"
      role="img"
      aria-label={video.title}
      focusable="false"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={color} />
          <stop offset="100%" stopColor="#241d4f" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${gradientId})`} />
      <circle cx="52" cy="36" r="34" fill="#ffffff" opacity="0.16" />
      <circle cx="278" cy="140" r="46" fill="#ffffff" opacity="0.12" />
      <circle cx="252" cy="34" r="14" fill="#ffffff" opacity="0.2" />
      <polygon points="26,150 58,150 42,118" fill="#ffffff" opacity="0.18" />
      <rect x="118" y="52" width="84" height="76" rx="18" fill="#ffffff" opacity="0.92" />
      <polygon points="150,72 150,108 182,90" fill={color} />
      <g transform="translate(258 18) scale(0.42)">
        <circle cx="46" cy="56" r="27" fill="#8b5e3c" />
        <circle cx="154" cy="56" r="27" fill="#8b5e3c" />
        <circle cx="46" cy="56" r="13" fill="#d9a066" />
        <circle cx="154" cy="56" r="13" fill="#d9a066" />
        <circle cx="100" cy="104" r="68" fill="#a06a42" />
        <ellipse cx="100" cy="132" rx="34" ry="24" fill="#f3d9b8" />
        <ellipse cx="100" cy="121" rx="10" ry="7" fill="#3b2416" />
        <path d="M84 138 Q100 152 116 138" fill="none" stroke="#3b2416" strokeWidth="5" strokeLinecap="round" />
        <circle cx="72" cy="96" r="6" fill="#241d4f" />
        <circle cx="128" cy="96" r="6" fill="#241d4f" />
      </g>
      <text x="160" y="162" textAnchor="middle" fontSize="30">
        {video.icon}
      </text>
    </svg>
  );
}
