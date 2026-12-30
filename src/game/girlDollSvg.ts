import { GirlWardrobeState } from '../types/game';
import { getWardrobeItem } from '../data/progressionData';

export type DollPose = 'idle' | 'walkA' | 'walkB' | 'cheer';

function renderAuraBack(styleKey: string, p: string, s: string, a: string, pose: DollPose): string {
  const pulse = pose === 'walkA' ? 1.04 : pose === 'walkB' ? 0.96 : 1;
  if (styleKey === 'magic-circle') {
    return `
      <g transform="translate(140, 296) scale(${pulse})">
        <ellipse cx="0" cy="0" rx="88" ry="26" fill="${p}" fill-opacity="0.18" stroke="${p}" stroke-width="3"/>
        <ellipse cx="0" cy="0" rx="68" ry="18" fill="none" stroke="${s}" stroke-width="2" stroke-dasharray="10 6"/>
        <polygon points="0,-24 62,12 -62,12" fill="none" stroke="${a}" stroke-width="2.2" stroke-opacity="0.85"/>
        <polygon points="0,24 62,-12 -62,-12" fill="none" stroke="${a}" stroke-width="2.2" stroke-opacity="0.85"/>
      </g>
      <g fill="${a}" opacity="0.9">
        <circle cx="50" cy="195" r="4"/><circle cx="232" cy="180" r="5"/>
        <path d="M58,125 l3,8 l8,3 l-8,3 l-3,8 l-3,-8 l-8,-3 l8,-3z"/>
        <path d="M225,112 l3,7 l7,3 l-7,3 l-3,7 l-3,-7 l-7,-3 l7,-3z"/>
      </g>
    `;
  }
  if (styleKey === 'sakura-trail') {
    return `
      <g transform="translate(140, 298) scale(${pulse})">
        <ellipse cx="0" cy="0" rx="80" ry="22" fill="${p}" fill-opacity="0.2" stroke="${p}" stroke-width="2.5" stroke-dasharray="8 5"/>
      </g>
      <g opacity="0.92">
        <ellipse cx="52" cy="245" rx="7" ry="4" transform="rotate(-25 52 245)" fill="${p}"/>
        <ellipse cx="228" cy="220" rx="8" ry="4.5" transform="rotate(20 228 220)" fill="${s}"/>
        <ellipse cx="66" cy="148" rx="6" ry="3.5" transform="rotate(35 66 148)" fill="${p}"/>
        <ellipse cx="220" cy="135" rx="7" ry="4" transform="rotate(-30 220 135)" fill="${p}"/>
        <circle cx="48" cy="192" r="3.5" fill="${a}"/>
        <circle cx="236" cy="175" r="4" fill="${a}"/>
      </g>
    `;
  }
  return `
    <g transform="translate(140, 298) scale(${pulse})">
      <ellipse cx="0" cy="0" rx="70" ry="18" fill="${p}" fill-opacity="0.18" stroke="${s}" stroke-width="2"/>
    </g>
    <g fill="${a}" opacity="0.75">
      <circle cx="62" cy="210" r="3"/><circle cx="222" cy="202" r="3.5"/>
    </g>
  `;
}

