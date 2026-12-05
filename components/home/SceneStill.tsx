import { CABLES, OBJECTS, RUBBLE } from "./hub-data";
import { MOBILE_CABLE_COUNT } from "./motion";

/** Ilustração estática da mesma disposição, disponível antes do JavaScript e sem WebGL. */
export function SceneStill() {
  const project = ([x, y, z]: number[]) => [500 + x * 94, 540 - y * 94 + z * 10];
  return (
    <svg className="hub-still" viewBox="0 0 1000 660" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="still-screen-grid" width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill="#f6f6f6" />
          <path d="M10 0 H0 V10" fill="none" stroke="#dcdcdc" strokeWidth=".5" />
        </pattern>
      </defs>
      <ellipse cx="505" cy="552" rx="418" ry="25" fill="var(--scene-gray)" opacity=".15" />
      {CABLES.map((cable, i) => {
        const p = cable.points.map(project);
        return <path key={i} className="hub-still__cable" data-mobile-hidden={i >= MOBILE_CABLE_COUNT ? "true" : undefined}
          d={`M ${p[0]} C ${p[1]} ${p[2]} ${p[3]} ${p.slice(4).map((point) => `L ${point}`).join(" ")}`}
          fill="none" stroke={`var(--${cable.tone === "red" ? "red-ink" : `scene-${cable.tone}`})`}
          strokeWidth={cable.radius * 100} />;
      })}
      {[...OBJECTS].sort((a, b) => a.position[2] - b.position[2]).map((item) => {
        const [x, y] = project(item.position);
        const w = item.size * 92 * (item.stretch?.[0] ?? 1);
        const h = item.size * 92 * (item.model === "panel" ? .57 : item.stretch?.[1] ?? 1);
        if (item.id === "rack") return (
          <g key={item.id} transform={`translate(${x - w * .23} ${y - h})`}>
            <path d={`M0 0 L${w * .36} 0 L${w * .43} 12 V${h} H0Z`} fill="#202020" />
            {Array.from({ length: 12 }, (_, i) => (
              <g key={i} transform={`translate(8 ${15 + i * (h - 30) / 12})`}>
                <rect width={w * .31} height={h / 15} rx="2" fill="#2b2b2b" />
                <path d={`M10 8 H${w * .25} M10 13 H${w * .25} M10 18 H${w * .25}`} stroke="#1a1a1a" />
                <rect x={w * .28} y="9" width="2" height="2" fill={i % 3 ? "#686868" : "#bc0319"} />
              </g>
            ))}
          </g>
        );
        if (item.id === "tower") return <rect key={item.id} x={x - w * .22} y={y - h} width={w * .44} height={h} rx="2" fill="#202020" />;
        if (item.id === "keyboard" || item.id === "console") {
          const keyboard = item.id === "keyboard";
          return (
            <g key={item.id} transform={`translate(${x - w / 2} ${y - h * .17}) skewX(-16)`}>
              <rect width={w} height={h * .21} rx="2" fill="var(--scene-gray)" />
              {Array.from({ length: keyboard ? 30 : 3 }, (_, i) => (
                <rect key={i} x={6 + (i % (keyboard ? 10 : 3)) * (w - 14) / (keyboard ? 10 : 3)}
                  y={4 + Math.floor(i / 10) * 5} width={keyboard ? 6 : 10} height={keyboard ? 3 : 7}
                  fill="var(--scene-ink)" />
              ))}
            </g>
          );
        }
        const front = w * Math.max(.42, Math.cos(item.rotation[1]));
        const depth = item.model === "panel" ? w * .025 : w * (.15 + Math.abs(Math.sin(item.rotation[1])) * .3);
        return (
          <g key={item.id} transform={`translate(${x} ${y}) rotate(${-item.rotation[2] * 180 / Math.PI})`}>
            <path d={`M${-front / 2} ${-h} L${front / 2 + depth} ${-h * .88} V-12 L${front / 2} 0Z`} fill="#2b2b2b" />
            <rect x={-front / 2} y={-h} width={front} height={h * .93} rx="2" fill="#202020" stroke="#1a1a1a" strokeWidth="2" />
            <rect x={-front * .41} y={-h * .88} width={front * .82} height={h * .62} rx="2" fill="url(#still-screen-grid)" stroke="#1a1a1a" strokeWidth="3" />
            <image href="/logo-mbf-oval.png" x={-front * .1} y={-h * .67} width={front * .2} height={h * .2} preserveAspectRatio="xMidYMid meet" />
            {item.model !== "panel" && <path d={`M${-front * .25} -5 H${front * .25}`} stroke="#2b2b2b" strokeWidth="6" />}
          </g>
        );
      })}
      {RUBBLE.map((rock, i) => {
        const [x, y] = project(rock.position);
        return <rect key={i} x={x} y={y} width={rock.size * 100} height={rock.size * 65}
          transform={`rotate(${i * 19} ${x} ${y})`} fill="var(--scene-gray)" />;
      })}
      {/* TODO(visual): trocar a ilustração por um still do WebGL após a conferência visual desta composição. */}
    </svg>
  );
}
