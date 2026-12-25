import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar,
} from 'react-native';
import { COLORS } from '../constants/theme';
import { SafeAreaView } from 'react-native-safe-area-context';
const STATS = [
  { value: '12',    label: 'Destinations' },
  { value: '2,465', label: 'Highest MASL' },
  { value: '3',     label: 'Difficulty Lvls' },
  { value: '∞',     label: 'Sea of Clouds' },
];

export default function LandingScreen({ navigation }) {
  return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#0A2416' }} edges={['top', 'bottom']}>
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.darkest} />

      {/* ── NAV BAR (fixed, outside ScrollView) ── */}
      <View style={styles.navbar}>
        <Text style={styles.navLogo}>🏔️  TA KAZZ</Text>
        <View style={styles.navLinks}>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.navLinkText}>Log in</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.navSignupBtn}
            onPress={() => navigation.navigate('SignUp')}
          >
            <Text style={styles.navSignupText}>Sign up</Text>
          </TouchableOpacity>
        </View>
      </View>


    <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
    >
      <View>

        {/* ── HERO ── */}
        <View style={styles.hero}>
          <View style={styles.heroGlow} />
          <Text style={styles.heroH1}>
            Explore Negros,{'\n'}
            <Text style={styles.heroAccent}>trail by trail.</Text>
          </Text>
          <Text style={styles.heroSub}>
            Your complete guide to the mountains, campsites, and grasslands of
            Negros — from Mt. Mandalagan to Magtahos.
          </Text>
          <View style={styles.heroBtns}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => navigation.navigate('Login')}
            >
              <Text style={styles.primaryBtnText}>Open the Map</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => navigation.navigate('Login')}
            >
              <Text style={styles.secondaryBtnText}>Browse Guides</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── STATS GRID ── */}
        <View style={styles.statsGrid}>
          {STATS.map((s) => (
            <View key={s.label} style={styles.statCard}>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* ── SECTION: TRAIL GUIDES ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trail Guides</Text>
          <Text style={styles.sectionSub}>
            Detailed information for every peak and campsite.
          </Text>

          {TRAILS.map((trail) => (
            <View key={trail.name} style={styles.trailCard}>
              <View style={styles.trailCardHeader}>
                <Text style={styles.trailName}>{trail.name}</Text>
                <View style={styles.trailBadge}>
                  <Text style={styles.trailBadgeText}>{trail.type}</Text>
                </View>
              </View>
              <Text style={styles.trailLocation}>{trail.location}</Text>
              <Text style={styles.trailMeta}>
                🏔️ {trail.masl}  ·  🎯 {trail.difficulty}
              </Text>
              <Text style={styles.trailDesc}>{trail.desc}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.trailLink}>View guide →</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {/* ── CTA FOOTER ── */}
        <View style={styles.ctaBox}>
          <Text style={styles.ctaTitle}>Ready to explore?</Text>
          <Text style={styles.ctaSub}>
            Create a free account to access all 12 destinations.
          </Text>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => navigation.navigate('SignUp')}
          >
            <Text style={styles.primaryBtnText}>Get Started — It's Free</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.ctaLoginLink}>
              Already have an account?{' '}
              <Text style={styles.ctaLoginAccent}>Log in</Text>
            </Text>
          </TouchableOpacity>
        </View>

      </View>
    </ScrollView>
    </View>
    </SafeAreaView>
  );
}

// ── DATA ──────────────────────────────────────────────────────────────────────
const TRAILS = [
  {
    name: 'Mt. Mandalagan',
    type: 'MOUNTAIN',
    location: 'Murcia, Negros Occidental',
    masl: '1,879 MASL',
    difficulty: 'Advanced',
    desc: 'A dormant volcano known for mossy forests and a challenging multi-day traverse.',
  },
  {
    name: 'Mt. Talinis',
    type: 'MOUNTAIN',
    location: 'Valencia, Negros Oriental',
    masl: '1,903 MASL',
    difficulty: 'Advanced',
    desc: 'Twin-peaked stratovolcano known as Cuernos de Negros.',
  },
  {
    name: 'Grassland Campsite',
    type: 'GRASSLAND',
    location: 'Don Salvador Benedicto',
    masl: '1,200 MASL',
    difficulty: 'Beginner',
    desc: 'Wide rolling grasslands perfect for beginners and weekend campers.',
  },
  {
    name: 'N&N Farm',
    type: 'FARM',
    location: 'Don Salvador Benedicto',
    masl: '900 MASL',
    difficulty: 'Beginner',
    desc: 'Private glamping farm with strawberry fields and highland atmosphere.',
  },
];

// ── STYLES ────────────────────────────────────────────────────────────────────
const DARK      = '#0d2b1e';
const DARK2     = '#1a4530';
const DARK3     = '#276640';
const GREEN     = '#7aaa90';
const GREENLT   = '#a0c4b0';
const ACCENT    = '#f0a500';
const WHITE     = '#ffffff';
const BLACK     = '#000000';

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: DARK,
  },

  scroll: {
    flexGrow: 1,
    backgroundColor: DARK,
    paddingBottom: 48,
  },
  navbar: {
    backgroundColor: '#0a1f14',
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#1d4a30',
  },
  navLogo: {
    fontWeight: '800',
    fontSize: 16,
    color: WHITE,
    letterSpacing: 1,
  },
  navLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navLinkText: {
    color: GREEN,
    fontSize: 13,
    fontWeight: '500',
  },
  navSignupBtn: {
    backgroundColor: DARK2,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  navSignupText: {
    color: WHITE,
    fontSize: 12,
    fontWeight: '700',
  },

  // HERO
  hero: {
    backgroundColor: DARK2,
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 32,
    position: 'relative',
    overflow: 'hidden',
  },
  heroGlow: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(29,74,48,0.5)',
  },
  heroH1: {
    fontSize: 30,
    fontWeight: '800',
    color: WHITE,
    lineHeight: 38,
    marginBottom: 12,
  },
  heroAccent: {
    color: ACCENT,
  },
  heroSub: {
    fontSize: 13,
    color: GREENLT,
    lineHeight: 20,
    marginBottom: 24,
  },
  heroBtns: {
    flexDirection: 'row',
    gap: 10,
  },

  // BUTTONS
  primaryButton: {
    flex: 1,
    backgroundColor: ACCENT,
    borderRadius: 8,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: BLACK,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  primaryBtnText: {
    color: BLACK,
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryButton: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  secondaryBtnText: {
    color: WHITE,
    fontSize: 14,
    fontWeight: '600',
  },

  // STATS
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 10,
  },
  statCard: {
    width: '47%',
    flexGrow: 1,
    backgroundColor: DARK2,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  statValue: {
    fontSize: 26,
    fontWeight: '800',
    color: ACCENT,
    lineHeight: 30,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: GREEN,
    textTransform: 'uppercase',
    marginTop: 4,
  },

  // SECTION
  section: {
    paddingHorizontal: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: WHITE,
    marginBottom: 2,
  },
  sectionSub: {
    fontSize: 12,
    color: GREEN,
    marginBottom: 14,
  },

  // TRAIL CARDS
  trailCard: {
    backgroundColor: DARK2,
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
  },
  trailCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  trailName: {
    fontSize: 14,
    fontWeight: '700',
    color: WHITE,
    flex: 1,
    marginRight: 8,
  },
  trailBadge: {
    backgroundColor: DARK3,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  trailBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: WHITE,
    letterSpacing: 0.5,
  },
  trailLocation: {
    fontSize: 11,
    color: ACCENT,
    marginBottom: 3,
  },
  trailMeta: {
    fontSize: 10,
    color: GREEN,
    marginBottom: 6,
  },
  trailDesc: {
    fontSize: 11,
    color: GREENLT,
    lineHeight: 17,
    marginBottom: 8,
  },
  trailLink: {
    fontSize: 12,
    color: ACCENT,
    fontWeight: '700',
  },

  // CTA FOOTER
  ctaBox: {
    margin: 16,
    marginTop: 24,
    backgroundColor: DARK2,
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
  },
  ctaTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: WHITE,
    marginBottom: 6,
    textAlign: 'center',
  },
  ctaSub: {
    fontSize: 12,
    color: GREENLT,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 18,
  },
  ctaLoginLink: {
    marginTop: 14,
    fontSize: 12,
    color: GREEN,
    textAlign: 'center',
  },
  ctaLoginAccent: {
    color: ACCENT,
    fontWeight: '700',
  },
});