function renderWings(styleKey: string, p: string, s: string, a: string, pose: DollPose): string {
  const flap = pose === 'walkA' ? 6 : pose === 'walkB' ? -6 : pose === 'cheer' ? -9 : 0;
  if (styleKey === 'none') return '';
  if (styleKey === 'giant-bow') {
    return `
      <g transform="translate(140, 206)">
        <path d="M-8,8 L-42,68 L-16,58 Z" fill="${p}" stroke="#9d174d" stroke-width="3" stroke-linejoin="round"/>
        <path d="M8,8 L42,68 L16,58 Z" fill="${p}" stroke="#9d174d" stroke-width="3" stroke-linejoin="round"/>
        <path d="M-4,0 C-48,-36 -74,10 -12,14 Z" fill="${s}" stroke="#9d174d" stroke-width="3"/>
        <path d="M4,0 C48,-36 74,10 12,14 Z" fill="${s}" stroke="#9d174d" stroke-width="3"/>
        <circle cx="0" cy="5" r="10" fill="${a}" stroke="#9d174d" stroke-width="2.5"/>
      </g>
    `;
  }
  if (styleKey === 'butterfly') {
    return `
      <g transform="translate(140, 195)">
        <g transform="rotate(${-flap})">
          <path d="M-6,-4 C-68,-64 -106,-16 -76,22 C-54,44 -14,22 -6,8 Z" fill="${p}" fill-opacity="0.78" stroke="#312e81" stroke-width="3"/>
          <path d="M-8,12 C-66,24 -76,68 -42,72 C-18,74 -6,42 -6,20 Z" fill="${s}" fill-opacity="0.75" stroke="#312e81" stroke-width="3"/>
          <circle cx="-54" cy="-12" r="9" fill="${a}" fill-opacity="0.85"/>
          <circle cx="-42" cy="46" r="6" fill="#ffffff" fill-opacity="0.8"/>
        </g>
        <g transform="rotate(${flap})">
          <path d="M6,-4 C68,-64 106,-16 76,22 C54,44 14,22 6,8 Z" fill="${p}" fill-opacity="0.78" stroke="#312e81" stroke-width="3"/>
          <path d="M8,12 C66,24 76,68 42,72 C18,74 6,42 6,20 Z" fill="${s}" fill-opacity="0.75" stroke="#312e81" stroke-width="3"/>
          <circle cx="54" cy="-12" r="9" fill="${a}" fill-opacity="0.85"/>
          <circle cx="42" cy="46" r="6" fill="#ffffff" fill-opacity="0.8"/>
        </g>
      </g>
    `;
  }
  // angel wings
  return `
    <g transform="translate(140, 195)">
      <g transform="rotate(${-flap})">
        <path d="M-8,-6 C-62,-56 -102,-24 -86,10 C-74,18 -64,16 -76,30 C-56,38 -30,28 -8,14 Z" fill="${p}" stroke="#475569" stroke-width="3" stroke-linejoin="round"/>
        <path d="M-12,6 C-52,-20 -74,-6 -62,12 C-42,20 -20,16 -12,12 Z" fill="${s}" fill-opacity="0.85"/>
      </g>
      <g transform="rotate(${flap})">
        <path d="M8,-6 C62,-56 102,-24 86,10 C74,18 64,16 76,30 C56,38 30,28 8,14 Z" fill="${p}" stroke="#475569" stroke-width="3" stroke-linejoin="round"/>
        <path d="M12,6 C52,-20 74,-6 62,12 C42,20 20,16 12,12 Z" fill="${s}" fill-opacity="0.85"/>
      </g>
      <circle cx="0" cy="4" r="6" fill="${a}"/>
    </g>
  `;
}

function renderHairBack(styleKey: string, p: string, s: string, a: string): string {
  if (styleKey === 'twin-tails') {
    return `
      <g stroke="#3b1d2a" stroke-width="3" stroke-linejoin="round">
        <path d="M86,112 C46,126 34,186 50,236 C64,224 78,200 84,160 Z" fill="${p}"/>
        <path d="M194,112 C234,126 246,186 230,236 C216,224 202,200 196,160 Z" fill="${p}"/>
        <circle cx="82" cy="118" r="9" fill="${a}"/>
        <circle cx="198" cy="118" r="9" fill="${a}"/>
      </g>
    `;
  }
  if (styleKey === 'double-bun') {
    return `
      <g stroke="#311042" stroke-width="3">
        <circle cx="84" cy="78" r="24" fill="${p}"/>
        <circle cx="196" cy="78" r="24" fill="${p}"/>
        <circle cx="84" cy="74" r="14" fill="${s}" fill-opacity="0.55" stroke="none"/>
        <circle cx="196" cy="74" r="14" fill="${s}" fill-opacity="0.55" stroke="none"/>
        <path d="M74,142 C66,186 68,220 82,240 C92,226 98,196 100,162 Z" fill="${p}"/>
        <path d="M206,142 C214,186 212,220 198,240 C188,226 182,196 180,162 Z" fill="${p}"/>
      </g>
    `;
  }
  if (styleKey === 'princess-flow') {
    return `
      <g stroke="#1e293b" stroke-width="3" stroke-linejoin="round">
        <path d="M78,94 C54,140 50,214 68,256 C96,262 120,256 140,254 C160,256 184,262 212,256 C230,214 226,140 202,94 Z" fill="${p}"/>
        <path d="M88,120 C74,162 72,208 84,240" fill="none" stroke="${s}" stroke-width="6" stroke-linecap="round"/>
        <path d="M192,120 C206,162 208,208 196,240" fill="none" stroke="${s}" stroke-width="6" stroke-linecap="round"/>
      </g>
    `;
  }
  // long-wavy default
  return `
    <g stroke="#3f2314" stroke-width="3" stroke-linejoin="round">
      <path d="M82,92 C60,136 58,204 76,240 C94,246 116,244 140,242 C164,244 186,246 204,240 C222,204 220,136 198,92 Z" fill="${p}"/>
      <path d="M86,136 C76,174 78,208 90,228" fill="none" stroke="${s}" stroke-width="5" stroke-linecap="round"/>
      <path d="M194,136 C204,174 202,208 190,228" fill="none" stroke="${s}" stroke-width="5" stroke-linecap="round"/>
    </g>
  `;
}

