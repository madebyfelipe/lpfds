import { useId } from "react";

export function ChromeStar({ className }: { className: string }) {
  const id = useId();
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2=".8" y2="1">
        <stop stopColor="#fff" /><stop offset=".28" stopColor="#e6e3ff" /><stop offset=".45" stopColor="#645c88" />
        <stop offset=".5" stopColor="#fff" /><stop offset=".7" stopColor="#b7add7" /><stop offset="1" stopColor="#413458" />
      </linearGradient></defs>
      <path d="m50 3 11 31 33-8-22 26 21 27-33-8-12 27-10-30-33 6 23-24L8 22l31 12Z" fill={`url(#${id})`} stroke="#f7eeff" strokeWidth="1.5" />
      <path d="m50 3-2 47 46-24-46 24 45 29-45-29-43 24 43-24L8 22" fill="none" stroke="#fff" strokeOpacity=".6" />
    </svg>
  );
}

export function Landscape() {
  return (
    <svg viewBox="0 0 1440 650" preserveAspectRatio="xMidYMax slice">
      <defs><linearGradient id="psx-mountain" x2=".3" y2="1"><stop stopColor="#c7bbf4" /><stop offset="1" stopColor="#a3c9f8" stopOpacity=".2" /></linearGradient></defs>
      <g fill="url(#psx-mountain)">
        <path d="m400 580 205-180 125 44 290-324 90 25 330 287v218H400Z" />
        <path d="m1000 650 160-220 130-103 150 67v256Z" />
      </g>
      <g stroke="#e3dfff" strokeWidth="1" strokeOpacity=".3">
        <path d="m730 444 290-324-45 259Z" fill="#b9b8f2" fillOpacity=".6" />
        <path d="m1020 120 90 25-135 234Z" fill="#d9ceff" fillOpacity=".6" />
        <path d="m1110 145 131 274-266-40Z" fill="#a8a1eb" fillOpacity=".55" />
        <path d="m730 444 245-65-137 170Z" fill="#c9d4fb" fillOpacity=".6" />
        <path d="m605 400 125 44-134 106Z" fill="#ded4ff" fillOpacity=".6" />
        <path d="m975 379 266 40-50 171Z" fill="#c2c6f5" fillOpacity=".6" />
        <path d="m1290 327-99 263 249-196Z" fill="#dfd9ff" fillOpacity=".6" />
        <path d="m1160 430 130-103-99 263Z" fill="#b1bcf4" fillOpacity=".6" />
      </g>
    </svg>
  );
}

