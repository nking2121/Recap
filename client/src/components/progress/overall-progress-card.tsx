import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Link } from "wouter";

const AMBULANCE_WIDTH = 64;
const HOSPITAL_WIDTH = 72;
const DRIVE_SECONDS = 6;
/** How long the ambulance waits at the student's progress before starting the next lap */
const HOLD_SECONDS = 4;

/** The same city every time: a fixed seed gives fixed buildings and lit windows */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

type Building = { x: number; width: number; height: number; windows: { x: number; y: number }[] };

function makeSkyline(seed: number, minHeight: number, maxHeight: number, litShare: number): Building[] {
  const random = seeded(seed);
  const buildings: Building[] = [];
  for (let x = 0; x < 1200;) {
    const width = 34 + Math.floor(random() * 50);
    const height = minHeight + Math.floor(random() * (maxHeight - minHeight));
    const windows: Building["windows"] = [];
    for (let wy = 110 - height + 8; wy < 104; wy += 11) {
      for (let wx = x + 6; wx < x + width - 8; wx += 10) {
        if (random() < litShare) windows.push({ x: wx, y: wy });
      }
    }
    buildings.push({ x, width, height, windows });
    x += width + 2 + Math.floor(random() * 6);
  }
  return buildings;
}

const BACK = makeSkyline(7, 45, 100, 0.12);
const FRONT = makeSkyline(29, 25, 70, 0.22);

type TimeOfDay = "day" | "dusk" | "night";

/** Day from 7 to 5, sunrise and sunset around it, night from 8 to 5, by the student's own clock */
function timeOfDay(hour = new Date().getHours()): TimeOfDay {
  if (hour >= 7 && hour < 17) return "day";
  if ((hour >= 5 && hour < 7) || (hour >= 17 && hour < 20)) return "dusk";
  return "night";
}

const SCENES: Record<TimeOfDay, {
  sky: string; back: string; backWindow: string; front: string; frontWindow: string; road: string;
  hospital: string; hospitalWindow: string; light: string; glow: string;
}> = {
  day: {
    sky: "linear-gradient(#60a5fa, #bae6fd)", back: "#93a8c4", backWindow: "#dbeafe", front: "#64748b", frontWindow: "#cbd5e1",
    road: "#334155", hospital: "#e2e8f0", hospitalWindow: "#7dd3fc", light: "#fde047", glow: "0 0 24px 8px rgba(253,224,71,0.6)",
  },
  dusk: {
    sky: "linear-gradient(#1e3a66, #c2410c 85%, #f59e0b)", back: "#3b4a6b", backWindow: "#94a3b8", front: "#27324d", frontWindow: "#fcd34d",
    road: "#111827", hospital: "#475569", hospitalWindow: "#fde68a", light: "#fdba74", glow: "0 0 24px 8px rgba(253,186,116,0.5)",
  },
  night: {
    sky: "linear-gradient(#0b1830, #0f2140 50%, #13294b)", back: "#1e3a66", backWindow: "#7d93b8", front: "#162d52", frontWindow: "#fcd34d",
    road: "#0a1426", hospital: "#2a4a7a", hospitalWindow: "#bae6fd", light: "#e2e8f0", glow: "0 0 16px 4px rgba(226,232,240,0.35)",
  },
};
type Scene = (typeof SCENES)[TimeOfDay];

function Skyline({ scene, time }: { scene: Scene; time: TimeOfDay }) {
  // Daytime windows are glass, not lights, so fewer stand out
  const windowOpacity = time === "day" ? 0.5 : 0.85;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1200 110" preserveAspectRatio="xMinYMax slice" aria-hidden>
      {BACK.map(b => (
        <g key={`b${b.x}`}>
          <rect x={b.x} y={110 - b.height} width={b.width} height={b.height} fill={scene.back} />
          {b.windows.map(w => <rect key={`${w.x}-${w.y}`} x={w.x} y={w.y} width={4} height={5} fill={scene.backWindow} opacity={0.55} />)}
        </g>
      ))}
      {FRONT.map(b => (
        <g key={`f${b.x}`}>
          <rect x={b.x} y={110 - b.height} width={b.width} height={b.height} fill={scene.front} />
          {b.windows.map(w => <rect key={`${w.x}-${w.y}`} x={w.x} y={w.y} width={4} height={5} fill={scene.frontWindow} opacity={windowOpacity} />)}
        </g>
      ))}
    </svg>
  );
}