function renderOutfit(styleKey: string, p: string, s: string, a: string, pose: DollPose): string {
  const leftLegY = pose === 'walkA' ? -6 : pose === 'walkB' ? 4 : 0;
  const rightLegY = pose === 'walkA' ? 4 : pose === 'walkB' ? -6 : 0;
  const leftArmAngle = pose === 'walkA' ? 14 : pose === 'walkB' ? -14 : pose === 'cheer' ? -38 : 0;
  const rightArmAngle = pose === 'walkA' ? -14 : pose === 'walkB' ? 14 : pose === 'cheer' ? 28 : 0;

  // Legs & Boots
  const legs = `
    <g stroke="#33223b" stroke-width="3" stroke-linejoin="round">
      <g transform="translate(0, ${leftLegY})">
        <rect x="113" y="256" width="16" height="34" rx="7" fill="#ffe3cf"/>
        <path d="M108,278 h24 v14 c0,6 -4,10 -12,10 s-12,-4 -12,-10 z" fill="${p}"/>
        <path d="M108,284 h24" stroke="${a}" stroke-width="3"/>
      </g>
      <g transform="translate(0, ${rightLegY})">
        <rect x="151" y="256" width="16" height="34" rx="7" fill="#ffe3cf"/>
        <path d="M148,278 h24 v14 c0,6 -4,10 -12,10 s-12,-4 -12,-10 z" fill="${p}"/>
        <path d="M148,284 h24" stroke="${a}" stroke-width="3"/>
      </g>
    </g>
  `;

  // Skirt silhouette per dress style
  let dressBody = '';
  if (styleKey === 'ballgown') {
    dressBody = `
      <g stroke="#3b1837" stroke-width="3" stroke-linejoin="round">
        <path d="M114,174 L166,174 L172,210 L108,210 Z" fill="${p}"/>
        <path d="M108,208 C82,226 70,256 78,272 C106,282 174,282 202,272 C210,256 198,226 172,208 Z" fill="${s}"/>
        <path d="M84,264 Q102,278 120,264 Q140,278 160,264 Q178,278 196,264" fill="none" stroke="${p}" stroke-width="4"/>
        <path d="M104,210 L176,210 L182,238 Q140,252 98,238 Z" fill="${p}" fill-opacity="0.88"/>
        <path d="M132,208 L148,208 L156,220 L140,214 L124,220 Z" fill="${a}"/>
      </g>
    `;
  } else if (styleKey === 'elf-tunic') {
    dressBody = `
      <g stroke="#134e4a" stroke-width="3" stroke-linejoin="round">
        <path d="M114,174 L166,174 L174,212 L106,212 Z" fill="${p}"/>
        <path d="M106,210 L86,264 L112,256 L140,274 L168,256 L194,264 L174,210 Z" fill="${s}"/>
        <path d="M112,210 L168,210 L176,246 L140,262 L104,246 Z" fill="${p}" fill-opacity="0.9"/>
        <path d="M116,174 Q140,192 164,174" fill="${s}"/>
        <circle cx="140" cy="212" r="6" fill="${a}"/>
      </g>
    `;
  } else if (styleKey === 'galaxy-gown') {
    dressBody = `
      <g stroke="#1e1b4b" stroke-width="3" stroke-linejoin="round">
        <path d="M113,174 L167,174 L173,210 L107,210 Z" fill="${p}"/>
        <path d="M107,208 C84,228 74,258 82,275 C110,285 170,285 198,275 C206,258 196,228 173,208 Z" fill="${p}"/>
        <path d="M88,258 Q140,242 192,258 L196,274 Q140,284 84,274 Z" fill="${s}" fill-opacity="0.55" stroke="none"/>
        <path d="M118,174 L140,194 L162,174" fill="${s}"/>
        <g fill="${a}" stroke="none">
          <path d="M116,244 l3,6 l6,2 l-6,2 l-3,6 l-3,-6 l-6,-2 l6,-2z"/>
          <path d="M164,236 l3,6 l6,2 l-6,2 l-3,6 l-3,-6 l-6,-2 l6,-2z"/>
          <circle cx="140" cy="260" r="3.5"/><circle cx="102" cy="262" r="2.5"/><circle cx="176" cy="262" r="2.5"/>
        </g>
      </g>
    `;
  } else {
    // academy-pleated default
    dressBody = `
      <g stroke="#312e81" stroke-width="3" stroke-linejoin="round">
        <path d="M114,174 L166,174 L170,210 L110,210 Z" fill="${s}"/>
        <path d="M110,174 L140,192 L170,174 L174,190 L140,204 L106,190 Z" fill="${p}"/>
        <path d="M110,208 L88,262 Q140,274 192,262 L170,208 Z" fill="${p}"/>
        <line x1="126" y1="210" x2="116" y2="264" stroke="#312e81" stroke-width="2" stroke-opacity="0.45"/>
        <line x1="140" y1="210" x2="140" y2="266" stroke="#312e81" stroke-width="2" stroke-opacity="0.45"/>
        <line x1="154" y1="210" x2="164" y2="264" stroke="#312e81" stroke-width="2" stroke-opacity="0.45"/>
        <path d="M130,192 L150,192 L145,204 L135,204 Z" fill="${a}"/>
        <circle cx="140" cy="194" r="5" fill="${a}"/>
      </g>
    `;
  }

  // Arms
  const arms = `
    <g stroke="#3b2238" stroke-width="3" stroke-linecap="round">
      <g transform="translate(112, 180) rotate(${leftArmAngle})">
        <path d="M0,0 C-14,12 -18,28 -14,42" fill="none" stroke="${s}" stroke-width="14"/>
        <path d="M0,0 C-14,12 -18,28 -14,42" fill="none" stroke="#3b2238" stroke-width="2.5"/>
        <circle cx="-14" cy="44" r="7" fill="#ffe3cf"/>
      </g>
      <g transform="translate(168, 180) rotate(${rightArmAngle})">
        <path d="M0,0 C14,12 18,28 14,42" fill="none" stroke="${s}" stroke-width="14"/>
        <path d="M0,0 C14,12 18,28 14,42" fill="none" stroke="#3b2238" stroke-width="2.5"/>
        <circle cx="14" cy="44" r="7" fill="#ffe3cf"/>
      </g>
    </g>
  `;

  return `${legs}${arms}${dressBody}`;
}

