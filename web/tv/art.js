/* Original built-in illustrations. Only static markup enters the SVG parser. */
function illustration(main, manifest) {
  const shape = {
    wifi: `<g transform="translate(120 113)" stroke="#d7ffec" stroke-width="12" stroke-linecap="round" fill="none">
      <path d="M-19 4a27 27 0 0 1 38 0M-37-15a53 53 0 0 1 74 0M-55-34a79 79 0 0 1 110 0"/>
      <circle cy="23" r="3" stroke="#faff87"/></g>`,
    subghz: `<g fill="none" stroke="#e0d8ff" stroke-width="7" stroke-linecap="round">
      <path d="M52 93h10m12-11v22m15-46v70m16-52v36m15-72v106m15-78v51m16-62v72m15-48v24m12-12h10"/>
      <path stroke="#ffac84" d="M120 40v106"/></g>`,
    player: `<g transform="rotate(-16 120 90)"><circle cx="116" cy="94" r="62" fill="#260f2c"/>
      <path d="M66 94a50 50 0 0 1 50-50m50 50a50 50 0 0 1-50 50m0-89a39 39 0 0 0-39 39m78 0a39 39 0 0 1-39 39" stroke="#693052" stroke-width="4" fill="none"/>
      <circle cx="116" cy="94" r="25" fill="#ffb675"/><circle cx="116" cy="94" r="6" fill="#260f2c"/>
      <path d="M188 68v48l-33 25" stroke="#ffe0cf" stroke-width="8" fill="none"/><circle cx="188" cy="67" r="10" fill="#ffe0cf"/></g>`,
    controller: `<g transform="rotate(-9 120 90)">
      <path d="M92 54h56q27-6 34 22l10 46q4 35-23 23l-24-25H95l-24 25q-27 12-23-23l10-46q7-28 34-22" fill="#652909" transform="translate(0 7)"/>
      <path d="M92 54h56q27-6 34 22l10 46q4 35-23 23l-24-25H95l-24 25q-27 12-23-23l10-46q7-28 34-22" fill="#fff0ca"/>
      <path stroke="#542f21" stroke-width="11" d="M84 70v34M67 87h34"/>
      <circle cx="149" cy="94" r="8" fill="#c53924"/><circle cx="166" cy="77" r="8" fill="#117766"/></g>`,
    action: `<g transform="rotate(13 120 90)"><path fill="#124238" d="M64 74l56-31 56 31v61l-56 31-56-31z"/>
      <path fill="#d2ffe3" d="M64 63l56-31 56 31-56 31z"/><path fill="#8deec2" d="M64 63l56 31v61l-56-31z"/>
      <path fill="#3ec39e" d="M176 63l-56 31v61l56-31z"/>
      <g fill="#093f3a"><ellipse cx="120" cy="63" rx="11" ry="6"/><circle cx="81" cy="92" r="6"/><circle cx="102" cy="125" r="6"/>
      <circle cx="134" cy="132" r="6"/><circle cx="148" cy="109" r="6"/><circle cx="162" cy="87" r="6"/></g></g>`
  };
  const art = document.createElement('div');
  art.className = 'art';
  art.style.backgroundColor = manifest.artwork.color;
  const type = main?.type === 'signal' ? main.bands[0] : main?.type;
  if (type === 'workshop' && Object.hasOwn(workshopArt,main.activity)) {
    // All fragments are bundled with the receiver. The package supplies no markup.
    art.innerHTML = '<svg viewBox="0 0 240 186" aria-hidden="true">' + workshopArt[main.activity].svg + '</svg>';
  } else if (type) {
    art.innerHTML = `<svg viewBox="0 0 240 186" aria-hidden="true">${shape[type]}</svg>`;
  } else {
    art.textContent = manifest.artwork.glyph;
  }
  return art;
}