/** The sun by day, low and orange at sunrise and sunset, the moon at night */
function SkyLight({ scene, time }: { scene: Scene; time: TimeOfDay }) {
  return (
    <div
      className={`absolute rounded-full ${time === "dusk" ? "bottom-16 left-[42%] h-12 w-12" : "left-[42%] top-6 h-9 w-9"}`}
      style={{ backgroundColor: scene.light, boxShadow: scene.glow }}
      aria-hidden
    >
      {time === "night" && <div className="absolute -right-1.5 -top-1 h-8 w-8 rounded-full" style={{ background: "#0c1a33" }} />}
    </div>
  );
}

function Hospital({ scene }: { scene: Scene }) {
  return (
    <div className="absolute bottom-6 right-0" style={{ width: HOSPITAL_WIDTH }} aria-hidden>
      <div className="mx-auto mb-1 flex h-5 w-5 items-center justify-center rounded-sm bg-white text-xs font-black text-red-600">H</div>
      <div className="grid h-16 grid-cols-3 gap-1 rounded-t-sm p-1.5" style={{ backgroundColor: scene.hospital }}>
        {Array.from({ length: 9 }, (_, index) => <div key={index} className="rounded-[1px] opacity-80" style={{ backgroundColor: scene.hospitalWindow }} />)}
      </div>
    </div>
  );
}

function Ambulance({ lightsOn }: { lightsOn: boolean }) {
  return (
    <svg width={AMBULANCE_WIDTH} height={36} viewBox="0 0 64 36" aria-hidden>
      {/* Light bar */}
      <rect x="14" y="2" width="6" height="4" rx="1" className={lightsOn ? "recap-flash-red" : ""} fill="#ef4444" />
      <rect x="21" y="2" width="6" height="4" rx="1" className={lightsOn ? "recap-flash-blue" : ""} fill="#3b82f6" />
      {/* Box and cab */}
      <rect x="2" y="6" width="40" height="22" rx="2" fill="#f8fafc" />
      <path d="M42 12h10l8 8v8H42z" fill="#f8fafc" />
      <path d="M44 14h7l5 6h-12z" fill="#93c5fd" />
      <rect x="2" y="19" width="58" height="3" fill="#dc2626" />
      {/* Star of life cross */}
      <rect x="18" y="9" width="5" height="13" fill="#2563eb" />
      <rect x="14" y="13" width="13" height="5" fill="#2563eb" />
      {/* Wheels */}
      <circle cx="14" cy="29" r="5" fill="#0f172a" /><circle cx="14" cy="29" r="2" fill="#94a3b8" />
      <circle cx="49" cy="29" r="5" fill="#0f172a" /><circle cx="49" cy="29" r="2" fill="#94a3b8" />
    </svg>
  );
}

const CONFETTI_COLORS = ["#22c55e", "#facc15", "#38bdf8", "#f87171", "#ffffff"];

function Confetti() {
  const random = seeded(3);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {Array.from({ length: 40 }, (_, index) => (
        <span
          key={index}
          className="recap-confetti absolute top-0 block h-2 w-1.5 rounded-[1px]"
          style={{
            left: `${random() * 100}%`,
            backgroundColor: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
            animationDelay: `${random() * 0.8}s`,
            animationDuration: `${1.8 + random() * 1.4}s`,
          }}
        />
      ))}
    </div>
  );
}

/**
 * The student's overall progress as an ambulance driving across the city to the hospital.
 * It drives to the student's percent, counting up as it goes, waits, and starts over, for as long as the page is open.
 * At 100% it pulls up to the hospital each lap, flashes its lights and the card celebrates.
 */