/** Ilustração vetorial procedural, disponível também sem WebGL. */
export function Devices() {
  return (
    <svg viewBox="0 0 760 740" fill="none" className="psx-devices">
      <defs>
        <linearGradient id="psx-metal" x1="0" y1="0" x2="1" y2=".8">
          <stop stopColor="#ffefff" /><stop offset=".18" stopColor="#c9bfdc" /><stop offset=".4" stopColor="#f4e9fa" />
          <stop offset=".63" stopColor="#a49bbd" /><stop offset=".82" stopColor="#d2c9e3" /><stop offset="1" stopColor="#817492" />
        </linearGradient>
        <linearGradient id="psx-edge"><stop stopColor="#746780" /><stop offset=".25" stopColor="#ece2fb" /><stop offset=".5" stopColor="#9d8fab" /><stop offset=".75" stopColor="#fff4ff" /><stop offset="1" stopColor="#776582" /></linearGradient>
        <linearGradient id="psx-screen" x2=".8" y2="1"><stop stopColor="#5745ac" /><stop offset="1" stopColor="#9cc2ff" /></linearGradient>
        <linearGradient id="psx-lens" x2="1" y2="1"><stop stopColor="#d6d9f8" /><stop offset=".35" stopColor="#312c4c" /><stop offset=".65" stopColor="#768ba6" /><stop offset="1" stopColor="#0e1839" /></linearGradient>
        <linearGradient id="psx-pink" x2=".7" y2="1"><stop stopColor="#ffcbf0" stopOpacity=".55" /><stop offset="1" stopColor="#fa94e0" stopOpacity=".8" /></linearGradient>
        <linearGradient id="psx-yellow" x2=".8" y2="1"><stop stopColor="#fff8b1" stopOpacity=".75" /><stop offset="1" stopColor="#f3d36f" stopOpacity=".6" /></linearGradient>
        <linearGradient id="psx-blue" x2="1" y2="1"><stop stopColor="#b0f0ff" stopOpacity=".6" /><stop offset="1" stopColor="#639cf1" stopOpacity=".8" /></linearGradient>
        <radialGradient id="psx-glass"><stop stopColor="#6b6ab2" /><stop offset=".36" stopColor="#101831" /><stop offset=".7" stopColor="#354968" /><stop offset="1" stopColor="#11172d" /></radialGradient>
        <pattern id="psx-grip" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".65" fill="#796c91" /></pattern>
        <filter id="psx-shadow" x="-.4" y="-.4" width="1.8" height="2"><feGaussianBlur stdDeviation="11" /></filter>
      </defs>

      <g stroke="#ffe5fa" strokeWidth="2" strokeLinejoin="round">
        <path d="m305 375 282-64 158 57-279 73Z" fill="url(#psx-pink)" />
        <path d="m305 375 161 66v222l-161-73Z" fill="#f9c6ee" fillOpacity=".4" />
        <path d="m466 441 279-73v221l-279 74Z" fill="url(#psx-pink)" />
        <path d="m320 386 145 60 263-70M465 446v202" strokeOpacity=".55" />
      </g>
      <ellipse cx="529" cy="380" rx="104" ry="20" fill="#ad4da5" opacity=".27" filter="url(#psx-shadow)" />
      <g className="psx-phone">
        <g transform="rotate(13 535 245)">
          <path d="M469 253q-12-6-9-26l14-162q3-32 38-33l79 2q35 1 32 32l-12 171q-1 23-23 24Z" fill="#8c7c9e" stroke="#716482" strokeWidth="3" />
          <path d="M468 248q-11-5-8-26l12-161q3-29 34-31l80 2q32 1 29 31l-13 168q-1 23-24 24Z" fill="url(#psx-metal)" stroke="#f7e8ff" strokeWidth="2" />
          <path d="m483 76 113 3-10 132-114-4Z" fill="#716580" stroke="#eee0f8" strokeWidth="3" />
          <path d="m489 85 98 3-9 114-98-3Z" fill="url(#psx-screen)" stroke="#3e335f" strokeWidth="2" />
          <path d="m481 167 32-27 20 8 33-38 16 38-4 54-98-3Z" fill="#c6b9f5" />
          <path d="m513 140 11 57 9-49 33-38-8 56 24-18-4 54-98-3Z" fill="#9d91da" />
          <path d="m533 148 33-38-8 56Z" fill="#e8d4ff" />
          <rect x="527" y="45" width="31" height="5" rx="2.5" fill="#57465e" /><circle cx="518" cy="47" r="2" fill="#fff4ff" />
          <path d="m495 219 76 2" stroke="#e8ddee" strokeWidth="2" />
          <path d="m466 259 118 2q21 0 21 14l-1 5q-1 12-23 12l-114-3q-20-1-20-14t19-16Z" fill="url(#psx-edge)" stroke="#7b6a89" strokeWidth="2" />
          <path d="m460 282 128 5 14 100q4 33-28 38l-92 4q-37-1-35-28Z" fill="#82718d" stroke="#70607c" strokeWidth="3" />
          <path d="m458 278 126 5 10 103q4 30-27 34l-88 1q-32-1-30-28Z" fill="url(#psx-metal)" stroke="#f6e4ff" strokeWidth="2" />
          <ellipse cx="522" cy="311" rx="26" ry="19" fill="url(#psx-edge)" stroke="#796886" strokeWidth="1.5" />
          <ellipse cx="522" cy="311" rx="14" ry="10" fill="#c5bbd8" stroke="#eee4fd" />
          <path d="m517 297 5-3 5 3m-10 29 5 3 5-3" stroke="#675778" strokeWidth="1.4" />
          <ellipse cx="476" cy="304" rx="10" ry="5" fill="url(#psx-edge)" stroke="#8e7c9d" /><ellipse cx="569" cy="307" rx="10" ry="5" fill="url(#psx-edge)" stroke="#8e7c9d" />
          {Array.from({ length: 12 }, (_, index) => {
            const x = 479 + (index % 3) * 41;
            const y = 341 + Math.floor(index / 3) * 18;
            return <g key={index}><ellipse cx={x} cy={y} rx="15" ry="6" fill="url(#psx-edge)" stroke="#887795" /><path d={`m${x - 3} ${y - 1}h6`} stroke="#766383" strokeWidth="1.5" /></g>;
          })}
          <path d="m505 410 38-1" stroke="#665574" strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>

      <g stroke="#fff2b4" strokeWidth="2" strokeLinejoin="round">
        <path d="m59 601 253-83 211 64-257 98Z" fill="url(#psx-yellow)" />
        <path d="m59 601 207 79v120L59 720Z" fill="#ffec9c" fillOpacity=".55" />
        <path d="m266 680 257-98v145l-257 73Z" fill="url(#psx-yellow)" />
        <path d="m73 605 192 69 243-91M265 674v116" strokeOpacity=".6" />
      </g>
      <ellipse cx="314" cy="578" rx="151" ry="25" fill="#967754" opacity=".3" filter="url(#psx-shadow)" />
      <g className="psx-camera">
        <g transform="rotate(8 310 515)">
          <path d="M174 433q-12-20-20 4l-17 115q-10 68 45 82l70 13q31 4 32-20t-24-28l-61-10q-31-6-23-38l14-83" stroke="#6f6384" strokeWidth="8" />
          <path d="M174 433q-12-20-20 4l-17 115q-10 68 45 82l70 13q31 4 32-20t-24-28l-61-10q-31-6-23-38l14-83" stroke="#e0d3ed" strokeWidth="3" strokeDasharray="2 3" />
          <rect x="168" y="420" width="299" height="177" rx="27" fill="#877a97" stroke="#726783" strokeWidth="2" />
          <rect x="158" y="416" width="299" height="175" rx="26" fill="url(#psx-metal)" stroke="#f5e9ff" strokeWidth="2" />
          <path d="M186 419v170m17-170v170" stroke="#887a96" strokeOpacity=".45" /><path d="M185 422h17v164h-17Z" fill="url(#psx-grip)" opacity=".5" />
          <rect x="209" y="409" width="49" height="9" rx="4" fill="url(#psx-edge)" stroke="#887692" /><ellipse cx="234" cy="408" rx="19" ry="4" fill="#9c91b6" stroke="#e9ddf9" />
          <rect x="291" y="434" width="37" height="24" rx="5" fill="#655b78" stroke="#f8efff" strokeWidth="2" /><rect x="300" y="439" width="18" height="12" rx="2" fill="#292d49" />
          <rect x="363" y="432" width="69" height="29" rx="5" fill="#776b83" stroke="#f7e9ff" strokeWidth="2" /><rect x="370" y="438" width="55" height="16" rx="2" fill="#fff0d8" />
          <path d="m374 440 1 12m7-12 1 12m7-12 1 12m7-12 1 12m7-12 1 12m7-12 1 12" stroke="#c6bac6" />
          <circle cx="357" cy="526" r="62" fill="url(#psx-edge)" stroke="#e8e1f4" strokeWidth="2" />
          <circle cx="357" cy="526" r="52" fill="url(#psx-metal)" stroke="#796c8d" strokeWidth="1.5" />
          <circle cx="357" cy="526" r="43" fill="url(#psx-lens)" stroke="#ece6fa" strokeWidth="3" />
          <circle cx="357" cy="526" r="32" fill="url(#psx-glass)" stroke="#776f90" strokeWidth="4" />
          <circle cx="357" cy="526" r="17" fill="#15182e" stroke="#626589" strokeWidth="2" />
          <ellipse cx="347" cy="513" rx="8" ry="5" fill="#d3e6ff" opacity=".6" transform="rotate(-30 347 513)" />
          <path d="M320 491q24-22 48-14M397 536q-6 23-24 29" stroke="#fff8ff" strokeWidth="2" strokeLinecap="round" />
          <circle cx="277" cy="446" r="3" fill="#6b627c" /><path d="M419 482v72" stroke="#ece1f9" strokeWidth="3" /><path d="m215 556 46 1" stroke="#a89cb6" strokeWidth="2" />
        </g>
      </g>
      <g stroke="#b4e9ff" strokeWidth="2" strokeLinejoin="round">
        <path d="m544 647 154-104 149 58-157 112Z" fill="url(#psx-blue)" />
        <path d="m544 647 146 66v112l-146-63Z" fill="#77baff" fillOpacity=".5" /><path d="m690 713 157-112v126L690 825Z" fill="url(#psx-blue)" />
        <path d="m554 648 135 58 145-103M689 706v105" strokeOpacity=".6" />
      </g>
    </svg>
  );
}