function renderFaceAndHairFront(hairStyle: string, p: string, s: string): string {
  return `
    <g>
      <!-- Neck -->
      <rect x="132" y="160" width="16" height="18" rx="6" fill="#ffd6bc" stroke="#3f2314" stroke-width="2.5"/>
      <!-- Ears -->
      <circle cx="92" cy="128" r="9" fill="#ffe3cf" stroke="#3f2314" stroke-width="2.5"/>
      <circle cx="188" cy="128" r="9" fill="#ffe3cf" stroke="#3f2314" stroke-width="2.5"/>
      <!-- Head -->
      <ellipse cx="140" cy="124" rx="46" ry="43" fill="#ffe8d6" stroke="#3f2314" stroke-width="3"/>
      <!-- Rosy Cheeks -->
      <ellipse cx="110" cy="138" rx="9" ry="5" fill="#fb7185" fill-opacity="0.38"/>
      <ellipse cx="170" cy="138" rx="9" ry="5" fill="#fb7185" fill-opacity="0.38"/>
      <!-- Big Anime-Cartoon Eyes -->
      <g>
        <ellipse cx="120" cy="126" rx="8.5" ry="10.5" fill="#311042"/>
        <ellipse cx="120" cy="129" rx="6" ry="5" fill="#7c3aed" fill-opacity="0.65"/>
        <circle cx="117" cy="121" r="3.4" fill="#ffffff"/>
        <circle cx="123" cy="130" r="1.7" fill="#ffffff"/>
        <path d="M109,117 Q120,111 129,117" fill="none" stroke="#311042" stroke-width="3" stroke-linecap="round"/>

        <ellipse cx="160" cy="126" rx="8.5" ry="10.5" fill="#311042"/>
        <ellipse cx="160" cy="129" rx="6" ry="5" fill="#7c3aed" fill-opacity="0.65"/>
        <circle cx="157" cy="121" r="3.4" fill="#ffffff"/>
        <circle cx="163" cy="130" r="1.7" fill="#ffffff"/>
        <path d="M151,117 Q160,111 171,117" fill="none" stroke="#311042" stroke-width="3" stroke-linecap="round"/>
      </g>
      <!-- Happy Smile -->
      <path d="M132,143 Q140,151 148,143" fill="none" stroke="#9f1239" stroke-width="2.8" stroke-linecap="round"/>
      <!-- Front Bangs -->
      <path d="M90,118 C90,78 190,78 190,118 C184,96 172,94 162,108 C154,94 146,94 140,110 C134,94 124,94 116,108 C108,96 96,98 90,118 Z"
            fill="${p}" stroke="#3f2314" stroke-width="3" stroke-linejoin="round"/>
      <!-- Hair Shine -->
      <path d="M106,96 Q140,86 174,96" fill="none" stroke="${s}" stroke-width="5" stroke-linecap="round" opacity="0.65"/>
      ${hairStyle === 'twin-tails' ? `<path d="M94,116 Q98,136 92,150" fill="none" stroke="${p}" stroke-width="6" stroke-linecap="round"/>` : ''}
    </g>
  `;
}