export function OverallProgressCard({ percent, requirementCount, href }: {
  percent: number;
  requirementCount: number;
  href?: string;
}) {
  const target = Math.max(0, Math.min(100, percent));
  const isComplete = target >= 100;
  const [shown, setShown] = useState(0);
  // Back at the start: no sliding, out of sight, ready for the next lap
  const [resetting, setResetting] = useState(true);
  const [driving, setDriving] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [lap, setLap] = useState(0);
  // Each lap the ambulance drives frame by frame, so the percent counts up with it
  useEffect(() => {
    setResetting(true);
    setShown(0);
    setArrived(false);
    let frame = 0;
    let started = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const drive = (now: number) => {
      if (!started) started = now;
      const t = Math.min(1, (now - started) / (DRIVE_SECONDS * 1000));
      // Pulls away, cruises, then eases to a stop
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      setShown(target * eased);
      if (t < 1) {
        frame = requestAnimationFrame(drive);
        return;
      }
      setDriving(false);
      setArrived(isComplete);
      timers.push(setTimeout(() => setLap(lap => lap + 1), HOLD_SECONDS * 1000));
    };
    timers.push(setTimeout(() => {
      setResetting(false);
      setDriving(true);
      frame = requestAnimationFrame(drive);
    }, 120));
    return () => { cancelAnimationFrame(frame); timers.forEach(clearTimeout); };
  }, [target, isComplete, lap]);
  // A short flash on arrival, then the lights go quiet
  const [arrivalFlash, setArrivalFlash] = useState(false);
  useEffect(() => {
    if (!arrived) return;
    setArrivalFlash(true);
    const stop = setTimeout(() => setArrivalFlash(false), 2500);
    return () => clearTimeout(stop);
  }, [arrived]);

  const [time] = useState<TimeOfDay>(() => {
    // ?scene=day, dusk or night shows that scene, to check each one without waiting for the clock
    const asked = new URLSearchParams(window.location.search).get("scene");
    return asked && asked in SCENES ? asked as TimeOfDay : timeOfDay();
  });
  const scene = SCENES[time];

  // Navy words on the bright daytime sky, white once it gets dark
  const isDay = time === "day";
  const card = (
    <div
      className={`relative h-56 overflow-hidden rounded-xl shadow-lg ${href ? "transition hover:-translate-y-0.5 hover:shadow-xl" : ""}`}
      style={{ background: scene.sky }}
      data-time={time}
      role="img"
      aria-label={isComplete ? "Program complete: every requirement met" : `Overall progress ${target}% across ${requirementCount} requirements`}
    >
      <style>{`
        @keyframes recap-flash { 0%, 49% { opacity: 1 } 50%, 100% { opacity: 0.15 } }
        .recap-flash-red { animation: recap-flash 0.5s infinite }
        .recap-flash-blue { animation: recap-flash 0.5s infinite 0.25s }
        @keyframes recap-fall { 0% { transform: translateY(-10px) rotate(0); opacity: 1 } 100% { transform: translateY(240px) rotate(540deg); opacity: 0 } }
        .recap-confetti { animation-name: recap-fall; animation-timing-function: ease-in; animation-fill-mode: both }
        @media (prefers-reduced-motion: reduce) { .recap-flash-red, .recap-flash-blue, .recap-confetti { animation: none } }
      `}</style>

      <SkyLight scene={scene} time={time} />
      {/* The city along the bottom of the card */}
      <div className="absolute inset-x-0 bottom-0 h-32">
        <Skyline scene={scene} time={time} />
        <Hospital scene={scene} />
        {/* Road with lane markings */}
        <div className="absolute inset-x-0 bottom-0 h-6" style={{ backgroundColor: scene.road }}>
          <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-[repeating-linear-gradient(90deg,#64748b_0_14px,transparent_14px_28px)]" />
        </div>
        {/* Progress line along the curb */}
        <div className="absolute bottom-6 left-0 h-1 bg-white/20" style={{ right: HOSPITAL_WIDTH }}>
          <div
            className={`h-full ${isComplete ? "bg-green-500" : "bg-cyan-400"}`}
            style={{ width: `${shown}%` }}
          />
        </div>
        {/* The ambulance's front bumper meets the progress point; at 100% it pulls up to the hospital */}
        <div className="absolute bottom-[1.6rem] left-0" style={{ right: HOSPITAL_WIDTH }}>
          <div
            className="absolute bottom-0"
            style={{
              left: `calc(${shown}% - ${(shown / 100) * AMBULANCE_WIDTH}px)`,
              opacity: resetting ? 0 : 1,
              transition: resetting ? "none" : "opacity 0.3s",
            }}
          >
            <Ambulance lightsOn={driving || arrivalFlash} />
          </div>
        </div>
      </div>
      {arrived && <Confetti key={lap} />}

      <div className={`relative z-10 flex items-start justify-between gap-4 p-5 ${isDay ? "text-[#13294b]" : "text-white"}`}>
        <div>
          <p className="text-lg font-bold">{isComplete ? "Program Complete" : "Overall Progress"}</p>
          <p className={`text-sm font-medium ${isDay ? "text-[#13294b]/80" : "text-slate-200"}`}>
            {isComplete ? `All ${requirementCount} requirements met` : `Across ${requirementCount} requirements`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {isComplete && (
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-green-500 text-white shadow-lg">
              <Check className="h-6 w-6" strokeWidth={3} />
            </span>
          )}
          <p className="text-5xl font-bold tabular-nums">{Math.round(shown)}%</p>
        </div>
      </div>
    </div>
  );
  return href ? <Link href={href} className="block">{card}</Link> : card;
}
