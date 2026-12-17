import { addDays, mkId, mockHash, todayEat } from './helpers';
import type {
  AuditLogRow,
  BookingRow,
  CategoryRow,
  DestinationRow,
  NotificationRow,
  ProviderRow,
  ReviewReportRow,
  ReviewRow,
  ServiceRow,
  SharedDb,
  TripItemRow,
  TripRow,
  UserRow,
} from './types';

export const DEMO_ACCOUNTS = {
  verified: { email: 'demo@nuengobgn.test', password: 'Password123!' },
  unverified: { email: 'new@nuengobgn.test', password: 'Password123!' },
  admin: { email: 'meron@nuengobgn.et', password: 'Password123!' },
};

const categories: CategoryRow[] = [
  { id: mkId('c1', 1), name: 'Historical', slug: 'historical' },
  { id: mkId('c1', 2), name: 'Nature', slug: 'nature' },
  { id: mkId('c1', 3), name: 'Religious', slug: 'religious' },
  { id: mkId('c1', 4), name: 'Cultural', slug: 'cultural' },
  { id: mkId('c1', 5), name: 'Lakes', slug: 'lakes' },
  { id: mkId('c1', 6), name: 'National parks', slug: 'national-parks' },
  { id: mkId('c1', 7), name: 'Adventure', slug: 'adventure' },
];

const CAT = {
  historical: mkId('c1', 1),
  nature: mkId('c1', 2),
  religious: mkId('c1', 3),
  cultural: mkId('c1', 4),
  lakes: mkId('c1', 5),
  parks: mkId('c1', 6),
  adventure: mkId('c1', 7),
};

const img = (slug: string, n: number, caption: string, isCover = false) => ({
  id: `img-${slug}-${n}`,
  url: `https://picsum.photos/seed/${slug}-${n}/1200/800`,
  caption,
  alt: caption,
  isCover,
});