function renderHeadwear(styleKey: string, p: string, s: string, a: string): string {
  if (styleKey === 'flower-crown') {
    return `
      <g transform="translate(140, 82)" stroke="#3f2314" stroke-width="2">
        <path d="M-38,6 Q0,-10 38,6" fill="none" stroke="${a}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="-28" cy="2" r="9" fill="${p}"/><circle cx="-28" cy="2" r="3.5" fill="#fef08a"/>
        <circle cx="0" cy="-4" r="10" fill="${s}"/><circle cx="0" cy="-4" r="4" fill="#fef08a"/>
        <circle cx="28" cy="2" r="9" fill="${p}"/><circle cx="28" cy="2" r="3.5" fill="#fef08a"/>
      </g>
    `;
  }
  if (styleKey === 'cat-ears') {
    return `
      <g transform="translate(140, 82)" stroke="#4c0519" stroke-width="2.5" stroke-linejoin="round">
        <path d="M-38,10 Q0,-8 38,10" fill="none" stroke="${p}" stroke-width="6" stroke-linecap="round"/>
        <polygon points="-36,4 -42,-26 -14,-8" fill="${p}"/>
        <polygon points="-33,0 -37,-17 -20,-7" fill="${s}"/>
        <polygon points="36,4 42,-26 14,-8" fill="${p}"/>
        <polygon points="33,0 37,-17 20,-7" fill="${s}"/>
        <path d="M-4,-8 l4,-8 l4,8 l8,2 l-6,6 l1,8 l-7,-4 l-7,4 l1,-8 l-6,-6z" fill="${a}"/>
      </g>
    `;
  }
  if (styleKey === 'tiara') {
    return `
      <g transform="translate(140, 80)" stroke="#713f12" stroke-width="2.5" stroke-linejoin="round">
        <path d="M-34,10 L-28,-12 L-12,0 L0,-22 L12,0 L28,-12 L34,10 Z" fill="${p}"/>
        <path d="M-28,8 L28,8" stroke="${s}" stroke-width="3"/>
        <polygon points="0,-14 5,-6 0,2 -5,-6" fill="${a}"/>
        <circle cx="-18" cy="2" r="3.5" fill="${s}"/>
        <circle cx="18" cy="2" r="3.5" fill="${s}"/>
      </g>
    `;
  }
  // beret default
  return `
    <g transform="translate(144, 78) rotate(8)" stroke="#312e81" stroke-width="2.8">
      <ellipse cx="0" cy="0" rx="44" ry="20" fill="${p}"/>
      <path d="M-36,-2 Q0,-18 36,-2" fill="none" stroke="${s}" stroke-width="4" stroke-linecap="round" opacity="0.65"/>
      <line x1="0" y1="-20" x2="2" y2="-27" stroke="#312e81" stroke-width="3.5" stroke-linecap="round"/>
      <polygon points="-24,-1 -21,-9 -18,-1 -10,1 -16,6 -14,14 -21,9 -28,14 -26,6 -32,1" fill="${a}" stroke="#713f12" stroke-width="1.5"/>
    </g>
  `;
}

