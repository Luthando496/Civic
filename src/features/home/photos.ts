/** One tile in the home page photo grid. Files live in `public/images/home/`. */
export type HomePhoto = {
  src: string;
  alt: string;
  label: string;
  /** Category slug the tile links to. */
  category: string;
  /** Grid size classes, e.g. "col-span-4 row-span-2". */
  tile: string;
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
};

/** Only add photos with a licence that allows reuse, and fill in the credit. */
export const HOME_PHOTOS: readonly HomePhoto[] = [
  {
    src: "/images/home/potholes.jpg",
    alt: "A digger and road workers beside a water-filled, potholed road",
    label: "Roads & potholes",
    category: "roads-potholes",
    tile: "col-span-4 row-span-2",
    author: "Shaik Faisal Ahmed",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Fix_the_water_so_you_can_fix_the_road.jpg",
  },
  {
    src: "/images/home/flooding.jpg",
    alt: "Homes standing in floodwater under a cloudy sky",
    label: "Water",
    category: "water-sanitation",
    tile: "col-span-2",
    author: "Discott",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Sunken_township_-_Cape_Town.jpg",
  },
  {
    src: "/images/home/power-lines.jpg",
    alt: "Overhead power lines above a dense neighbourhood",
    label: "Electricity",
    category: "electricity",
    tile: "col-span-2",
    author: "Olga Ernst",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Khayelitsha_at_N2_road,_Cape_Town_(2015).jpg",
  },
  {
    src: "/images/home/street-lamps.jpg",
    alt: "People walking along a road lined with street lamps",
    label: "Streetlights",
    category: "streetlights",
    tile: "col-span-3",
    author: "Chell Hill",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:2008-02-12_Township_street.jpg",
  },
  {
    src: "/images/home/street.jpg",
    alt: "A steep street of brightly painted houses with parked cars",
    label: "Public spaces",
    category: "public-infrastructure",
    tile: "col-span-3",
    author: "Moheen Reeyad",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Chiappini_Street,_Bo-Kaap_(01).jpg",
  },
];
