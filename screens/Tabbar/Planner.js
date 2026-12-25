// components/Tabbar/Planner.js
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, StatusBar, TextInput, Modal, Platform,
} from 'react-native';
import { Alert } from '../../utils/alert';
import { CONTENT } from '../../constants/theme';
import DateTimePicker from '@react-native-community/datetimepicker';
import CommuteList from '../../components/CommuteList';
import { usePlanner } from '../../context/PlannerContext';
import { SafeAreaView } from 'react-native-safe-area-context';
const DARK    = '#0a1f14';
const DARK2   = '#1a4530';
const DARK3   = '#276640';
const GREEN   = '#4CAF82';
const GREENLT = '#a0c4b0';
const ACCENT  = '#f0a500';
const WHITE   = '#ffffff';
const DARKEST = '#0A2416';

const TYPE_EMOJI = { mountain:'🏔️', falls:'💧', campsite:'⛺', farm:'🌾', default:'📍' };

function formatDate(date) {
  if (!date) return null;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ── Date Picker ───────────────────────────────────────────────────────
// iOS: modal sheet; Android: native spinner
function DatePickerField({ label, date, onChange }) {
  const [show, setShow] = useState(false);
  const displayDate = date ? formatDate(date) : 'Tap to set date';

  const handleChange = (event, selectedDate) => {
    if (Platform.OS === 'android') setShow(false);
    if (selectedDate) onChange(selectedDate);
  };

  // The native date picker has no web version, so use the browser's.
  if (Platform.OS === 'web') {
    const iso = (d) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
    return (
      <View style={dp.wrapper}>
        <Text style={dp.label}>{label}</Text>
        <input
          type="date"
          aria-label={label}
          min={iso(new Date())}
          value={date ? iso(date) : ''}
          onChange={(e) => onChange(e.target.value ? new Date(`${e.target.value}T00:00`) : null)}
          style={{ font: '14px sans-serif', padding: 12, borderRadius: 8, border: `1px solid ${DARK3}`, background: DARK2, color: WHITE, colorScheme: 'dark' }}
        />
      </View>
    );
  }

  return (
    <View style={dp.wrapper}>
      <Text style={dp.label}>{label}</Text>
      <TouchableOpacity style={dp.field} onPress={() => setShow(true)} activeOpacity={0.75}>
        <Text style={dp.calIcon}>📅</Text>
        <Text style={[dp.dateText, !date && dp.placeholder]}>{displayDate}</Text>
      </TouchableOpacity>

      {/* iOS: show inside a modal overlay */}
      {Platform.OS === 'ios' ? (
        <Modal transparent visible={show} animationType="slide" onRequestClose={() => setShow(false)}>
          <TouchableOpacity style={dp.iosBackdrop} activeOpacity={1} onPress={() => setShow(false)} />
          <View style={dp.iosSheet}>
            <View style={dp.iosSheetHeader}>
              <Text style={dp.iosSheetTitle}>Select Date</Text>
              <TouchableOpacity onPress={() => setShow(false)}>
                <Text style={dp.iosDone}>Done</Text>
              </TouchableOpacity>
            </View>
            <DateTimePicker
              value={date || new Date()}
              mode="date"
              display="spinner"
              onChange={handleChange}
              minimumDate={new Date()}
              textColor={WHITE}
              style={dp.iosPicker}
            />
          </View>
        </Modal>
      ) : (
        // Android: native dialog
        show && (
          <DateTimePicker
            value={date || new Date()}
            mode="date"
            display="default"
            onChange={handleChange}
            minimumDate={new Date()}
          />
        )
      )}
    </View>
  );
}

// ── Add item modal (checklist / timeline) ────────────────────────────
function AddItemModal({ visible, title, fields, onConfirm, onCancel }) {
  const [values, setValues] = useState(fields.map(() => ''));
  const reset = () => setValues(fields.map(() => ''));

  const handleConfirm = () => {
    if (values.some((v) => !v.trim())) { Alert.alert('Fill in all fields'); return; }
    onConfirm(values);
    reset();
  };
  const handleCancel = () => { reset(); onCancel(); };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={handleCancel}>
      <View style={ms.overlay}>
        <View style={ms.card}>
          <Text style={ms.title}>{title}</Text>
          {fields.map((label, i) => (
            <TextInput
              key={label}
              style={ms.input}
              placeholder={label}
              placeholderTextColor="rgba(255,255,255,0.3)"
              value={values[i]}
              onChangeText={(v) => setValues((prev) => { const n=[...prev]; n[i]=v; return n; })}
            />
          ))}
          <View style={ms.row}>
            <TouchableOpacity style={ms.cancel} onPress={handleCancel}>
              <Text style={ms.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={ms.confirm} onPress={handleConfirm}>
              <Text style={ms.confirmText}>Add</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ── Edit trip modal ───────────────────────────────────────────────────
function EditTripModal({ visible, trip, onSave, onCancel }) {
  const [date,     setDate]     = useState(trip?.dateObj  ? new Date(trip.dateObj) : null);
  const [duration, setDuration] = useState(trip?.duration || '');
  const [notes,    setNotes]    = useState(trip?.notes    || '');

  React.useEffect(() => {
    if (trip) {
      setDate(trip.dateObj ? new Date(trip.dateObj) : null);
      setDuration(trip.duration || '');
      setNotes(trip.notes || '');
    }
  }, [trip?.id]);

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <View style={ms.overlay}>
        <View style={ms.card}>
          <Text style={ms.title}>Edit Trip Details</Text>

          {/* Date picker */}
          <DatePickerField
            label="Trip Date"
            date={date}
            onChange={setDate}
          />

          <TextInput
            style={ms.input}
            placeholder="Duration  (e.g. 2 Days, 1 Night)"
            placeholderTextColor="rgba(255,255,255,0.3)"
            value={duration}
            onChangeText={setDuration}
          />
          <TextInput
            style={[ms.input, { height: 70 }]}
            placeholder="Notes / reminders…"
            placeholderTextColor="rgba(255,255,255,0.3)"
            value={notes}
            onChangeText={setNotes}
            multiline
          />
          <View style={ms.row}>
            <TouchableOpacity style={ms.cancel} onPress={onCancel}>
              <Text style={ms.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={ms.confirm}
              onPress={() => onSave({
                date:    date ? formatDate(date) : '',
                dateObj: date ? date.toISOString() : null,
                duration,
                notes,
              })}
            >
              <Text style={ms.confirmText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ── Trip card ─────────────────────────────────────────────────────────
function TripCard({ trip }) {
  const {
    updateTrip, toggleChecklistItem, addChecklistItem,
    removeChecklistItem, addTimelineItem, removeTimelineItem,
    markCompleted, deleteTrip,
  } = usePlanner();

  const [showEdit,     setShowEdit]     = useState(false);
  const [showAddCheck, setShowAddCheck] = useState(false);
  const [showAddTime,  setShowAddTime]  = useState(false);
  const [expanded,     setExpanded]     = useState(true);

  const typeKey = trip.type?.toLowerCase();
  const emoji   = TYPE_EMOJI[typeKey] || TYPE_EMOJI.default;
  const done    = trip.checklist.filter((c) => c.checked).length;
  const total   = trip.checklist.length;

  const handleDelete = () => {
    Alert.alert('Delete Trip', `Delete "${trip.destination}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteTrip(trip.id) },
    ]);
  };

  const handleMarkDone = () => {
    Alert.alert('Mark Completed', `Mark "${trip.destination}" as completed?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Yes!', onPress: () => markCompleted(trip.id) },
    ]);
  };

  // Parse the stored date string for display in badge
  const dateParts = trip.date ? trip.date.split(' ') : null; // ['Jun', '24,', '2026']

  return (
    <View style={s.tripCard}>
      {/* Header */}
      <TouchableOpacity style={s.tripHeader} onPress={() => setExpanded((v) => !v)} activeOpacity={0.8}>
        <View style={s.tripHeaderLeft}>
          <Text style={s.tripEmoji}>{emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.tripDestination}>{trip.destination}</Text>
            {trip.locationLabel ? <Text style={s.tripLocation}>📍 {trip.locationLabel}</Text> : null}
          </View>
        </View>
        {/* Date badge */}
        <View style={s.dateBadge}>
          {dateParts ? (
            <>
              <Text style={s.dateBadgeMonth}>{dateParts[0]?.toUpperCase()}</Text>
              <Text style={s.dateBadgeDay}>{dateParts[1]?.replace(',', '')}</Text>
            </>
          ) : (
            <Text style={s.dateBadgeNoDate}>{'No\nDate'}</Text>
          )}
        </View>
      </TouchableOpacity>

      {/* Quick stats */}
      <View style={s.logisticsRow}>
        {trip.date ? (
          <View style={s.logisticBlock}>
            <Text style={s.logisticLabel}>DATE</Text>
            <Text style={[s.logisticValue, { color: ACCENT }]}>{trip.date}</Text>
          </View>
        ) : null}
        {trip.duration ? (
          <View style={s.logisticBlock}>
            <Text style={s.logisticLabel}>DURATION</Text>
            <Text style={s.logisticValue}>{trip.duration}</Text>
          </View>
        ) : null}
        {trip.difficulty ? (
          <View style={s.logisticBlock}>
            <Text style={s.logisticLabel}>DIFFICULTY</Text>
            <Text style={[s.logisticValue, { color: '#E8A030' }]}>
              {trip.difficulty.charAt(0).toUpperCase() + trip.difficulty.slice(1)}
            </Text>
          </View>
        ) : null}
        {trip.elevation ? (
          <View style={s.logisticBlock}>
            <Text style={s.logisticLabel}>ELEVATION</Text>
            <Text style={s.logisticValue}>{trip.elevation}</Text>
          </View>
        ) : null}
      </View>

      {expanded && (
        <>
          {/* Timeline */}
          <View style={s.innerSection}>
            <View style={s.innerHeader}>
              <Text style={s.innerSectionTitle}>Timeline</Text>
              <TouchableOpacity onPress={() => setShowAddTime(true)}>
                <Text style={s.addBtn}>+ Add</Text>
              </TouchableOpacity>
            </View>
            {trip.timeline.length === 0 ? (
              <Text style={s.emptyHint}>No timeline yet — tap + Add to build your schedule.</Text>
            ) : (
              trip.timeline.map((item) => (
                <View key={item.id} style={s.timelineItem}>
                  <Text style={s.timelineTime}>{item.time}</Text>
                  <Text style={s.timelineEvent}>{item.event}</Text>
                  <TouchableOpacity onPress={() => removeTimelineItem(trip.id, item.id)}>
                    <Text style={s.removeX}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>

          {/* Checklist */}
          <View style={s.innerSection}>
            <View style={s.innerHeader}>
              <Text style={s.innerSectionTitle}>
                Packing Checklist {total > 0 ? `(${done}/${total})` : ''}
              </Text>
              <TouchableOpacity onPress={() => setShowAddCheck(true)}>
                <Text style={s.addBtn}>+ Add</Text>
              </TouchableOpacity>
            </View>
            {total > 0 && (
              <View style={s.progressBar}>
                <View style={[s.progressFill, { width: `${Math.round((done / total) * 100)}%` }]} />
              </View>
            )}
            {trip.checklist.length === 0 ? (
              <Text style={s.emptyHint}>No items yet.</Text>
            ) : (
              trip.checklist.map((item) => (
                <View key={item.id} style={s.checkRow}>
                  <TouchableOpacity
                    style={[s.checkbox, item.checked && s.checkboxChecked]}
                    onPress={() => toggleChecklistItem(trip.id, item.id)}
                  >
                    {item.checked && <Text style={s.checkmark}>✓</Text>}
                  </TouchableOpacity>
                  <Text style={[s.checkText, item.checked && s.checkTextDone]}>{item.text}</Text>
                  <TouchableOpacity onPress={() => removeChecklistItem(trip.id, item.id)}>
                    <Text style={s.removeX}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>

          {/* Notes */}
          {trip.notes ? (
            <View style={s.notesBox}>
              <Text style={s.notesLabel}>Notes</Text>
              <Text style={s.notesText}>{trip.notes}</Text>
            </View>
          ) : null}

          {/* Actions */}
          <View style={s.tripActions}>
            <TouchableOpacity style={s.secondaryBtn} onPress={handleDelete}>
              <Text style={s.deleteBtnText}>Delete</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.secondaryBtn} onPress={() => setShowEdit(true)}>
              <Text style={s.secondaryBtnText}>Edit Details</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.primaryBtn} onPress={handleMarkDone}>
              <Text style={s.primaryBtnText}>✓ Visited</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* Modals */}
      <EditTripModal
        visible={showEdit}
        trip={trip}
        onSave={(changes) => { updateTrip(trip.id, changes); setShowEdit(false); }}
        onCancel={() => setShowEdit(false)}
      />
      <AddItemModal
        visible={showAddCheck}
        title="Add Checklist Item"
        fields={['Item (e.g. Rain Jacket)']}
        onConfirm={([text]) => { addChecklistItem(trip.id, text); setShowAddCheck(false); }}
        onCancel={() => setShowAddCheck(false)}
      />
      <AddItemModal
        visible={showAddTime}
        title="Add Timeline Event"
        fields={['Time (e.g. 06:00 AM)', 'Event description']}
        onConfirm={([time, event]) => { addTimelineItem(trip.id, time, event); setShowAddTime(false); }}
        onCancel={() => setShowAddTime(false)}
      />
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────
export default function Planner({ navigation, route: { params } }) {
  const { upcomingTrips, completedTrips } = usePlanner();
  // A hiking trip was just planned from the map: open that section
  const [section, setSection] = useState(params?.tripId ? 'hiking' : 'commute');

  return (
    <SafeAreaView style={s.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={DARKEST} />

      <View style={s.topBar}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.navigate('Home')}>
          <Text style={s.backArrow}>←</Text>
          <Text style={s.backLabel}>Back</Text>
        </TouchableOpacity>
        <Text style={s.topBarTitle}>Planner</Text>
        <View style={{ width: 56 }} />
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={s.sections}>
          {[['commute', '🚌 Commute'], ['hiking', '🥾 Hiking']].map(([key, label]) => (
            <TouchableOpacity
              key={key}
              style={[s.sectionBtn, section === key && s.sectionBtnActive]}
              onPress={() => setSection(key)}
              accessibilityRole="button"
              accessibilityState={{ selected: section === key }}
            >
              <Text style={[s.sectionBtnText, section === key && { color: DARK }]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {section === 'commute' ? <CommuteList navigation={navigation} /> : (
        <>
        <Text style={s.sectionTitle}>Upcoming ({upcomingTrips.length})</Text>

        {upcomingTrips.length === 0 ? (
          <View style={s.emptyState}>
            <Text style={s.emptyIcon}>🗺️</Text>
            <Text style={s.emptyTitle}>No trips planned yet</Text>
            <Text style={s.emptySub}>
              Tap a pin on the map, then tap "📋 Plan a Trip Here" to create one.
            </Text>
            <TouchableOpacity style={s.exploreBtn} onPress={() => navigation.navigate('Home')}>
              <Text style={s.exploreBtnText}>Open the Map</Text>
            </TouchableOpacity>
          </View>
        ) : (
          upcomingTrips.map((trip) => <TripCard key={trip.id} trip={trip} navigation={navigation} />)
        )}

        {completedTrips.length > 0 && (
          <>
            <Text style={[s.sectionTitle, { marginTop: 28 }]}>
              Past Adventures ({completedTrips.length})
            </Text>
            {completedTrips.map((trip) => {
              const typeKey = trip.type?.toLowerCase();
              const emoji = TYPE_EMOJI[typeKey] || TYPE_EMOJI.default;
              return (
                <View key={trip.id} style={s.pastRow}>
                  <Text style={s.pastEmoji}>{emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={s.pastName}>{trip.destination}</Text>
                    {trip.date ? <Text style={s.pastDate}>Completed · {trip.date}</Text> : null}
                  </View>
                  <View style={s.completedBadge}>
                    <Text style={s.completedBadgeText}>✓ Done</Text>
                  </View>
                </View>
              );
            })}
          </>
        )}

        </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: DARKEST },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: DARKEST,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  backBtn:     { flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 56 },
  backArrow:   { color: GREEN, fontSize: 20, fontWeight: '600', lineHeight: 22 },
  backLabel:   { color: GREEN, fontSize: 14, fontWeight: '600' },
  topBarTitle: { color: WHITE, fontSize: 16, fontWeight: '700', letterSpacing: 0.4 },

  scroll:        { flex: 1, backgroundColor: DARK },
  scrollContent: { ...CONTENT, paddingHorizontal: 16, paddingBottom: 24, flexGrow: 1 },
  sections:         { flexDirection: 'row', alignSelf: 'center', marginVertical: 14, padding: 4, borderRadius: 24, backgroundColor: DARK2 },
  sectionBtn:       { minHeight: 40, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 20 },
  sectionBtnActive: { backgroundColor: ACCENT },
  sectionBtnText:   { color: GREENLT, fontSize: 14, fontWeight: '600' },
  sectionTitle:  {
    color: 'rgba(255,255,255,0.35)', fontSize: 11, fontWeight: '700',
    letterSpacing: 1.2, textTransform: 'uppercase',
    marginTop: 24, marginBottom: 12, marginLeft: 4,
  },

  tripCard: {
    backgroundColor: DARK2, borderRadius: 16, padding: 16, marginBottom: 14,
    borderWidth: 1, borderColor: 'rgba(76,175,130,0.15)',
  },
  tripHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  tripHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  tripEmoji:      { fontSize: 26 },
  tripDestination: { color: WHITE, fontSize: 16, fontWeight: '800' },
  tripLocation:    { color: GREENLT, fontSize: 11, marginTop: 2 },

  dateBadge: {
    backgroundColor: DARK3, borderRadius: 10, width: 48, height: 50,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(76,175,130,0.3)',
  },
  dateBadgeMonth:  { color: GREEN, fontSize: 9, fontWeight: '800' },
  dateBadgeDay:    { color: ACCENT, fontSize: 17, fontWeight: '800', marginTop: -2 },
  dateBadgeNoDate: { color: 'rgba(255,255,255,0.3)', fontSize: 9, fontWeight: '700', textAlign: 'center' },

  logisticsRow: {
    flexDirection: 'row', flexWrap: 'wrap',
    backgroundColor: 'rgba(0,0,0,0.15)',
    borderRadius: 10, paddingVertical: 10, marginBottom: 4,
  },
  logisticBlock: { minWidth: '25%', flex: 1, alignItems: 'center', paddingVertical: 2 },
  logisticLabel: { color: 'rgba(255,255,255,0.3)', fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  logisticValue: { color: WHITE, fontSize: 12, fontWeight: '600', marginTop: 2 },

  innerSection: {
    marginTop: 14, backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: 12, padding: 12,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.04)',
  },
  innerHeader:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  innerSectionTitle: { color: GREEN, fontSize: 12, fontWeight: '700' },
  addBtn:            { color: ACCENT, fontSize: 12, fontWeight: '700' },
  emptyHint:         { color: 'rgba(255,255,255,0.25)', fontSize: 11, fontStyle: 'italic' },

  timelineItem:  { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 6 },
  timelineTime:  { color: ACCENT, fontSize: 11, fontWeight: '700', width: 72 },
  timelineEvent: { flex: 1, color: GREENLT, fontSize: 12, lineHeight: 16 },
  removeX:       { color: 'rgba(255,80,80,0.6)', fontSize: 14, paddingLeft: 4 },

  progressBar:  { height: 3, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 2, marginBottom: 10 },
  progressFill: { height: 3, backgroundColor: GREEN, borderRadius: 2 },

  checkRow:        { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  checkbox:        { width: 18, height: 18, borderRadius: 4, borderWidth: 1.5, borderColor: GREEN, alignItems: 'center', justifyContent: 'center' },
  checkboxChecked: { backgroundColor: GREEN },
  checkmark:       { color: DARK, fontSize: 11, fontWeight: '900' },
  checkText:       { flex: 1, color: WHITE, fontSize: 12 },
  checkTextDone:   { color: 'rgba(255,255,255,0.3)', textDecorationLine: 'line-through' },

  notesBox:   { marginTop: 14, backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.04)' },
  notesLabel: { color: GREEN, fontSize: 11, fontWeight: '700', marginBottom: 4 },
  notesText:  { color: 'rgba(255,255,255,0.55)', fontSize: 12, lineHeight: 18 },

  tripActions:     { flexDirection: 'row', gap: 8, marginTop: 14 },
  primaryBtn:      { flex: 1, backgroundColor: GREEN, borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  primaryBtnText:  { color: DARK, fontSize: 12, fontWeight: '700' },
  secondaryBtn:    { flex: 1, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)', paddingVertical: 10, alignItems: 'center' },
  secondaryBtnText:{ color: WHITE, fontSize: 12, fontWeight: '600' },
  deleteBtnText:   { color: '#FF6B6B', fontSize: 12, fontWeight: '600' },

  pastRow:            { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: DARK2, borderRadius: 12, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.04)' },
  pastEmoji:          { fontSize: 22 },
  pastName:           { color: WHITE, fontSize: 13, fontWeight: '700' },
  pastDate:           { color: 'rgba(255,255,255,0.4)', fontSize: 11, marginTop: 2 },
  completedBadge:     { backgroundColor: 'rgba(76,175,130,0.1)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  completedBadgeText: { color: GREEN, fontSize: 10, fontWeight: '700' },

  emptyState: { flex: 1, alignItems: 'center', marginTop: 50, paddingHorizontal: 24 },
  emptyIcon:  { fontSize: 48, marginBottom: 16 },
  emptyTitle: { color: WHITE, fontSize: 18, fontWeight: '700', marginBottom: 8 },
  emptySub:   { color: GREENLT, fontSize: 13, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  exploreBtn: { backgroundColor: GREEN, paddingVertical: 12, paddingHorizontal: 24, borderRadius: 8 },
  exploreBtnText: { color: DARK, fontSize: 14, fontWeight: '700' },
});

const ms = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 24 },
  card:    { width: '100%', maxWidth: 480, alignSelf: 'center', backgroundColor: '#0e2d1c', borderRadius: 16, padding: 20, gap: 12, borderWidth: 1, borderColor: 'rgba(76,175,130,0.2)' },
  title:   { color: WHITE, fontSize: 15, fontWeight: '700', marginBottom: 4 },
  input:   { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, color: WHITE, fontSize: 13, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  row:     { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancel:  { flex: 1, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)', paddingVertical: 10, alignItems: 'center' },
  confirm: { flex: 1, borderRadius: 8, backgroundColor: GREEN, paddingVertical: 10, alignItems: 'center' },
  cancelText:  { color: WHITE, fontSize: 13, fontWeight: '600' },
  confirmText: { color: DARK,  fontSize: 13, fontWeight: '700' },
});

// Date picker styles
const dp = StyleSheet.create({
  wrapper: { gap: 6 },
  label:   { color: 'rgba(255,255,255,0.5)', fontSize: 11, fontWeight: '600', letterSpacing: 0.5 },
  field: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12,
    borderWidth: 1, borderColor: 'rgba(76,175,130,0.3)',
  },
  calIcon:     { fontSize: 16 },
  dateText:    { color: WHITE, fontSize: 14, fontWeight: '600', flex: 1 },
  placeholder: { color: 'rgba(255,255,255,0.3)', fontWeight: '400' },

  // iOS sheet
  iosBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  iosSheet: {
    backgroundColor: '#0e2d1c', borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingBottom: 30, borderTopWidth: 1, borderTopColor: 'rgba(76,175,130,0.2)',
  },
  iosSheetHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  iosSheetTitle: { color: WHITE, fontSize: 15, fontWeight: '700' },
  iosDone:       { color: GREEN, fontSize: 15, fontWeight: '700' },
  iosPicker:     { backgroundColor: 'transparent' },
});