function renderWand(styleKey: string, p: string, s: string, a: string, pose: DollPose): string {
  const lift = pose === 'cheer' ? -24 : pose === 'walkA' ? -6 : pose === 'walkB' ? 5 : 0;
  if (styleKey === 'heart-wand') {
    return `
      <g transform="translate(194, ${192 + lift}) rotate(14)">
        <rect x="-3.5" y="0" width="7" height="72" rx="3.5" fill="${s}" stroke="#831843" stroke-width="2.5"/>
        <path d="M-20,-6 C-34,-20 -18,-30 -6,-14" fill="${s}" stroke="#831843" stroke-width="2"/>
        <path d="M20,-6 C34,-20 18,-30 6,-14" fill="${s}" stroke="#831843" stroke-width="2"/>
        <path d="M0,4 C-20,-10 -24,-28 -10,-32 C-3,-34 0,-26 0,-22 C0,-26 3,-34 10,-32 C24,-28 20,-10 0,4 Z" fill="${p}" stroke="#831843" stroke-width="2.5"/>
        <circle cx="-5" cy="-22" r="3" fill="${a}"/>
      </g>
    `;
  }
  if (styleKey === 'bell-wand') {
    return `
      <g transform="translate(194, ${192 + lift}) rotate(14)">
        <rect x="-3.5" y="0" width="7" height="72" rx="3.5" fill="#bae6fd" stroke="#1e3a8a" stroke-width="2.5"/>
        <circle cx="0" cy="-16" r="16" fill="${p}" fill-opacity="0.35" stroke="${p}" stroke-width="2.5"/>
        <path d="M-11,-10 C-11,-24 11,-24 11,-10 L14,-4 L-14,-4 Z" fill="${s}" stroke="#713f12" stroke-width="2.5"/>
        <circle cx="0" cy="-2" r="4" fill="${a}"/>
        <circle cx="0" cy="-32" r="4.5" fill="${a}"/>
      </g>
    `;
  }
  // star-wand default
  return `
    <g transform="translate(194, ${192 + lift}) rotate(14)">
      <rect x="-3.5" y="0" width="7" height="70" rx="3.5" fill="${a}" stroke="#4c1d95" stroke-width="2.5"/>
      <polygon points="0,-32 6,-18 21,-18 9,-9 14,6 0,-3 -14,6 -9,-9 -21,-18 -6,-18" fill="${p}" stroke="#713f12" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="0" cy="-14" r="5" fill="${s}"/>
    </g>
  `;
}

export function buildGirlCharacterSvg(
  wardrobe: GirlWardrobeState,
  pose: DollPose = 'idle',
  width = 280,
  height = 360
): string {
  const hair = getWardrobeItem(wardrobe.equipped.hair);
  const outfit = getWardrobeItem(wardrobe.equipped.outfit);
  const wings = getWardrobeItem(wardrobe.equipped.wings);
  const headwear = getWardrobeItem(wardrobe.equipped.headwear);
  const wand = getWardrobeItem(wardrobe.equipped.wand);
  const aura = getWardrobeItem(wardrobe.equipped.aura);

  const bobY = pose === 'walkA' || pose === 'walkB' ? -3 : pose === 'cheer' ? -6 : 0;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 340" width="${width}" height="${height}">
    ${renderAuraBack(aura.previewStyleKey, aura.primaryColor, aura.secondaryColor, aura.accentColor, pose)}
    <g transform="translate(0, ${bobY})">
      ${renderWings(wings.previewStyleKey, wings.primaryColor, wings.secondaryColor, wings.accentColor, pose)}
      ${renderHairBack(hair.previewStyleKey, hair.primaryColor, hair.secondaryColor, hair.accentColor)}
      ${renderOutfit(outfit.previewStyleKey, outfit.primaryColor, outfit.secondaryColor, outfit.accentColor, pose)}
      ${renderFaceAndHairFront(hair.previewStyleKey, hair.primaryColor, hair.secondaryColor)}
      ${renderHeadwear(headwear.previewStyleKey, headwear.primaryColor, headwear.secondaryColor, headwear.accentColor)}
      ${renderWand(wand.previewStyleKey, wand.primaryColor, wand.secondaryColor, wand.accentColor, pose)}
    </g>
  </svg>`;
}