function buildDestinations(now: Date): DestinationRow[] {
  const iso = (minusDays: number) => new Date(now.getTime() - minusDays * 86_400_000).toISOString();
  const verifiedDate = addDays(todayEat(now), -12);
  let attrSeq = 0;
  const attr = (name: string, description: string, latitude: number, longitude: number) => ({
    id: mkId('d1', 900 + ++attrSeq),
    name,
    description,
    latitude,
    longitude,
  });

  const dest = (
    n: number,
    d: Omit<
      DestinationRow,
      'id' | 'status' | 'lastVerifiedAt' | 'publishedAt' | 'updatedAt' | 'images'
    > & {
      gallery: string[];
      status?: DestinationRow['status'];
      lastVerifiedAt?: string | null;
    },
  ): DestinationRow => {
    const {
      gallery,
      status = 'PUBLISHED',
      lastVerifiedAt = status === 'PUBLISHED' ? verifiedDate : null,
      ...rest
    } = d;
    return {
      id: mkId('d1', n),
      status,
      lastVerifiedAt,
      publishedAt: status === 'PUBLISHED' ? iso(60 - n * 3) : null,
      updatedAt: iso(15 - Math.min(n, 10)),
      images: gallery.map((c, i) => img(rest.slug, i + 1, c, i === 0)),
      ...rest,
    };
  };

  return [
    dest(1, {
      slug: 'lalibela-rock-hewn-churches',
      name: 'Rock-Hewn Churches of Lalibela',
      summary:
        'Medieval monolithic churches carved down into volcanic rock, still used for worship.',
      description:
        'Lalibela is known for its group of eleven churches carved from solid rock, connected by trenches and tunnels. Pilgrims arrive throughout the year, with the busiest celebrations around Ethiopian Christmas (Genna) and Timkat. Plan for uneven steps and shoe removal inside the churches. Hiring a local guide helps with history and etiquette.',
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
        attr(
          "Fasilides' Castle",
          'The oldest and largest castle in the compound.',
          12.6078,
          37.4688,
        ),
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
      summary: 'Ethiopia’s largest lake with island monasteries, and the nearby Blue Nile Falls.',
      description:
        'Bahir Dar sits on the shore of Lake Tana. Boat trips visit monasteries on the lake’s islands and peninsulas. A day trip leads to the Blue Nile Falls, where water levels depend strongly on the season and on upstream water use.',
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
        attr(
          'Blue Nile Falls (Tis Abay)',
          'Waterfall about 30 km from Bahir Dar.',
          11.4896,
          37.5871,
        ),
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
          'Queen of Sheba’s Bath (Mai Shum)',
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
        attr('Harar Gate (Duke’s Gate)', 'One of five historic gates.', 9.3139, 42.1195),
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
        'The National Museum in Addis Ababa presents Ethiopia’s long human history, including hominid fossils, ancient artefacts, art and royal objects. It is an easy introduction to the country before heading to other regions.',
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
        attr(
          'Abijatta-Shalla Lakes National Park',
          'Nearby park known for birdlife.',
          7.5833,
          38.6,
        ),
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
    // Draft with incomplete Publish Checklist so admin can complete and publish it live to Mobile!
    dest(11, {
      slug: 'sof-omar-caves',
      name: 'Sof Omar Caves',
      summary: 'A dramatic limestone cave network carved by the Weyib River in Bale.',
      description:
        'Draft content awaiting images, fee note, opening hours, and travel advisory before publishing.',
      region: 'Oromia',
      city: 'Goba',
      latitude: 6.9,
      longitude: 40.8,
      categoryIds: [CAT.nature],
      gallery: ['Cave entrance'],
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
      lastVerifiedAt: null,
    }),
  ];
}

function buildProviders(now: Date): { providers: ProviderRow[]; services: ServiceRow[] } {
  const verifiedIso = new Date(now.getTime() - 40 * 86_400_000).toISOString();
  const CANCEL = 'Cancellation terms are agreed with the provider once your request is confirmed.';

  const providers: ProviderRow[] = [
    {
      id: mkId('b1', 1),
      name: 'Rock Church Lodge',
      description: 'Family-run highland lodge overlooking the Lalibela valley.',
      region: 'Amhara',
      isVerified: true,
      verifiedAt: verifiedIso,
      phone: '+251911000001',
      email: 'booking@rockchurchlodge.example',
      website: 'https://rockchurchlodge.example',
      address: 'Lalibela town',
      latitude: 12.0321,
      longitude: 39.0466,
      status: 'PUBLISHED',
      primaryType: 'HOTEL',
    },
    {
      id: mkId('b1', 2),
      name: 'Tana Shore Hotel',
      description: 'Lakeside hotel with garden rooms and Lake Tana boat excursions.',
      region: 'Amhara',
      isVerified: true,
      verifiedAt: verifiedIso,
      phone: '+251911000002',
      email: 'reservations@tanashore.example',
      website: null,
      address: 'Bahir Dar lakeside',
      latitude: 11.5952,
      longitude: 37.3912,
      status: 'PUBLISHED',
      primaryType: 'HOTEL',
    },
    {
      id: mkId('b1', 3),
      name: 'Meskel Square Suites',
      description: 'Central serviced rooms for stopovers in Addis Ababa.',
      region: 'Addis Ababa',
      isVerified: false,
      verifiedAt: null,
      phone: '+251911000003',
      email: 'stay@meskelsuites.example',
      website: null,
      address: 'Addis Ababa',
      latitude: 9.0107,
      longitude: 38.7612,
      status: 'PUBLISHED',
      primaryType: 'HOTEL',
    },
    {
      id: mkId('b1', 4),
      name: 'Selam Highland Guides',
      description: 'Licensed trekking guides and scouts operating out of Debark.',
      region: 'Amhara',
      isVerified: true,
      verifiedAt: verifiedIso,
      phone: '+251911000004',
      email: 'guides@selamhighland.example',
      website: null,
      address: 'Debark',
      latitude: 13.15,
      longitude: 37.9,
      status: 'PUBLISHED',
      primaryType: 'TOUR_GUIDE',
    },
    {
      id: mkId('b1', 5),
      name: 'Abay Heritage Tours',
      description: 'Cultural guides and multi-day northern historic route operator.',
      region: 'Amhara',
      isVerified: true,
      verifiedAt: verifiedIso,
      phone: '+251911000005',
      email: 'info@abayheritage.example',
      website: 'https://abayheritage.example',
      address: 'Gondar',
      latitude: 12.6,
      longitude: 37.47,
      status: 'PUBLISHED',
      primaryType: 'TOUR_PACKAGE',
    },
    {
      id: mkId('b1', 6),
      name: 'Afar Horizons Expeditions',
      description: 'Specialist Afar & Danakil Depression expedition operator.',
      region: 'Afar',
      isVerified: false,
      verifiedAt: null,
      phone: '+251911000006',
      email: 'trips@afarhorizons.example',
      website: null,
      address: 'Mekelle',
      latitude: 13.4967,
      longitude: 39.4753,
      status: 'PUBLISHED',
      primaryType: 'TOUR_PACKAGE',
    },
    {
      id: mkId('b1', 7),
      name: 'Unreviewed Provider (draft)',
      description: 'Pending onboarding review.',
      region: 'Oromia',
      isVerified: false,
      verifiedAt: null,
      phone: null,
      email: null,
      website: null,
      address: null,
      latitude: null,
      longitude: null,
      status: 'DRAFT',
      primaryType: 'TOUR_GUIDE',
    },
  ];

  const services: ServiceRow[] = [
    {
      id: mkId('e1', 1),
      providerId: mkId('b1', 1),
      type: 'HOTEL',
      name: 'Rock Church Lodge, Lalibela',
      summary: 'Small lodge a short walk from the rock-hewn churches.',
      description:
        'A family-run lodge with terraces overlooking the valley. Rooms are simple and clean; breakfast is included. Guides can be arranged at reception.',
      priceFromEtb: 3200,
      priceToEtb: 5200,
      maxGuests: 4,
      status: 'PUBLISHED',
      images: [
        img('lodge-lalibela', 1, 'Terrace view', true),
        img('lodge-lalibela', 2, 'Standard room'),
      ],
      details: {
        kind: 'HOTEL',
        starRating: 3,
        amenities: [
          'Breakfast included',
          'Wi-Fi in lobby',
          'Hot water',
          'Airport transfer on request',
        ],
        checkInTime: '13:00',
        checkOutTime: '11:00',
      },
      cancellationNote: CANCEL,
    },
    {
      id: mkId('e1', 2),
      providerId: mkId('b1', 2),
      type: 'HOTEL',
      name: 'Tana Shore Hotel, Bahir Dar',
      summary: 'Lakeside hotel with garden rooms and boat-trip bookings.',
      description:
        'Located on the shore of Lake Tana with a garden, restaurant and tour desk. Suitable for travellers visiting the island monasteries and Blue Nile Falls.',
      priceFromEtb: 4500,
      priceToEtb: 8500,
      maxGuests: 3,
      status: 'PUBLISHED',
      images: [
        img('hotel-tana', 1, 'Lakeside garden', true),
        img('hotel-tana', 2, 'Room with lake view'),
      ],
      details: {
        kind: 'HOTEL',
        starRating: 4,
        amenities: ['Restaurant', 'Wi-Fi', 'Garden', 'Tour desk'],
        checkInTime: '14:00',
        checkOutTime: '12:00',
      },
      cancellationNote: CANCEL,
    },
    {
      id: mkId('e1', 3),
      providerId: mkId('b1', 3),
      type: 'HOTEL',
      name: 'Meskel Square Suites, Addis Ababa',
      summary: 'Central serviced rooms for stopovers in the capital.',
      description:
        'Modern serviced rooms close to the city centre, with kitchenette and 24-hour reception.',
      priceFromEtb: 6000,
      priceToEtb: 12000,
      maxGuests: 4,
      status: 'PUBLISHED',
      images: [img('suites-addis', 1, 'Living area', true), img('suites-addis', 2, 'Bedroom')],
      details: {
        kind: 'HOTEL',
        starRating: 4,
        amenities: ['Kitchenette', '24-hour reception', 'Wi-Fi', 'Laundry'],
        checkInTime: '14:00',
        checkOutTime: '11:00',
      },
      cancellationNote: CANCEL,
    },
    {
      id: mkId('e1', 4),
      providerId: mkId('b1', 4),
      type: 'TOUR_GUIDE',
      name: 'Simien trekking guide and scout',
      summary: 'Licensed highland guide for multi-day Simien treks.',
      description:
        'Experienced licensed guide for Simien Mountains treks, including route planning, wildlife spotting and coordination of park scouts. Equipment hire can be discussed.',
      priceFromEtb: 2500,
      priceToEtb: 3500,
      maxGuests: 8,
      status: 'PUBLISHED',
      images: [
        img('guide-simien', 1, 'Trek leader', true),
        img('guide-simien', 2, 'Group on the escarpment'),
      ],
      details: {
        kind: 'TOUR_GUIDE',
        languages: ['English', 'Amharic'],
        licenseNo: 'SAMPLE-0001',
        specialties: ['Trekking', 'Wildlife', 'Photography'],
      },
      cancellationNote: CANCEL,
    },
    {
      id: mkId('e1', 5),
      providerId: mkId('b1', 5),
      type: 'TOUR_GUIDE',
      name: 'Gondar and Lalibela cultural guide',
      summary: 'History-focused guide for castles, churches and local customs.',
      description:
        'A local guide for the Gondar castles and the Lalibela churches who explains history and church etiquette. Day rates; transport not included.',
      priceFromEtb: 1800,
      priceToEtb: 2400,
      maxGuests: 10,
      status: 'PUBLISHED',
      images: [img('guide-culture', 1, 'Guide at the castle', true)],
      details: {
        kind: 'TOUR_GUIDE',
        languages: ['English', 'Amharic', 'French'],
        licenseNo: 'SAMPLE-0002',
        specialties: ['History', 'Religion', 'Culture'],
      },
      cancellationNote: CANCEL,
    },
    {
      id: mkId('e1', 6),
      providerId: mkId('b1', 5),
      type: 'TOUR_PACKAGE',
      name: 'Northern Historic Route, 8 days',
      summary: 'Bahir Dar, Gondar, Simien Mountains and Lalibela with guide and transport.',
      description:
        'An eight-day overland and flight itinerary through the historic north, with guide, ground transport and entrance fees listed in the inclusions. Accommodation is mid-range.',
      priceFromEtb: 62000,
      priceToEtb: 78000,
      maxGuests: 8,
      status: 'PUBLISHED',
      images: [img('pkg-north', 1, 'Lalibela at dawn', true), img('pkg-north', 2, 'Simien view')],
      details: {
        kind: 'TOUR_PACKAGE',
        durationDays: 8,
        inclusions: ['Guide', 'Ground transport', 'Accommodation (twin share)', 'Entrance fees'],
        exclusions: ['International flights', 'Visa', 'Tips', 'Personal expenses'],
        itinerary: [
          { day: 1, title: 'Arrive in Bahir Dar' },
          { day: 2, title: 'Lake Tana monasteries and Blue Nile Falls' },
          { day: 3, title: 'Drive to Gondar' },
          { day: 4, title: 'Gondar castles' },
          { day: 5, title: 'Simien Mountains day trek' },
          { day: 6, title: 'Travel to Lalibela' },
          { day: 7, title: 'Rock-hewn churches' },
          { day: 8, title: 'Departure' },
        ],
      },
      cancellationNote: CANCEL,
    },
    {
      id: mkId('e1', 7),
      providerId: mkId('b1', 6),
      type: 'TOUR_PACKAGE',
      name: 'Danakil Depression expedition, 4 days',
      summary: 'Guided Afar expedition with security escort and camping.',
      description:
        'A short expedition to the salt flats, Dallol and Erta Ale with security escort, camping equipment and meals. Physically demanding and very hot.',
      priceFromEtb: 38000,
      priceToEtb: 46000,
      maxGuests: 6,
      status: 'PUBLISHED',
      images: [
        img('pkg-danakil', 1, 'Salt flats', true),
        img('pkg-danakil', 2, 'Camp under the stars'),
      ],
      details: {
        kind: 'TOUR_PACKAGE',
        durationDays: 4,
        inclusions: ['Guide and escort', 'Camping gear', 'Meals', 'Transport from Mekelle'],
        exclusions: ['Flights to Mekelle', 'Alcohol', 'Tips'],
        itinerary: [
          { day: 1, title: 'Mekelle to the Danakil lowlands' },
          { day: 2, title: 'Dallol and the salt flats' },
          { day: 3, title: 'Erta Ale overnight' },
          { day: 4, title: 'Return to Mekelle' },
        ],
      },
      cancellationNote: CANCEL,
    },
    {
      id: mkId('e1', 8),
      providerId: mkId('b1', 7),
      type: 'TOUR_GUIDE',
      name: 'Draft guide listing',
      summary: 'DRAFT service that must not be visible to ordinary users.',
      description: 'Draft.',
      priceFromEtb: null,
      priceToEtb: null,
      maxGuests: 2,
      status: 'DRAFT',
      images: [],
      details: { kind: 'TOUR_GUIDE', languages: [], licenseNo: null, specialties: [] },
      cancellationNote: CANCEL,
    },
  ];

  return { providers, services };
}

export function buildUnifiedSeed(now: Date = new Date()): SharedDb {
  const today = todayEat(now);
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString();

  const makeUser = (
    n: number,
    name: string,
    email: string,
    verified: boolean,
    extra: Partial<UserRow> = {},
  ): UserRow => ({
    id: mkId('a1', n),
    email,
    passwordHash: mockHash('Password123!'),
    role: 'TOURIST',
    status: verified ? 'ACTIVE' : 'UNVERIFIED',
    name,
    phone: null,
    imageUrl: null,
    emailVerifiedAt: verified ? hoursAgo(24 * 30) : null,
    pendingEmail: null,
    verifyCode: verified ? null : '123456',
    resetCode: null,
    failedLogins: 0,
    lockedUntil: null,
    promotions: false,
    mfaEnabled: false,
    lastLoginAt: verified ? hoursAgo(12) : null,
    createdAt: hoursAgo(24 * 40),
    ...extra,
  });

  const demoId = mkId('a1', 1);
  const superAdminId = mkId('a1', 6);
  const users: UserRow[] = [
    makeUser(1, 'Demo Traveler', DEMO_ACCOUNTS.verified.email, true, { phone: '+251911234567' }),
    makeUser(2, 'New Traveler', DEMO_ACCOUNTS.unverified.email, false),
    makeUser(3, 'Hanna Tesfaye', 'hanna@example.test', true, { phone: '+251911445566' }),
    makeUser(4, 'Daniel Mekonnen', 'daniel@example.test', true, { phone: '+251912556677' }),
    makeUser(5, 'Sara Kebede', 'sara@example.test', true, { phone: '+251913667788' }),
    makeUser(6, 'Meron Girma', 'meron@nuengobgn.et', true, {
      role: 'SUPER_ADMIN',
      mfaEnabled: true,
      phone: '+251911000100',
    }),
    makeUser(7, 'Abebe Tadesse', 'abebe@nuengobgn.et', true, {
      role: 'ADMIN',
      mfaEnabled: true,
      phone: '+251911000101',
    }),
    makeUser(8, 'Rahel Desta', 'rahel@nuengobgn.et', true, {
      role: 'CONTENT_EDITOR',
      mfaEnabled: true,
      phone: '+251911000102',
    }),
  ];

  const destinations = buildDestinations(now);
  const { providers, services } = buildProviders(now);

  const rev = (
    n: number,
    userN: number,
    destN: number,
    rating: number,
    comment: string,
    status: ReviewRow['status'] = 'PUBLISHED',
    moderationReason: string | null = null,
    extra: Partial<Pick<ReviewRow, 'photos' | 'helpfulUserIds'>> = {},
  ): ReviewRow => ({
    id: mkId('a3', n),
    userId: mkId('a1', userN),
    destinationId: mkId('d1', destN),
    rating,
    comment,
    status,
    moderationReason,
    photos: [],
    helpfulUserIds: [],
    createdAt: hoursAgo(24 * Math.max(1, 20 - n)),
    updatedAt: hoursAgo(24 * Math.max(1, 20 - n)),
    ...extra,
  });

  const reviews: ReviewRow[] = [
    rev(1, 3, 1, 5, 'Unforgettable. Go early in the morning and take a guide.', 'PUBLISHED', null, {
      photos: [
        'https://picsum.photos/seed/rev-lalibela-1/800/600',
        'https://picsum.photos/seed/rev-lalibela-2/800/600',
      ],
      helpfulUserIds: [mkId('a1', 4), mkId('a1', 5)],
    }),
    rev(2, 4, 1, 5, 'The most impressive place I have visited in Ethiopia.', 'PUBLISHED', null, {
      photos: ['https://picsum.photos/seed/rev-lalibela-3/800/600'],
      helpfulUserIds: [mkId('a1', 3)],
    }),
    rev(3, 5, 1, 4, 'Amazing but crowded around holidays. Wear shoes that are easy to remove.'),
    rev(4, 3, 2, 4, 'Interesting castles and good value. Combine with the church nearby.'),
    rev(
      5,
      4,
      3,
      5,
      'Hard trekking but the views and gelada monkeys are worth it.',
      'PUBLISHED',
      null,
      {
        photos: [
          'https://picsum.photos/seed/rev-simien-1/800/600',
          'https://picsum.photos/seed/rev-simien-2/800/600',
        ],
        helpfulUserIds: [mkId('a1', 3), mkId('a1', 5)],
      },
    ),
    rev(6, 5, 3, 5, 'Great with a good guide. Bring warm clothes.'),
    rev(7, 3, 4, 4, 'Peaceful boat trip. The falls depend a lot on the season.'),
    rev(8, 4, 5, 4, 'Great history. Plan a full day.'),
    rev(9, 5, 7, 5, 'A maze of lanes and friendly people.'),
    rev(10, 3, 8, 4, 'Wild landscape and great birdlife.'),
    rev(11, 4, 9, 3, 'Worth a short visit, some signs could be clearer.'),
    // Pending reviews awaiting moderation in Admin
    rev(
      12,
      5,
      6,
      5,
      'Surreal sulphur springs at Dallol—bring plenty of water and sun protection.',
      'PENDING',
    ),
    rev(
      13,
      3,
      10,
      4,
      'Relaxing weekend escape from Addis with friendly lakeside lodges.',
      'PENDING',
    ),
  ];

  const reviewReports: ReviewReportRow[] = [
    {
      id: 'rep-1',
      reviewId: mkId('a3', 11),
      reporterId: mkId('a1', 5),
      reason: 'Signage was recently renovated; review may be outdated.',
      status: 'OPEN',
      createdAt: hoursAgo(14),
    },
  ];

  const tripId = mkId('f1', 1);
  const trips: TripRow[] = [
    {
      id: tripId,
      userId: demoId,
      title: 'Northern Ethiopia Journey',
      description: 'Lakes, castles, mountains and rock churches.',
      startDate: addDays(today, 30),
      endDate: addDays(today, 36),
      status: 'PLANNED',
      createdAt: hoursAgo(72),
      updatedAt: hoursAgo(72),
    },
  ];
  const item = (
    n: number,
    destN: number,
    dayOffset: number,
    order: number,
    notes: string | null,
  ): TripItemRow => ({
    id: mkId('f1', 100 + n),
    tripId,
    destinationId: mkId('d1', destN),
    visitDate: addDays(today, dayOffset),
    startTime: null,
    endTime: null,
    notes,
    displayOrder: order,
  });
  const tripItems: TripItemRow[] = [
    item(1, 4, 31, 1, 'Boat trip to the island monasteries'),
    item(2, 2, 33, 2, null),
    item(3, 3, 34, 3, 'Two-day trek, pack warm clothes'),
    item(4, 1, 36, 4, 'Arrive the evening before'),
  ];

  const svcSnap = (sn: number) => {
    const s = services.find((x) => x.id === mkId('e1', sn))!;
    const p = providers.find((x) => x.id === s.providerId)!;
    return {
      id: s.id,
      name: s.name,
      type: s.type,
      providerName: p.name,
      priceFromEtb: s.priceFromEtb,
      priceToEtb: s.priceToEtb,
    };
  };

  const mkBooking = (
    n: number,
    code: string,
    userId: string,
    userName: string,
    phone: string,
    sn: number,
    status: BookingRow['status'],
    startOffset: number,
    endOffset: number | null,
    guests: number,
    createdHoursAgo: number,
    history: BookingRow['history'],
    extra: Partial<BookingRow> = {},
  ): BookingRow => ({
    id: mkId('a2', n),
    code,
    userId,
    serviceId: mkId('e1', sn),
    tripId: null,
    serviceSnapshot: svcSnap(sn),
    startDate: addDays(today, startOffset),
    endDate: endOffset == null ? null : addDays(today, endOffset),
    guestCount: guests,
    contactName: userName,
    contactPhone: phone,
    userNote: null,
    adminNote: null,
    adminNoteVisibleToUser: false,
    status,
    idempotencyKey: `seed-${n}`,
    version: history.length,
    expiresAt: hoursAgo(-24 * 7 + createdHoursAgo),
    createdAt: hoursAgo(createdHoursAgo),
    decidedAt: status === 'PENDING' ? null : hoursAgo(Math.max(1, createdHoursAgo - 16)),
    history,
    ...extra,
  });

  const bookings: BookingRow[] = [
    // Fresh pending request (<24h) for Demo Traveler
    mkBooking(
      1,
      'BK-2049',
      demoId,
      'Demo Traveler',
      '+251911234567',
      1,
      'PENDING',
      35,
      37,
      2,
      8,
      [
        {
          id: 'hist-seed-1',
          fromStatus: null,
          toStatus: 'PENDING',
          actor: 'USER',
          actorName: 'Demo Traveler',
          reason: null,
          createdAt: hoursAgo(8),
        },
      ],
      { userNote: 'Prefer a quiet room facing the valley.' },
    ),
    // Overdue pending request (>24h SLA breach) for Hanna Tesfaye
    mkBooking(
      4,
      'BK-2041',
      mkId('a1', 3),
      'Hanna Tesfaye',
      '+251911445566',
      6,
      'PENDING',
      45,
      53,
      3,
      34,
      [
        {
          id: 'hist-seed-4',
          fromStatus: null,
          toStatus: 'PENDING',
          actor: 'USER',
          actorName: 'Hanna Tesfaye',
          reason: null,
          createdAt: hoursAgo(34),
        },
      ],
      { userNote: 'Vegetarian meal options if available.' },
    ),
    // Confirmed booking for Demo Traveler
    mkBooking(
      2,
      'BK-2038',
      demoId,
      'Demo Traveler',
      '+251911234567',
      4,
      'CONFIRMED',
      34,
      36,
      2,
      60,
      [
        {
          id: 'hist-seed-2a',
          fromStatus: null,
          toStatus: 'PENDING',
          actor: 'USER',
          actorName: 'Demo Traveler',
          reason: null,
          createdAt: hoursAgo(60),
        },
        {
          id: 'hist-seed-2b',
          fromStatus: 'PENDING',
          toStatus: 'CONFIRMED',
          actor: 'ADMIN',
          actorName: 'Meron Girma',
          reason: 'Guide confirmed with Debark office.',
          createdAt: hoursAgo(44),
        },
      ],
      {
        adminNote:
          'Guide confirmed. Meet at Debark at 8:00. Payment is arranged directly with the guide.',
        adminNoteVisibleToUser: true,
      },
    ),
    // Rejected booking for Demo Traveler
    mkBooking(
      3,
      'BK-2035',
      demoId,
      'Demo Traveler',
      '+251911234567',
      3,
      'REJECTED',
      10,
      12,
      4,
      120,
      [
        {
          id: 'hist-seed-3a',
          fromStatus: null,
          toStatus: 'PENDING',
          actor: 'USER',
          actorName: 'Demo Traveler',
          reason: null,
          createdAt: hoursAgo(120),
        },
        {
          id: 'hist-seed-3b',
          fromStatus: 'PENDING',
          toStatus: 'REJECTED',
          actor: 'ADMIN',
          actorName: 'Abebe Tadesse',
          reason: 'No rooms available for 4 guests on those dates.',
          createdAt: hoursAgo(100),
        },
      ],
      {
        adminNote: 'No rooms available for 4 guests on those dates.',
        adminNoteVisibleToUser: true,
      },
    ),
  ];

  const notif = (
    n: number,
    title: string,
    body: string,
    bookingId: string,
    hAgo: number,
    read: boolean,
  ): NotificationRow => ({
    id: mkId('a3', 100 + n),
    userId: demoId,
    type: 'BOOKING_STATUS',
    title,
    body,
    data: { bookingId },
    readAt: read ? hoursAgo(hAgo - 1) : null,
    createdAt: hoursAgo(hAgo),
  });

  const notifications: NotificationRow[] = [
    notif(
      1,
      'Request received',
      'Your request for Rock Church Lodge, Lalibela is pending review. Nothing is reserved yet.',
      mkId('a2', 1),
      8,
      false,
    ),
    notif(
      2,
      'Booking confirmed',
      'Your request for Simien trekking guide and scout was confirmed.',
      mkId('a2', 2),
      44,
      false,
    ),
    notif(
      3,
      'Request declined',
      'Your request for Meskel Square Suites, Addis Ababa was declined.',
      mkId('a2', 3),
      100,
      true,
    ),
  ];

  const auditLogs: AuditLogRow[] = [
    {
      id: 'aud-seed-1',
      actorId: superAdminId,
      actorName: 'Meron Girma',
      actorEmail: 'meron@nuengobgn.et',
      action: 'BOOKING_CONFIRMED',
      entityType: 'Booking',
      entityId: 'BK-2038',
      summary: { from: 'PENDING', to: 'CONFIRMED', service: 'Simien trekking guide and scout' },
      ip: '196.188.45.12',
      createdAt: hoursAgo(44),
    },
    {
      id: 'aud-seed-2',
      actorId: mkId('a1', 7),
      actorName: 'Abebe Tadesse',
      actorEmail: 'abebe@nuengobgn.et',
      action: 'BOOKING_REJECTED',
      entityType: 'Booking',
      entityId: 'BK-2035',
      summary: {
        from: 'PENDING',
        to: 'REJECTED',
        service: 'Meskel Square Suites, Addis Ababa',
        reason: 'No rooms available for 4 guests on those dates.',
      },
      ip: '196.188.45.12',
      createdAt: hoursAgo(100),
    },
  ];

  return {
    currentAdminId: superAdminId,
    mfaVerified: true,
    bookingSeq: 2050,
    users,
    sessions: [],
    categories: JSON.parse(JSON.stringify(categories)) as CategoryRow[],
    destinations,
    reviews,
    reviewReports,
    favorites: [
      { userId: demoId, destinationId: mkId('d1', 1), createdAt: hoursAgo(48) },
      { userId: demoId, destinationId: mkId('d1', 3), createdAt: hoursAgo(47) },
    ],
    trips,
    tripItems,
    providers,
    services,
    bookings,
    notifications,
    deviceTokens: [],
    auditLogs,
    rateHits: {},
  };
}
