import { CABLES, OBJECTS, RUBBLE } from "./hub-data";

/** Ilustração estática da mesma disposição, disponível antes do JavaScript e sem WebGL. */
export function SceneStill() {
  const project = ([x, y, z]: number[]) => [500 + x * 94, 540 - y * 94 + z * 10];
  return (
    <svg className="hub-still" viewBox="0 0 1000 660" aria-hidden="true" focusable="false">
      <ellipse cx="505" cy="552" rx="418" ry="25" fill="var(--scene-gray)" opacity=".15" />
      {CABLES.map((cable, i) => {
        const p = cable.points.map(project);
        return <path key={i} d={`M ${p[0]} C ${p[1]} ${p[2]} ${p[3]} ${p.slice(4).map((point) => `L ${point}`).join(" ")}`}
          fill="none" stroke={`var(--${cable.tone === "red" ? "red-ink" : `scene-${cable.tone}`})`}
          strokeWidth={cable.radius * 100} />;
      })}
      {[...OBJECTS].sort((a, b) => a.position[2] - b.position[2]).map((item) => {
        const [x, y] = project(item.position);
        const w = item.size * 92 * (item.stretch?.[0] ?? 1);
        const h = item.size * 92 * (item.stretch?.[1] ?? 1);
        if (item.id === "rack") return (
          <g key={item.id} transform={`translate(${x - w * .23} ${y - h})`}>
            <path d={`M0 0 L${w * .42} 0 L${w * .49} 12 V${h} H0Z`} fill="var(--scene-ink)" />
            {Array.from({ length: 12 }, (_, i) => (
              <g key={i} transform={`translate(8 ${15 + i * (h - 30) / 12})`}>
                <rect width={w * .36} height={h / 15} rx="2" fill="var(--scene-gray)" />
                <path d={`M10 8 H${w * .28} M10 13 H${w * .23}`} stroke="var(--scene-screen)" opacity=".45" />
              </g>
            ))}
          </g>
        );
        if (item.id === "tower") return <rect key={item.id} x={x - w * .22} y={y - h} width={w * .44} height={h} rx="2" fill="var(--scene-gray)" />;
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
        const depth = w * (.15 + Math.abs(Math.sin(item.rotation[1])) * .3);
        return (
          <g key={item.id} transform={`translate(${x} ${y}) rotate(${-item.rotation[2] * 180 / Math.PI})`}>
            <path d={`M${-front / 2} ${-h} L${front / 2 + depth} ${-h * .88} V-12 L${front / 2} 0Z`} fill="var(--scene-gray)" />
            <rect x={-front / 2} y={-h} width={front} height={h * .93} rx="2" fill="var(--scene-case)" stroke="var(--scene-gray)" strokeWidth="2" />
            <rect x={-front * .41} y={-h * .88} width={front * .82} height={h * .62} rx="2" fill="var(--scene-screen)" stroke="var(--scene-ink)" strokeWidth="3" />
            <image href="/logo-black.png" x={-front * .32} y={-h * .68} width={front * .64} height={h * .2} preserveAspectRatio="xMidYMid meet" />
            <path d={`M${-front * .25} -5 H${front * .25}`} stroke="var(--scene-gray)" strokeWidth="6" />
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
