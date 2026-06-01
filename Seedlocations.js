// seedLocations.js — run once with: node seedLocations.js
require('dotenv').config();
const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccount.json');

// Initialize the Firebase Admin SDK using your service account
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

const locations = [
  {
    name: 'Mt. Kanlaon',
    coordinates: new admin.firestore.GeoPoint(10.4119, 123.1325),
    Type: ['mountain'],
    locationLabel: 'La Castellana, Negros Occidental',
    difficulty: 'hard',
    elevation: '2,465 m',
    distance: '12 km',
    description: 'The highest peak in the Visayas and an active stratovolcano in Negros Island.',
    about: 'Mt. Kanlaon is a stratovolcano and the highest peak in the Visayas region. It is a protected area and one of the most challenging climbs in the Philippines, featuring dense forest, volcanic craters, and diverse wildlife.',
    highlights: [
      { icon: '🌋', label: 'Active Volcano' },
      { icon: '🦅', label: 'Endemic Wildlife' },
      { icon: '🌿', label: 'Protected Area' },
    ],
    requirements: [
      { icon: '🎫', text: 'DENR permit required before climb' },
      { icon: '🧭', text: 'Licensed local guide mandatory' },
      { icon: '💧', text: 'Minimum 3L water per person' },
      { icon: '🥾', text: 'Waterproof trekking boots required' },
      { icon: '⛺', text: 'Camping gear for multi-day trek' },
    ],
    tips: ['3L Water', 'Trekking Poles', 'Rain Gear', 'First Aid Kit', 'Headlamp', 'Extra Food'],
    seasons: [
      { label: 'Dec–Feb', emoji: '❄️', best: true },
      { label: 'Mar–May', emoji: '☀️', best: true },
      { label: 'Jun–Aug', emoji: '🌧', best: false },
      { label: 'Sep–Nov', emoji: '🌦', best: false },
    ],
    reviews: [],
    rating: 4.8,
  },
  {
    name: 'Mt. Talinis',
    coordinates: new admin.firestore.GeoPoint(9.2553, 123.1761),
    Type: ['mountain'],
    locationLabel: 'Valencia, Negros Oriental',
    difficulty: 'hard',
    elevation: '1,903 m',
    distance: '10 km',
    description: 'A stratovolcano in Negros Oriental, known for its challenging trails and rich biodiversity.',
    about: 'Mt. Talinis, also known as Cuernos de Negros, is a stratovolcano complex with twin peaks. The mountain is home to stunning crater lakes, hot springs, and diverse endemic flora and fauna.',
    highlights: [
      { icon: '🌊', label: 'Crater Lakes' },
      { icon: '♨️', label: 'Hot Springs' },
      { icon: '🦋', label: 'Biodiversity' },
    ],
    requirements: [
      { icon: '🎫', text: 'DENR permit + LGU registration' },
      { icon: '🧭', text: 'Local guide required' },
      { icon: '💧', text: 'Minimum 3L water' },
      { icon: '⛺', text: 'Camping gear for overnight' },
    ],
    tips: ['3L Water', 'Trekking Poles', 'Tent', 'Sleeping Bag', 'Rain Gear'],
    seasons: [
      { label: 'Dec–Feb', emoji: '❄️', best: true },
      { label: 'Mar–May', emoji: '☀️', best: true },
      { label: 'Jun–Aug', emoji: '🌧', best: false },
      { label: 'Sep–Nov', emoji: '🌦', best: false },
    ],
    reviews: [],
    rating: 4.6,
  },
  {
    name: 'Grassland Campsite',
    coordinates: new admin.firestore.GeoPoint(10.6789, 123.2456),
    Type: ['campsite'],
    locationLabel: 'Murcia, Negros Occidental',
    difficulty: 'easy',
    elevation: '450 m',
    distance: '3 km',
    description: 'An open grassland campsite with scenic views of the surrounding mountains.',
    about: 'A peaceful grassland campsite popular among beginner hikers and families. Offers panoramic views of Negros Occidental with wide open space ideal for stargazing.',
    highlights: [
      { icon: '⭐', label: 'Stargazing' },
      { icon: '🏕', label: 'Family Friendly' },
      { icon: '🌅', label: 'Sunset Views' },
    ],
    requirements: [
      { icon: '💧', text: 'Bring enough water — no source on site' },
      { icon: '🏕', text: 'Bring your own tent and sleeping gear' },
      { icon: '🌿', text: 'Practice Leave No Trace' },
    ],
    tips: ['2L Water', 'Tent', 'Sleeping Bag', 'Flashlight', 'Snacks'],
    seasons: [
      { label: 'Dec–Feb', emoji: '❄️', best: true },
      { label: 'Mar–May', emoji: '☀️', best: true },
      { label: 'Jun–Aug', emoji: '🌧', best: false },
      { label: 'Sep–Nov', emoji: '🌦', best: true },
    ],
    reviews: [],
    rating: 4.2,
  },
  {
    name: 'N&N Farm',
    coordinates: new admin.firestore.GeoPoint(10.6892, 123.2389),
    Type: ['farm'],
    locationLabel: 'Talisay City, Negros Occidental',
    difficulty: 'easy',
    elevation: '120 m',
    distance: '1.5 km',
    description: 'A farm destination offering agri-tourism experiences.',
    about: 'N&N Farm is a working farm that offers agri-tourism activities including farm tours, fresh produce picking, and nature walks. Great for families and groups.',
    highlights: [
      { icon: '🌾', label: 'Agri-Tourism' },
      { icon: '👨‍👩‍👧', label: 'Family Friendly' },
      { icon: '🥬', label: 'Fresh Produce' },
    ],
    requirements: [
      { icon: '💰', text: 'Entrance fee required — call ahead' },
      { icon: '👟', text: 'Comfortable walking shoes' },
    ],
    tips: ['Sun Hat', 'Comfortable Shoes', 'Camera', 'Sunscreen'],
    seasons: [
      { label: 'Dec–Feb', emoji: '❄️', best: true },
      { label: 'Mar–May', emoji: '☀️', best: true },
      { label: 'Jun–Aug', emoji: '🌧', best: false },
      { label: 'Sep–Nov', emoji: '🌦', best: true },
    ],
    reviews: [],
    rating: 4.0,
  },
  {
    name: 'Magtahos Campsite',
    coordinates: new admin.firestore.GeoPoint(10.6701, 123.2298),
    Type: ['campsite'],
    locationLabel: 'Talisay City, Negros Occidental',
    difficulty: 'moderate',
    elevation: '600 m',
    distance: '4 km',
    description: 'A popular campsite among local hikers with flat terrain and cool breeze.',
    about: 'Magtahos is a well-known campsite in Negros Occidental, popular for its cool temperatures and accessible trails. The site offers stunning views and is ideal for overnight camping trips.',
    highlights: [
      { icon: '🌬', label: 'Cool Breeze' },
      { icon: '🌄', label: 'Mountain Views' },
      { icon: '🏕', label: 'Overnight Camping' },
    ],
    requirements: [
      { icon: '💧', text: 'Bring sufficient water — limited sources' },
      { icon: '⛺', text: 'Camping gear required for overnight' },
      { icon: '🧭', text: 'Recommended to go with a group' },
    ],
    tips: ['2L Water', 'Tent', 'Jacket', 'Sleeping Bag', 'Headlamp'],
    seasons: [
      { label: 'Dec–Feb', emoji: '❄️', best: true },
      { label: 'Mar–May', emoji: '☀️', best: true },
      { label: 'Jun–Aug', emoji: '🌧', best: false },
      { label: 'Sep–Nov', emoji: '🌦', best: false },
    ],
    reviews: [],
    rating: 4.3,
  },
  {
    name: 'Mt. Silay',
    coordinates: new admin.firestore.GeoPoint(10.7350, 123.1742),
    Type: ['mountain'],
    locationLabel: 'Silay City, Negros Occidental',
    difficulty: 'moderate',
    elevation: '1,538 m',
    distance: '8 km',
    description: 'A mountain near Silay City offering moderate trekking routes.',
    about: 'Mt. Silay is a prominent peak overlooking Silay City. The trail passes through mossy forest and offers panoramic views of the Visayan Sea on clear days.',
    highlights: [
      { icon: '🌊', label: 'Sea Views' },
      { icon: '🌿', label: 'Mossy Forest' },
      { icon: '🦜', label: 'Bird Watching' },
    ],
    requirements: [
      { icon: '🧭', text: 'Local guide recommended' },
      { icon: '💧', text: 'Minimum 2L water' },
      { icon: '🥾', text: 'Trekking shoes required' },
    ],
    tips: ['2L Water', 'Trekking Poles', 'Rain Gear', 'Snacks', 'Camera'],
    seasons: [
      { label: 'Dec–Feb', emoji: '❄️', best: true },
      { label: 'Mar–May', emoji: '☀️', best: true },
      { label: 'Jun–Aug', emoji: '🌧', best: false },
      { label: 'Sep–Nov', emoji: '🌦', best: false },
    ],
    reviews: [],
    rating: 4.4,
  },
  {
    name: 'Mt. Canlandog',
    coordinates: new admin.firestore.GeoPoint(10.2728, 123.0922),
    Type: ['mountain'],
    locationLabel: 'Isabela, Negros Occidental',
    difficulty: 'moderate',
    elevation: '1,200 m',
    distance: '7 km',
    description: 'A less-traveled peak known for its peaceful trails and native flora.',
    about: 'Mt. Canlandog is an off-the-beaten-path destination ideal for hikers who prefer solitude. The trail winds through native forest with minimal foot traffic.',
    highlights: [
      { icon: '🌺', label: 'Native Flora' },
      { icon: '🤫', label: 'Off the Beaten Path' },
      { icon: '🌲', label: 'Old Growth Forest' },
    ],
    requirements: [
      { icon: '🧭', text: 'Guide strongly recommended — unmarked trails' },
      { icon: '💧', text: 'Minimum 2L water' },
    ],
    tips: ['2L Water', 'Compass', 'Trail Map', 'Trekking Shoes', 'Rain Gear'],
    seasons: [
      { label: 'Dec–Feb', emoji: '❄️', best: true },
      { label: 'Mar–May', emoji: '☀️', best: true },
      { label: 'Jun–Aug', emoji: '🌧', best: false },
      { label: 'Sep–Nov', emoji: '🌦', best: false },
    ],
    reviews: [],
    rating: 3.9,
  },
  {
    name: 'Malatan-og Falls',
    coordinates: new admin.firestore.GeoPoint(9.8167, 122.6500),
    Type: ['falls'],
    locationLabel: 'Cauayan, Negros Occidental',
    difficulty: 'easy',
    elevation: '80 m',
    distance: '2 km',
    description: 'A beautiful multi-tiered waterfall nestled in the forests of Negros.',
    about: 'Malatan-og Falls is a hidden gem featuring multiple tiers of cascading water through lush forest. The natural pools at the base are perfect for swimming.',
    highlights: [
      { icon: '🏊', label: 'Natural Pool' },
      { icon: '🌊', label: 'Multi-Tiered' },
      { icon: '🌿', label: 'Lush Forest' },
    ],
    requirements: [
      { icon: '👟', text: 'Water-friendly sandals or shoes' },
      { icon: '🩱', text: 'Swimwear for the natural pools' },
      { icon: '🧴', text: 'Biodegradable sunscreen only' },
    ],
    tips: ['Swimwear', 'Water Shoes', 'Towel', 'Waterproof Bag', 'Insect Repellent'],
    seasons: [
      { label: 'Dec–Feb', emoji: '❄️', best: true },
      { label: 'Mar–May', emoji: '☀️', best: true },
      { label: 'Jun–Aug', emoji: '🌧', best: false },
      { label: 'Sep–Nov', emoji: '🌦', best: true },
    ],
    reviews: [],
    rating: 4.5,
  },
  {
    name: 'Mag-Aso Falls',
    coordinates: new admin.firestore.GeoPoint(9.9889, 122.8175),
    Type: ['falls'],
    locationLabel: 'Kabankalan City, Negros Occidental',
    difficulty: 'easy',
    elevation: '60 m',
    distance: '1.5 km',
    description: 'A stunning waterfall accessible via a short hike from Kabankalan City.',
    about: 'Mag-Aso Falls is one of the most accessible waterfalls in Negros Occidental. A short trek through the forest leads to an impressive cascade with a refreshing pool.',
    highlights: [
      { icon: '🏊', label: 'Swimming Hole' },
      { icon: '📸', label: 'Photo Spot' },
      { icon: '👨‍👩‍👧', label: 'Family Friendly' },
    ],
    requirements: [
      { icon: '💰', text: 'Small entrance fee collected at gate' },
      { icon: '🩱', text: 'Swimwear recommended' },
    ],
    tips: ['Swimwear', 'Towel', 'Snacks', 'Waterproof Bag', '1L Water'],
    seasons: [
      { label: 'Dec–Feb', emoji: '❄️', best: true },
      { label: 'Mar–May', emoji: '☀️', best: true },
      { label: 'Jun–Aug', emoji: '🌧', best: false },
      { label: 'Sep–Nov', emoji: '🌦', best: true },
    ],
    reviews: [],
    rating: 4.3,
  },
  {
    name: 'Buenos Aires Falls',
    coordinates: new admin.firestore.GeoPoint(10.6450, 123.2150),
    Type: ['falls'],
    locationLabel: 'Talisay City, Negros Occidental',
    difficulty: 'easy',
    elevation: '50 m',
    distance: '2.5 km',
    description: 'A refreshing waterfall destination in the upland barangays near Bacolod.',
    about: 'Buenos Aires Falls is a popular day-trip destination from Bacolod City. The trail passes through farmland and secondary forest before reaching the cool cascade.',
    highlights: [
      { icon: '🌊', label: 'Cool Waters' },
      { icon: '🌾', label: 'Farm Trail' },
      { icon: '🏙', label: 'Near Bacolod' },
    ],
    requirements: [
      { icon: '👟', text: 'Comfortable walking shoes' },
      { icon: '💧', text: '1–2L water for the hike' },
    ],
    tips: ['1L Water', 'Swimwear', 'Towel', 'Snacks', 'Camera'],
    seasons: [
      { label: 'Dec–Feb', emoji: '❄️', best: true },
      { label: 'Mar–May', emoji: '☀️', best: true },
      { label: 'Jun–Aug', emoji: '🌧', best: false },
      { label: 'Sep–Nov', emoji: '🌦', best: true },
    ],
    reviews: [],
    rating: 4.1,
  },
  {
    name: 'Pulang Tubig Falls',
    coordinates: new admin.firestore.GeoPoint(10.5972, 123.4761),
    Type: ['falls'],
    locationLabel: 'Bago City, Negros Occidental',
    difficulty: 'moderate',
    elevation: '200 m',
    distance: '5 km',
    description: 'Known for its reddish-tinted waters caused by mineral-rich rock formations.',
    about: 'Pulang Tubig, meaning "red water," is named for its unique reddish hue caused by iron-rich minerals. The trek to the falls passes through scenic forest and rocky terrain.',
    highlights: [
      { icon: '🔴', label: 'Red Waters' },
      { icon: '⛏', label: 'Mineral Rich' },
      { icon: '🌲', label: 'Forest Trek' },
    ],
    requirements: [
      { icon: '🥾', text: 'Trekking shoes — rocky trail' },
      { icon: '💧', text: 'Minimum 2L water' },
      { icon: '🧭', text: 'Guide recommended for first visit' },
    ],
    tips: ['2L Water', 'Trekking Shoes', 'Trekking Poles', 'Snacks', 'Camera'],
    seasons: [
      { label: 'Dec–Feb', emoji: '❄️', best: true },
      { label: 'Mar–May', emoji: '☀️', best: true },
      { label: 'Jun–Aug', emoji: '🌧', best: false },
      { label: 'Sep–Nov', emoji: '🌦', best: false },
    ],
    reviews: [],
    rating: 4.4,
  },
];

async function seed() {
  console.log('🌱 Seeding locations using Admin SDK...\n');
  const colRef = db.collection('locations');

  for (const loc of locations) {
    const docRef = await colRef.add(loc);
    console.log(`✅ Added: ${loc.name} (${docRef.id})`);
  }

  console.log('\n🎉 Done! All locations successfully added to Firestore.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});