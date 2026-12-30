export const COLORS = ['#3b7cff', '#ffc02e', '#ff6b57', '#1fbf83', '#ff86c3', '#22b8cf'];

const EARS = [
  <><path d="M32 16V8" /><circle cx="32" cy="7" r="3" /></>,
  <><path d="M20 17l-5-9M44 17l5-9" /></>,
  <><path d="M24 16V7h16v9" /></>,
  <><path d="M4 31v12M60 31v12" /></>,
  <><path d="M32 16c0-8 10-3 9-11" /></>,
  <><path d="M22 16V9M32 16V5M42 16V9" /></>,
];
const RADIUS = [14, 20, 6, 12, 19, 9];

const FACES = {
  idle: <><circle cx="25" cy="34" r="3.5" fill="#fff" stroke="none" /><circle cx="39" cy="34" r="3.5" fill="#fff" stroke="none" /></>,
  happy: <><path d="M21 35q4-6 8 0M35 35q4-6 8 0M28 40q4 4 8 0" /></>,
  sad: <><circle cx="25" cy="34" r="2.5" fill="#fff" stroke="none" /><circle cx="39" cy="34" r="2.5" fill="#fff" stroke="none" /><path d="M28 42q4-4 8 0" /></>,
  sleep: <><path d="M21 36h8M35 36h8" /></>,
};

export default function Bot({ seat, mood = 'idle', size = 56 }) {
  return (
    <svg className="bot" viewBox="0 0 64 60" width={size} height={size * 60 / 64} aria-hidden="true"
      fill="none" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      <g stroke="#12213f">{EARS[seat]}</g>
      <rect x="8" y="16" width="48" height="40" rx={RADIUS[seat]} fill={mood === 'sleep' ? '#b4bfd1' : COLORS[seat]} />
      <rect x="15" y="25" width="34" height="21" rx={Math.min(10, RADIUS[seat])} fill="#12213f" />
      <g stroke="#fff" strokeWidth="2.8">{FACES[mood]}</g>
    </svg>
  );
}
