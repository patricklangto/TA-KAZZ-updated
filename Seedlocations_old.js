// seedLocations.js
// Run once with: node seedLocations.js


require('dotenv').config(); // optional here, but good to keep if you have other env variables
const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccount.json');

// Initialize the Firebase Admin SDK using your service account
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

// Note the use of admin.firestore.GeoPoint instead of the client SDK GeoPoint
const locations = [
  { name: 'Mt. Talinis',          coordinates: new admin.firestore.GeoPoint(9.2553,  123.1761), Type: ['mountain'], description: 'A stratovolcano in Negros Oriental, known for its challenging trails and rich biodiversity.' },
  { name: 'Grassland Campsite',   coordinates: new admin.firestore.GeoPoint(10.6789, 123.2456), Type: ['campsite'], description: 'An open grassland campsite with scenic views of the surrounding mountains.' },
  { name: 'N&N Farm',             coordinates: new admin.firestore.GeoPoint(10.6892, 123.2389), Type: ['farm'],     description: 'A farm destination offering agri-tourism experiences.' },
  { name: 'Magtahos Campsite',    coordinates: new admin.firestore.GeoPoint(10.6701, 123.2298), Type: ['campsite'], description: 'A popular campsite among local hikers with flat terrain and cool breeze.' },
  { name: 'Mt. Kanlaon',          coordinates: new admin.firestore.GeoPoint(10.4119, 123.1325), Type: ['mountain'], description: 'The highest peak in the Visayas and an active stratovolcano in Negros Island.' },
  { name: 'Mt. Silay',            coordinates: new admin.firestore.GeoPoint(10.7350, 123.1742), Type: ['mountain'], description: 'A mountain near Silay City offering moderate trekking routes.' },
  { name: 'Mt. Canlandog',        coordinates: new admin.firestore.GeoPoint(10.2728, 123.0922), Type: ['mountain'], description: 'A less-traveled peak known for its peaceful trails and native flora.' },
  { name: 'Malatan-og Falls',     coordinates: new admin.firestore.GeoPoint(9.8167,  122.6500), Type: ['falls'],    description: 'A beautiful multi-tiered waterfall nestled in the forests of Negros.' },
  { name: 'Mag-Aso Falls',        coordinates: new admin.firestore.GeoPoint(9.9889,  122.8175), Type: ['falls'],    description: 'A stunning waterfall accessible via a short hike from Kabankalan City.' },
  { name: 'Buenos Aires Falls',   coordinates: new admin.firestore.GeoPoint(10.6450, 123.2150), Type: ['falls'],    description: 'A refreshing waterfall destination in the upland barangays near Bacolod.' },
  { name: 'Pulang Tubig Falls',   coordinates: new admin.firestore.GeoPoint(10.5972, 123.4761), Type: ['falls'],    description: 'Known for its reddish-tinted waters caused by mineral-rich rock formations.' },
];

async function seed() {
  console.log('🌱 Seeding locations using Admin SDK...\n');
  const colRef = db.collection('locations');

  for (const loc of locations) {
    // Admin SDK uses .add() on the collection reference directly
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