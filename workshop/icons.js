/* Workshop catalogue art. Static fragments for the shared 240 × 186 frame. */
const workshopArt = Object.freeze({
  resistor: {
    color: '#086b6b',
    svg: `<g transform="rotate(-24 120 93)">
      <path d="M25 111v-7q0-11 11-11h168q11 0 11-11v-7" fill="none" stroke="#bce8ee" stroke-width="9" stroke-linecap="round"/>
      <rect x="53" y="68" width="134" height="58" rx="22" fill="#57302b"/>
      <rect x="53" y="62" width="134" height="56" rx="22" fill="#ffd491"/>
      <path d="M77 62h13v56H77z" fill="#9d4833"/>
      <path d="M100 62h13v56h-13z" fill="#302536"/>
      <path d="M123 62h13v56h-13z" fill="#f54242"/>
      <path d="M156 62h11v56h-11z" fill="#e69b0d"/>
      <path d="M55 99h130q-5 19-22 19H77q-17 0-22-19" fill="#632132" opacity=".21"/>
      <path d="M69 77q4-6 14-6h73" fill="none" stroke="#fff9cd" opacity=".7" stroke-width="6" stroke-linecap="round"/>
    </g>`
  },
  led: {
    color: '#583283',
    svg: `<g transform="rotate(15 120 93)" stroke-linecap="round">
      <path d="M104 108v42m32-42v52" stroke="#cecbff" stroke-width="9"/>
      <path d="M85 106V78a35 35 0 0 1 70 0v28" fill="#ff435f"/>
      <path d="M143 52q12 10 12 26v28h-20q21-29 8-54" fill="#c61d55"/>
      <path d="M102 107V86h9m26-8h-18l9 15v14h9" fill="#ffb28e" stroke="#ffb28e" stroke-width="6"/>
      <rect x="76" y="105" width="88" height="17" rx="8" fill="#8b174c"/>
      <rect x="76" y="99" width="88" height="16" rx="8" fill="#ff7980"/>
      <path d="M97 76q1-15 17-21" fill="none" stroke="#fff0d3" stroke-width="9"/>
      <path d="M120 15v12M77 29l8 11M52 62l14 4m97-37-8 11m33 22-14 4" stroke="#ffdb74" stroke-width="7"/>
    </g>`
  },
  bits: {
    color: '#aa4631',
    svg: `<g transform="rotate(-10 120 93)">
      <path d="M57 44v98m18-98v98m18-98v98m18-98v98m18-98v98m18-98v98m18-98v98m18-98v98" stroke="#ffd484" stroke-width="10"/>
      <rect x="39" y="59" width="162" height="75" rx="13" fill="#69252e"/>
      <rect x="39" y="51" width="162" height="75" rx="13" fill="#25354c"/>
      <path d="M57 69v39m18-39v39m18-39v39m18-39v39m18-39v39m18-39v39m18-39v39m18-39v39" stroke="#101c33" stroke-width="13" stroke-linecap="round"/>
      <path d="M57 63v24m36-24v24m18-24v24m54-24v24" stroke="#68f6dc" stroke-width="13"/>
      <path d="M75 88v24m54-24v24m18-24v24m36-24v24" stroke="#ffa26e" stroke-width="13"/>
      <path d="M51 66h12m24 0h12m6 0h12m42 0h12M69 91h12m42 0h12m6 0h12m24 0h12" stroke="#fff8d3" stroke-width="5"/>
    </g>`
  },
  uart: {
    color: '#305899',
    svg: `<rect x="37" y="45" width="166" height="108" rx="19" fill="#14254b"/>
      <rect x="37" y="37" width="166" height="108" rx="19" fill="#b9ddff"/>
      <rect x="46" y="46" width="148" height="90" rx="12" fill="#112d48"/>
      <path d="M69 50v82m25-82v82m26-82v82m26-82v82m25-82v82M50 74h140M50 108h140M50 91h140" stroke="#26506b" stroke-width="2"/>
      <path d="M56 70h21v42h24V70h20v42h39V70h23" stroke="#64ffce" stroke-width="7" stroke-linejoin="round" fill="none"/>
      <circle cx="56" cy="70" r="6" fill="#ffb864"/><circle cx="183" cy="70" r="6" fill="#ffb864"/>`
  },
  relay: {
    color: '#245b79',
    svg: `<path d="M39 61h49v49H39zm0 54h49v49H39zm54 0h49v49H93z" fill="#113855" transform="translate(0 -5)"/>
      <path d="M39 49h49v49H39zm0 54h49v49H39zm54 0h49v49H93z" fill="#4196af"/>
      <path d="M63 74v53h72q23 0 23-19" stroke="#ffde6e" stroke-width="11" fill="none" stroke-linejoin="round"/>
      <circle cx="63" cy="74" r="12" fill="#fff6ae"/>
      <g transform="rotate(16 164 77)">
        <path d="M164 23v10m-40 7 9 8m62 0 9-8m-89 34h9m80 0h9" stroke="#ffda62" stroke-width="6" stroke-linecap="round"/>
        <rect x="149" y="93" width="30" height="26" rx="10" fill="#bdddea"/>
        <path d="M149 102q0-8-8-16a30 30 0 1 1 46 0q-8 8-8 16" fill="#ffda53"/>
        <path d="M158 101l-5-27 11 7 11-7-5 27" stroke="#f08c31" stroke-width="5" stroke-linejoin="round" fill="none"/>
        <path d="M144 66q1-10 12-15" stroke="#fffbc2" stroke-width="6" stroke-linecap="round" fill="none"/>
        <path d="M149 109h30" stroke="#5782a6" stroke-width="5"/>
      </g>`
  },
  cargo: {
    color: '#465298',
    svg: `<ellipse cx="123" cy="145" rx="88" ry="11" fill="#303368"/>
      <path d="M76 68V46m28 64h30" stroke="#253053" stroke-width="12"/>
      <rect x="114" y="98" width="13" height="23" rx="5" fill="#6ee7c4"/>
      <circle cx="76" cy="44" r="9" fill="#ff8275"/>
      <rect x="43" y="113" width="69" height="33" rx="16" fill="#1d2645"/>
      <path d="M60 129h35" stroke="#7584ac" stroke-width="15" stroke-linecap="round"/>
      <rect x="36" y="65" width="80" height="56" rx="19" fill="#35bbaa"/>
      <rect x="36" y="58" width="80" height="56" rx="19" fill="#9dffdc"/>
      <rect x="55" y="69" width="57" height="33" rx="13" fill="#193452"/>
      <path d="M77 82v7m21-7v7" stroke="#8affda" stroke-width="7" stroke-linecap="round"/>
      <path d="M125 79l17-14h64v65l-17 14h-64z" fill="#b65129"/>
      <path d="M125 79l17-14h64l-17 14z" fill="#ffe397"/>
      <path d="M125 79h64v65h-64z" fill="#ffae51"/>
      <path d="M133 87h48v49h-48z" fill="#d57333"/>
      <path d="M133 87l48 49m0-49-48 49" stroke="#ffbf64" stroke-width="10"/>`
  },
  orbit: {
    color: '#30285f',
    svg: `<path d="M37 64h12m-6-6v12m137-35h14m-7-7v14m6 65h10m-5-5v10" stroke="#fff3ab" stroke-width="4" stroke-linecap="round"/>
      <circle cx="68" cy="101" r="3" fill="#fff"/><circle cx="158" cy="21" r="3" fill="#fff"/>
      <path d="M26 166q92-59 188 0z" fill="#9184d0"/>
      <ellipse cx="74" cy="153" rx="14" ry="4" fill="#5b5195"/><ellipse cx="159" cy="149" rx="10" ry="4" fill="#5b5195"/>
      <g transform="rotate(11 120 87)">
        <path d="M103 101q-2 22 17 42 17-23 17-42" fill="#ff7449"/>
        <path d="M112 103l8 25 8-25" fill="#ffe678"/>
        <path d="M120 57V28m-21 62-19 31H65m76-31 19 31h15" stroke="#d7d4fc" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <circle cx="120" cy="28" r="7" fill="#ff735b"/>
        <path d="M88 89V67l17-20h30l17 20v22" fill="#fff4e3"/>
        <circle cx="120" cy="69" r="16" fill="#353361"/><circle cx="120" cy="69" r="10" fill="#5ce5ef"/>
        <path d="M84 88h72v16H84z" fill="#ffbb51"/>
      </g>`
  },
  duel: {
    color: '#553579',
    svg: `<path d="M33 115l88-41 86 41v10l-87 42-87-42z" fill="#331c51"/>
      <path d="M33 115l87-42 87 42-87 42z" fill="#52e3cd"/>
      <path d="M120 73l87 42-58 28-29-14 29-14-29-14-29-14z" fill="#ff7076"/>
      <path d="M62 101l87 42m-58-56 87 42m-116 0 87-42m-58 56 87-42" stroke="#331c51" opacity=".45" stroke-width="4"/>
      <path d="M77 111V54m86 55V39" stroke="#fff4de" stroke-width="6" stroke-linecap="round"/>
      <path d="M74 54L32 69l42 15z" fill="#6affdf"/><path d="M166 39l42 15-42 15z" fill="#ff797b"/>
      <path d="M127 38l-27 31h16l-5 23 30-35h-17z" fill="#ffdc68"/>`
  },
  morse: {
    color: '#934060',
    svg: `<g transform="rotate(-8 120 93)">
      <rect x="41" y="115" width="158" height="32" rx="12" fill="#421e3d"/>
      <rect x="41" y="109" width="158" height="23" rx="10" fill="#ffb569"/>
      <path d="M66 110V87h28v23m52 0V99h27v11" fill="#8d422d"/>
      <path d="M61 87h103V68" stroke="#ffe0a2" stroke-width="11" stroke-linejoin="round" fill="none"/>
      <circle cx="80" cy="86" r="15" fill="#ffb569"/><circle cx="80" cy="86" r="7" fill="#52203b"/>
      <rect x="139" y="54" width="51" height="22" rx="11" fill="#331c36"/>
      <rect x="139" y="52" width="51" height="14" rx="7" fill="#544063"/>
    </g>
    <path d="M51 46h1m20 0h26m20 0h1" stroke="#fff1a7" stroke-width="12" stroke-linecap="round"/>`
  },
  antenna: {
    color: '#185c87',
    svg: `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M84 152l36-88 36 88m-52-45 44 31H92l44-31" stroke="#d3f0ff" stroke-width="8"/>
      <path d="M95 44a32 32 0 0 0 0 45m50-45a32 32 0 0 1 0 45" stroke="#60efd5" stroke-width="10"/>
      <path d="M78 29a59 59 0 0 0 0 75m84-75a59 59 0 0 1 0 75" stroke="#8cfde7" stroke-width="10"/>
      <path d="M77 155h86" stroke="#102e56" stroke-width="11"/>
      <circle cx="120" cy="66" r="15" fill="#ffb552"/><circle cx="116" cy="62" r="5" fill="#fff5a9"/>
    </g>`
  },
  logic: {
    color: '#863962',
    svg: `<path d="M46 66h61m-61 54h61m36-27h53" stroke="#fde0e9" stroke-width="8"/>
      <circle cx="45" cy="66" r="13" fill="#ffce5e"/><circle cx="45" cy="120" r="13" fill="#391d41" stroke="#ffce5e" stroke-width="6"/>
      <circle cx="195" cy="93" r="13" fill="#ffce5e"/>
      <path d="M78 52q37 44 0 92 64 1 92-46-27-46-92-46" fill="#37234a"/>
      <path d="M78 44q37 46 0 92 64 1 92-46-27-46-92-46" fill="#8df5dc"/>
      <path d="M98 54q38 5 54 28" stroke="#dffff0" stroke-width="6" stroke-linecap="round" fill="none"/>
      <path d="M60 45q37 45 0 90" fill="none" stroke="#8df5dc" stroke-width="8" stroke-linecap="round"/>`
  },
  pixel: {
    color: '#454192',
    svg: `<path d="M42 67h17V50h34v17h17V50h34v17h17v34h-17v17h-17v17h-17v17H93v-17H76v-17H59v-17H42z" fill="#2b235f"/>
      <path d="M42 59h17V42h34v17h17V42h34v17h17v34h-17v17h-17v17h-17v17H93v-17H76v-17H59V93H42z" fill="#ff5076"/>
      <path d="M59 59h26v12H71v13H59z" fill="#ffd7cc"/>
      <path d="M144 76h17v17h-17v17h-17v17h-17v17H93v-17h17v-17h17V93h17z" fill="#c82963"/>
      <g transform="rotate(39 166 106)">
        <path d="M151 64h30v74l-15 25-15-25z" fill="#ffdc8a"/>
        <path d="M151 74h30v63h-30z" fill="#ffb23a"/><path d="M171 74h10v63h-10z" fill="#df7528"/>
        <rect x="151" y="51" width="30" height="24" rx="7" fill="#6ef3da"/>
        <path d="M151 69h30v11h-30z" fill="#fff7db"/><path d="M159 151h14l-7 12z" fill="#19223f"/>
      </g>`
  },
  display: {
    color: '#236e62',
    svg: `<path d="M86 153h68m-34-22v22" stroke="#0f303b" stroke-width="12" stroke-linecap="round"/>
      <rect x="38" y="39" width="164" height="100" rx="14" fill="#103444"/>
      <rect x="38" y="36" width="164" height="97" rx="14" fill="#d2ffec"/>
      <rect x="47" y="42" width="146" height="82" rx="7" fill="#18243e"/>
      <path d="M54 49h19v51H54z" fill="#fff9ee"/><path d="M73 49h19v51H73z" fill="#ffd645"/>
      <path d="M92 49h19v51H92z" fill="#36eeee"/><path d="M111 49h19v51h-19z" fill="#52e665"/>
      <path d="M130 49h19v51h-19z" fill="#ff55ce"/><path d="M149 49h19v51h-19z" fill="#ff5748"/>
      <path d="M168 49h18v51h-18z" fill="#456aff"/>
      <path d="M73 100h38v17H73z" fill="#e1efff"/><path d="M111 100h38v17h-38z" fill="#7998b6"/>`
  },
  focus: {
    color: '#9b492f',
    svg: `<path d="M58 93l4-50q1-12 12-6l31 20h30l31-20q11-6 12 6l4 50z" fill="#ffbb65"/>
      <path d="M72 71l2-22 20 15m74 7-2-22-20 15" fill="#e57353"/>
      <rect x="56" y="54" width="128" height="108" rx="52" fill="#71302f"/>
      <rect x="56" y="48" width="128" height="106" rx="51" fill="#ffbb65"/>
      <circle cx="120" cy="101" r="47" fill="#fff0cb"/>
      <path d="M120 59a42 42 0 0 1 42 42" stroke="#ff6956" stroke-width="10" fill="none"/>
      <path d="M120 63v11m-13-8 2 6m-15 1 4 5m-13 6 6 3" stroke="#a9573f" stroke-width="4" stroke-linecap="round"/>
      <path d="M92 103q6 9 13 0m30 0q7 9 13 0m-37 14q5 7 9 0 4 7 9 0" fill="none" stroke="#4d2931" stroke-width="5" stroke-linecap="round"/>
      <path d="M47 98l15 4m-15 14 15-3m131-15-15 4m15 14-15-3" stroke="#ffe0a0" stroke-width="5" stroke-linecap="round"/>
      <path d="M114 85l6-15 6 15z" fill="#e04b43"/>`
  },
  score: {
    color: '#275284',
    svg: `<path d="M35 143l11-79h148l11 79z" fill="#142744"/>
      <rect x="43" y="45" width="74" height="91" rx="10" fill="#ff745e"/>
      <rect x="123" y="45" width="74" height="91" rx="10" fill="#60e6cf"/>
      <path d="M64 78q0-13 15-13t15 13q0 8-11 16l-19 16v4h31" stroke="#fff3d4" fill="none" stroke-linejoin="round" stroke-width="11"/>
      <path d="M147 77l15-11h3v48m-17 0h32" stroke="#142744" fill="none" stroke-width="11" stroke-linejoin="round"/>
      <path d="M43 91h154" stroke="#152945" stroke-width="4" opacity=".42"/>
      <path d="M63 41v14m34-14v14m46-14v14m34-14v14" stroke="#142744" stroke-width="10" stroke-linecap="round"/>
    `
  },
  lapse: {
    color: '#773e7e',
    svg: `<rect x="40" y="60" width="160" height="89" rx="17" fill="#34254d"/>
      <rect x="52" y="41" width="27" height="20" rx="6" fill="#ff906a"/>
      <path d="M87 59l11-23h47l12 23" fill="#ffe6bf"/>
      <rect x="40" y="52" width="160" height="89" rx="17" fill="#ffe6bf"/>
      <path d="M40 77h160v46H40z" fill="#513e6c"/>
      <circle cx="121" cy="94" r="51" fill="#30244d"/>
      <circle cx="121" cy="94" r="43" fill="#ee7764"/>
      <circle cx="121" cy="99" r="26" fill="#ffe384"/>
      <path d="M79 102h84a43 43 0 0 1-84 0" fill="#6c54a3"/>
      <path d="M104 108h34m-27 9h20m-14 9h8" stroke="#ffbd7d" stroke-linecap="round" stroke-width="5"/>
      <path d="M85 83q7-22 30-26" fill="none" stroke="#fff7c0" stroke-width="5" stroke-linecap="round"/>
      <path d="M110 51l14 5-12 10" fill="#fff7c0"/>
      <circle cx="181" cy="66" r="6" fill="#e4484c"/>`
  }
});
