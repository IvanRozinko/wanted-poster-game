/**
 * Inline SVG art: the bounty symbols and the sample product packshots.
 * Drawn with the same thick dark outline as the case study's characters.
 */

const OUTLINE = 'stroke="#2b1a0e" stroke-width="4" stroke-linejoin="round"';
const PACK_OUTLINE = 'stroke="#161616" stroke-width="7" stroke-linejoin="round"';

export const SYMBOL_ART = {
  nugget: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M10 40 18 20l16-6 16 8 6 18-12 12H20z" fill="#f5b301" ${OUTLINE}/>
      <path d="M20 24l12-4 6 6-10 4z" fill="#ffe27a"/>
    </svg>`,

  horseshoe: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M14 54V30a18 18 0 0 1 36 0v24h-10V30a8 8 0 0 0-16 0v24z" fill="#9aa3ab" ${OUTLINE}/>
      <circle cx="19" cy="34" r="2" fill="#2b1a0e"/>
      <circle cx="45" cy="34" r="2" fill="#2b1a0e"/>
      <circle cx="20" cy="45" r="2" fill="#2b1a0e"/>
      <circle cx="44" cy="45" r="2" fill="#2b1a0e"/>
    </svg>`,

  star: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 5l7 17 19 2-14 12 4 19-16-10-16 10 4-19L6 24l19-2z" fill="#ffd23f" ${OUTLINE}/>
      <circle cx="32" cy="33" r="7" fill="#e0a800" ${OUTLINE}/>
    </svg>`,

  bag: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M24 16h16l-4 8c12 4 18 14 18 22 0 8-8 12-22 12S10 54 10 46c0-8 6-18 18-22z" fill="#c9a26b" ${OUTLINE}/>
      <path d="M22 10h20l-4 6H26z" fill="#c9a26b" ${OUTLINE}/>
      <path d="M24 24h16" ${OUTLINE}/>
      <path d="M26 38l6-6 7 4 2 8-5 5h-8l-4-5z" fill="#f5b301" stroke="#2b1a0e" stroke-width="3"/>
    </svg>`,
};

const svgToDataUri = (svg) => 'data:image/svg+xml,' + encodeURIComponent(svg.trim());

/**
 * Made-up products standing in for a real scan result.
 * In the app these fields would come from the product catalogue after the barcode scan.
 */
export const SAMPLE_PRODUCTS = [
  {
    id: 'beans',
    name: 'Prairie Beans',
    shortName: 'Beans',
    isPhoto: false,
    imageSrc: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240">
        <path d="M40 42v156c0 12 27 20 60 20s60-8 60-20V42" fill="#c8371e" ${PACK_OUTLINE}/>
        <path d="M40 84h120v82H40z" fill="#f4e3c1" ${PACK_OUTLINE}/>
        <ellipse cx="100" cy="42" rx="60" ry="17" fill="#cfd3d6" ${PACK_OUTLINE}/>
        <text x="100" y="118" font-family="Georgia" font-weight="bold" font-size="25" text-anchor="middle">PRAIRIE</text>
        <text x="100" y="150" font-family="Georgia" font-weight="bold" font-size="30" fill="#c8371e" text-anchor="middle">BEANS</text>
      </svg>`),
  },
  {
    id: 'oats',
    name: 'Sunny Oats',
    shortName: 'Oats',
    isPhoto: false,
    imageSrc: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240">
        <path d="M150 22l26 14v188l-26-8z" fill="#d99a00" ${PACK_OUTLINE}/>
        <path d="M40 22h110v194H40z" fill="#ffc928" ${PACK_OUTLINE}/>
        <circle cx="95" cy="80" r="30" fill="#ff8a1f" ${PACK_OUTLINE}/>
        <path d="M60 150q35-24 70 0" fill="none" ${PACK_OUTLINE}/>
        <text x="95" y="186" font-family="Georgia" font-weight="bold" font-size="24" text-anchor="middle">SUNNY OATS</text>
      </svg>`),
  },
  {
    id: 'cream',
    name: 'Desert Rose Cream',
    shortName: 'Cream',
    isPhoto: false,
    imageSrc: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240">
        <path d="M56 20h88l-12 168H68z" fill="#f49ac1" ${PACK_OUTLINE}/>
        <path d="M56 20h88v12H56z" fill="#fff" ${PACK_OUTLINE}/>
        <rect x="74" y="188" width="52" height="38" rx="6" fill="#fff" ${PACK_OUTLINE}/>
        <circle cx="100" cy="84" r="20" fill="#e0457b" ${PACK_OUTLINE}/>
        <text x="100" y="140" font-family="Georgia" font-weight="bold" font-size="18" text-anchor="middle">DESERT</text>
        <text x="100" y="162" font-family="Georgia" font-weight="bold" font-size="18" text-anchor="middle">ROSE</text>
      </svg>`),
  },
];
