/**
 * SAMPLE CONTENT for development. Facts, fees, hours and coordinates are approximate placeholders and
 * must be replaced with verified content before launch (SRS content gate, section 14.2).
 * Images use picsum.photos placeholders; swap for real photos uploaded through the admin dashboard.
 */
import type { DestinationRow } from '../mockServer/db';
import { CAT } from './categories';
import { mkId } from './ids';

const img = (slug: string, n: number, caption: string) => ({
  url: `https://picsum.photos/seed/${slug}-${n}/1200/800`,
  caption,
  alt: caption,
});
const VERIFIED = '2026-10-01';
const PUBLISHED = '2026-09-15T08:00:00.000Z';

function dest(
  n: number,
  d: Omit<DestinationRow, 'id' | 'status' | 'lastVerifiedAt' | 'publishedAt' | 'images'> & {
    gallery: [string, string, string];
    status?: DestinationRow['status'];
  },
): DestinationRow {
  const { gallery, status, ...rest } = d;
  return {
    id: mkId('d1', n),
    status: status ?? 'PUBLISHED',
    lastVerifiedAt: VERIFIED,
    publishedAt: (status ?? 'PUBLISHED') === 'PUBLISHED' ? PUBLISHED : null,
    images: gallery.map((c, i) => img(rest.slug, i + 1, c)),
    ...rest,
  };
}
let a = 0;
const attr = (name: string, description: string, latitude: number, longitude: number) => ({
  id: mkId('d1', 900 + ++a),
  name,
  description,
  latitude,
  longitude,
});

export const destinations: DestinationRow[] = [
  dest(1, {
    slug: 'lalibela-rock-hewn-churches',
    name: 'Rock-Hewn Churches of Lalibela',
    summary: 'Medieval monolithic churches carved down into volcanic rock, still used for worship.',
    description:
      'Lalibela is known for its group of churches carved from solid rock, connected by trenches and tunnels. Pilgrims arrive throughout the year, with the busiest celebrations around Ethiopian Christmas (Genna) and Timkat. Plan for uneven steps and shoe removal inside the churches. Hiring a local guide helps with history and etiquette.',
    region: 'Amhara',
    city: 'Lalibela',
    latitude: 12.0317,
    longitude: 39.0473,
    categoryIds: [CAT.historical, CAT.religious, CAT.cultural],
    gallery: [
      'Church of Saint George from above',
      'Northern group of churches',
      'Pilgrims at dawn',
    ],
    attractions: [
      attr(
        'Church of Saint George (Bete Giyorgis)',
        'Cross-shaped church carved into a pit.',
        12.0306,
        39.0474,
      ),
      attr('Bete Medhane Alem', 'One of the largest monolithic churches.', 12.0319, 39.0463),
      attr('Bete Maryam', 'Known for its painted interior.', 12.0322, 39.0468),
    ],
    bestSeason: 'October to March (dry season)',
    entryFeeNote:
      'A combined ticket is usually required. Check the current price before travelling.',
    openingHoursNote:
      'Generally open daily from early morning to late afternoon; hours vary on holy days.',
    accessibilityNote: 'Steps, slopes and uneven stone paths. Limited step-free access.',
    advisoryNote:
      'Dress modestly and remove shoes inside the churches. Check regional travel conditions before you go.',
    elevationMeters: 2500,
    climateNote:
      'Warm sunny days (20–24°C); chilly evenings (8–12°C). Pack a light jacket and walking shoes.',
    etiquetteNote:
      'Cover shoulders and knees, remove shoes before entering churches, and ask before using flash.',
    recommendedDuration: '2–3 days',
  }),
  dest(2, {
    slug: 'fasil-ghebbi-gondar',
    name: 'Fasil Ghebbi, Gondar',
    summary:
      'A walled royal enclosure of castles from the 17th century, often called the Camelot of Africa.',
    description:
      'Fasil Ghebbi is the former residence of Ethiopian emperors in the city of Gondar. The compound contains several castles, a chancellery and stables. Combine it with Fasilides Bath and the Debre Berhan Selassie Church, which is known for its painted ceiling.',
    region: 'Amhara',
    city: 'Gondar',
    latitude: 12.6074,
    longitude: 37.4686,
    categoryIds: [CAT.historical, CAT.cultural],
    gallery: ['Main castle', 'Royal enclosure walls', 'Courtyard'],
    attractions: [
      attr("Fasilides' Castle", 'The oldest and largest castle in the compound.', 12.6078, 37.4688),
      attr("Fasilides' Bath", 'Ceremonial bathing pool, used during Timkat.', 12.6155, 37.4757),
      attr(
        'Debre Berhan Selassie Church',
        'Church known for its painted ceiling of angels.',
        12.6104,
        37.4558,
      ),
    ],
    bestSeason: 'October to April',
    entryFeeNote: 'Entrance fee applies; ticket covers the royal enclosure.',
    openingHoursNote: 'Usually daytime hours, daily.',
    accessibilityNote: 'Mostly level ground inside the compound; castle interiors have stairs.',
    advisoryNote: 'Check regional travel conditions before you go.',
    elevationMeters: 2133,
    climateNote:
      'Mild highland climate year-round (18–25°C); bring sun protection and rain gear in summer.',
    etiquetteNote:
      'Dress respectfully at Debre Berhan Selassie Church; photography inside may require permission.',
    recommendedDuration: '1–2 days',
  }),
  dest(3, {
    slug: 'simien-mountains-national-park',
    name: 'Simien Mountains National Park',
    summary: 'Dramatic escarpments and highland trekking with gelada monkeys and rare wildlife.',
    description:
      'The Simien Mountains offer multi-day trekking along high escarpments with wide views. Visitors commonly see gelada monkeys and, with luck, the Walia ibex. Treks are usually arranged with a licensed guide and a scout. The altitude is high, so allow time to acclimatise.',
    region: 'Amhara',
    city: 'Debark',
    latitude: 13.2,
    longitude: 38.0667,
    categoryIds: [CAT.nature, CAT.parks, CAT.adventure],
    gallery: ['Escarpment at sunrise', 'Gelada monkeys grazing', 'Trekking trail'],
    attractions: [
      attr('Sankaber Camp', 'Common first-night camp with escarpment views.', 13.2322, 38.0261),
      attr('Geech Camp', 'Popular camp for sunrise views.', 13.2425, 38.0833),
      attr('Imet Gogo Viewpoint', 'High viewpoint over the lowlands.', 13.2556, 38.1269),
    ],
    bestSeason: 'October to March for clear skies',
    entryFeeNote: 'Park fee plus scout and guide fees are charged per day.',
    openingHoursNote: 'Open year-round; weather can close high routes.',
    accessibilityNote: 'Demanding terrain and altitude. Not suitable for limited mobility.',
    advisoryNote: 'Bring warm layers; nights can be freezing. Book a licensed guide.',
    elevationMeters: 3260,
    climateNote:
      'Cool alpine days (10–18°C) and sub-zero nights at camps. Thermal layers and rainproof shells essential.',
    etiquetteNote:
      'Stay on marked trails, do not feed gelada monkeys, and ask local villagers before taking portraits.',
    recommendedDuration: '2–5 days',
  }),
  dest(4, {
    slug: 'lake-tana-and-blue-nile-falls',
    name: 'Lake Tana and Blue Nile Falls',
    summary:
      'Ethiopia\u2019s largest lake with island monasteries, and the nearby Blue Nile Falls.',
    description:
      'Bahir Dar sits on the shore of Lake Tana. Boat trips visit monasteries on the lake\u2019s islands and peninsulas. A day trip leads to the Blue Nile Falls, where water levels depend strongly on the season and on upstream water use.',
    region: 'Amhara',
    city: 'Bahir Dar',
    latitude: 11.5936,
    longitude: 37.3907,
    categoryIds: [CAT.lakes, CAT.nature, CAT.religious],
    gallery: ['Lake Tana at sunset', 'Island monastery', 'Blue Nile Falls'],
    attractions: [
      attr(
        'Ura Kidane Mehret Monastery',
        'Painted island monastery on the Zege peninsula.',
        11.7167,
        37.3333,
      ),
      attr('Blue Nile Falls (Tis Abay)', 'Waterfall about 30 km from Bahir Dar.', 11.4896, 37.5871),
      attr('Bahir Dar lakeside promenade', 'Palm-lined walk along the lake.', 11.6, 37.3885),
    ],
    bestSeason: 'September to November for the falls; dry season for boat trips',
    entryFeeNote: 'Boat rental and monastery entry fees are paid separately.',
    openingHoursNote: 'Monasteries open daytime; some restrict women or require modest dress.',
    accessibilityNote: 'Boat boarding and falls trail involve uneven surfaces.',
    advisoryNote: 'Agree boat prices before departure.',
    elevationMeters: 1800,
    climateNote:
      'Pleasant lakeshore warmth (22–27°C); misty mornings near the falls during wet season.',
    etiquetteNote:
      'Remove shoes at island monasteries; some monasteries have gender-specific access rules.',
    recommendedDuration: '1–2 days',
  }),
  dest(5, {
    slug: 'axum-obelisks',
    name: 'Axum Obelisks and Stelae Field',
    summary: 'Towering carved stone stelae from the ancient Kingdom of Aksum.',
    description:
      'Axum was the centre of the Aksumite Kingdom. The northern stelae field features monumental carved obelisks, and nearby sites include royal tombs and the Church of Our Lady Mary of Zion. Allow a full day.',
    region: 'Tigray',
    city: 'Axum',
    latitude: 14.1303,
    longitude: 38.7192,
    categoryIds: [CAT.historical, CAT.cultural, CAT.religious],
    gallery: ['Great Stele', 'Stelae field', 'Archaeological museum'],
    attractions: [
      attr('Northern Stelae Park', 'The main field of carved stelae.', 14.1313, 38.7195),
      attr(
        'Church of Our Lady Mary of Zion',
        'Important pilgrimage church complex.',
        14.1297,
        38.7181,
      ),
      attr(
        'Queen of Sheba\u2019s Bath (Mai Shum)',
        'Large reservoir on the edge of town.',
        14.1232,
        38.7203,
      ),
    ],
    bestSeason: 'October to March',
    entryFeeNote: 'A combined ticket covers several sites.',
    openingHoursNote: 'Daytime hours; museum may close for lunch.',
    accessibilityNote: 'Mostly level, with some uneven paths.',
    advisoryNote: 'Check regional travel conditions before you go.',
    elevationMeters: 2130,
    climateNote:
      'Dry and sunny daytime heat (22–28°C); wide-brim hat and water are recommended for the stelae fields.',
    etiquetteNote:
      'Dress modestly around St. Mary of Zion compound and respect active pilgrimage hours.',
    recommendedDuration: '1–2 days',
  }),
  dest(6, {
    slug: 'danakil-depression',
    name: 'Danakil Depression',
    summary:
      'One of the hottest places on Earth: salt flats, colourful sulphur springs and volcanoes.',
    description:
      'The Danakil Depression is a remote, extremely hot region with salt plains, acid pools at Dallol and the lava lake of Erta Ale. Trips are normally organised through a specialist operator with security arrangements, water and camping.',
    region: 'Afar',
    city: 'Dallol',
    latitude: 14.2417,
    longitude: 40.2992,
    categoryIds: [CAT.nature, CAT.adventure],
    gallery: ['Dallol sulphur formations', 'Salt flats', 'Camel caravan'],
    attractions: [
      attr('Dallol', 'Colourful hydrothermal field.', 14.2417, 40.2992),
      attr('Erta Ale', 'Volcano with a long-lived lava lake.', 13.6, 40.67),
      attr('Lake Afdera', 'Salt lake with warm water.', 13.2667, 40.8667),
    ],
    bestSeason: 'November to February (still very hot)',
    entryFeeNote: 'Permits and escorts are arranged by the tour operator.',
    openingHoursNote: 'Access depends on conditions and security; confirm before travel.',
    accessibilityNote: 'Extreme heat and rough terrain; not suitable for limited mobility.',
    advisoryNote:
      'Travel only with an experienced operator and check the latest security and health advice.',
    elevationMeters: -125,
    climateNote:
      'Extreme heat (35–48°C even in winter) and dry salt air. Carry electrolytes, sunglasses, and closed-toe shoes.',
    etiquetteNote:
      'Follow guide instructions strictly around sulfur springs and Afar salt-miner caravans.',
    recommendedDuration: '3–4 days',
  }),
  dest(7, {
    slug: 'harar-jugol',
    name: 'Harar Jugol',
    summary: 'A walled holy city with hundreds of alleys, mosques and a lively market tradition.',
    description:
      'Harar Jugol is the old walled city of Harar, known for its narrow lanes, many mosques and distinctive houses. In the evening, visitors can watch the hyena feeding tradition outside the walls. Allow time to wander and visit the markets.',
    region: 'Harari',
    city: 'Harar',
    latitude: 9.3126,
    longitude: 42.118,
    categoryIds: [CAT.cultural, CAT.historical, CAT.religious],
    gallery: ['Old city lanes', 'Market stalls', 'Jugol wall gate'],
    attractions: [
      attr('Harar Gate (Duke\u2019s Gate)', 'One of five historic gates.', 9.3139, 42.1195),
      attr('Feres Magala Market', 'Central market square.', 9.3126, 42.1181),
      attr('Hyena feeding site', 'Evening feeding performed by local men.', 9.3039, 42.1301),
    ],
    bestSeason: 'Year-round; cooler months are more comfortable',
    entryFeeNote: 'No general entry fee; some houses and museums charge.',
    openingHoursNote: 'Markets are busiest in the morning.',
    accessibilityNote: 'Cobbled, narrow lanes with steps.',
    advisoryNote: 'Ask before photographing people.',
    elevationMeters: 1856,
    climateNote:
      'Warm and dry most of the year (22–28°C) with breezy evenings along the old city walls.',
    etiquetteNote:
      'Dress conservatively near mosques and shrines; remove shoes when entering shrines.',
    recommendedDuration: '1–2 days',
  }),
  dest(8, {
    slug: 'bale-mountains-national-park',
    name: 'Bale Mountains National Park',
    summary:
      'High Afroalpine plateau, the Harenna forest and endemic wildlife such as the Ethiopian wolf.',
    description:
      'Bale Mountains National Park combines the high Sanetti Plateau with the Harenna Forest. It is a good place to look for the Ethiopian wolf and many endemic birds. Roads and trails are suited to day hikes, horse treks and longer expeditions.',
    region: 'Oromia',
    city: 'Dinsho',
    latitude: 7.0833,
    longitude: 39.7667,
    categoryIds: [CAT.nature, CAT.parks, CAT.adventure],
    gallery: ['Sanetti Plateau', 'Harenna Forest', 'Ethiopian wolf habitat'],
    attractions: [
      attr('Sanetti Plateau', 'High plateau with tarns and wildlife.', 6.8333, 39.8333),
      attr('Harenna Forest', 'Cloud forest on the southern slope.', 6.6833, 39.7),
      attr('Dinsho Park Headquarters', 'Visitor centre and wildlife viewing.', 7.1, 39.7667),
    ],
    bestSeason: 'November to February',
    entryFeeNote: 'Park fees apply; guide and scout fees for treks.',
    openingHoursNote: 'Open year-round, weather permitting.',
    accessibilityNote: 'Altitude and rough roads; limited facilities.',
    advisoryNote: 'Bring layers and rain protection. Altitude may affect some visitors.',
    elevationMeters: 4000,
    climateNote:
      'Cold afro-alpine plateau (5–15°C day, freezing nights) paired with humid cloud forest below.',
    etiquetteNote:
      'Keep quiet distance when spotting Ethiopian wolves and hire certified park guides.',
    recommendedDuration: '2–4 days',
  }),
  dest(9, {
    slug: 'national-museum-addis-ababa',
    name: 'National Museum of Ethiopia',
    summary:
      'Home of the Lucy fossil and collections spanning prehistory, art and imperial history.',
    description:
      'The National Museum in Addis Ababa presents Ethiopia\u2019s long human history, including hominid fossils, ancient artefacts, art and royal objects. It is an easy introduction to the country before heading to other regions.',
    region: 'Addis Ababa',
    city: 'Addis Ababa',
    latitude: 9.0306,
    longitude: 38.7618,
    categoryIds: [CAT.cultural, CAT.historical],
    gallery: ['Museum entrance', 'Archaeology gallery', 'Art gallery'],
    attractions: [
      attr('Paleontology hall', 'Fossils and early human history.', 9.0306, 38.7618),
      attr('Art gallery', 'Modern and traditional Ethiopian art.', 9.0306, 38.7618),
    ],
    bestSeason: 'Year-round',
    entryFeeNote: 'Entrance fee applies.',
    openingHoursNote: 'Usually open daytime, Monday to Sunday.',
    accessibilityNote: 'Mostly accessible; some stairs between floors.',
    advisoryNote: 'Check opening hours before visiting.',
    elevationMeters: 2355,
    climateNote:
      'Mild highland weather (16–23°C); afternoon showers are common from June to September.',
    etiquetteNote:
      'Flash photography is prohibited in fossil galleries; keep bags checked at the entrance.',
    recommendedDuration: '2–3 hours',
  }),
  dest(10, {
    slug: 'lake-langano',
    name: 'Lake Langano',
    summary: 'A popular Rift Valley lake for weekend trips, swimming and birdwatching.',
    description:
      'Lake Langano is a brownish Rift Valley lake that is often used for relaxing weekend trips from Addis Ababa. Lodges along the shore offer swimming, boating and birdwatching. It is close to Abijatta-Shalla Lakes National Park.',
    region: 'Oromia',
    city: 'Langano',
    latitude: 7.5667,
    longitude: 38.75,
    categoryIds: [CAT.lakes, CAT.nature],
    gallery: ['Lakeshore', 'Sunset over the water', 'Birdlife'],
    attractions: [
      attr('Abijatta-Shalla Lakes National Park', 'Nearby park known for birdlife.', 7.5833, 38.6),
    ],
    bestSeason: 'November to March',
    entryFeeNote: 'Lodge day-use fees vary; park fees apply separately.',
    openingHoursNote: 'Shoreline access depends on the lodge.',
    accessibilityNote: 'Varies by lodge.',
    advisoryNote: 'Ask locally about swimming conditions.',
    elevationMeters: 1585,
    climateNote: 'Warm Rift Valley sun (24–30°C) with cool evening breezes off the water.',
    etiquetteNote:
      'Respect local fishermen along the lakeshore and park conservation rules nearby.',
    recommendedDuration: '1–2 days',
  }),
  // Draft: must never appear to ordinary users (FR-DST-04 / acceptance scenario 8).
  dest(11, {
    slug: 'sof-omar-caves',
    name: 'Sof Omar Caves',
    summary: 'DRAFT: a large cave system along the Weyib River.',
    description: 'Draft content awaiting admin review.',
    region: 'Oromia',
    city: 'Goba',
    latitude: 6.9,
    longitude: 40.8,
    categoryIds: [CAT.nature],
    gallery: ['Cave entrance', 'River passage', 'Interior'],
    attractions: [],
    bestSeason: null,
    entryFeeNote: null,
    openingHoursNote: null,
    accessibilityNote: null,
    advisoryNote: null,
    elevationMeters: null,
    climateNote: null,
    etiquetteNote: null,
    recommendedDuration: null,
    status: 'DRAFT',
  }),
];
