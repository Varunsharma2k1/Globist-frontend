import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Header from '../../../components/Header';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import Tag from '../../../components/Tag';
import ChipRow from '../components/ChipRow';
import PricingEditor from '../components/tripForm/PricingEditor';
import PhotosEditor from '../components/tripForm/PhotosEditor';
import DeparturesEditor from '../components/tripForm/DeparturesEditor';
import ItineraryEditor from '../components/tripForm/ItineraryEditor';
import { getFormStyles } from '../components/tripForm/styles';
import { useTheme } from '../../../hooks/useTheme';
import {
  getMyAgency,
  getMyTrip,
  createMyTrip,
  updateMyTrip,
  apiMessage,
} from '../../../api/agencyPortal';
import { DIFFICULTIES, IMAGE_TYPES, TRIP_STATUS, TRIP_TAGS, cap } from '../utils/portal';
import { EMPTY_TRIP, fromTrip, buildTrip } from '../utils/tripForm';
import { SPACING, LAYOUT } from '../../../theme';

/**
 * Create or edit one of the agency's trips: the same sections a traveller
 * sees on a trip page (overview, pricing by room sharing, departure batches,
 * day-by-day with meals, inclusions, things to carry, policies).
 * Route params: { tripId? }. New trips start as drafts; "Publish" needs a
 * verified agency (the server enforces this too).
 */
export default function AgencyTripEditorScreen({ route, navigation }) {
  const tripId = route.params?.tripId;
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const f = getFormStyles(colors);
  const [form, setForm] = useState(EMPTY_TRIP);
  const [status, setStatus] = useState('draft');
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    Promise.all([getMyAgency(), tripId ? getMyTrip(tripId) : null])
      .then(([me, trip]) => {
        if (!me.agency) {
          Alert.alert('Set up your agency first', '', [
            { text: 'Set up', onPress: () => navigation.replace('AgencySetup') },
          ]);
          return;
        }
        setVerified(Boolean(me.agency.isVerified));
        if (trip) {
          setForm(fromTrip(trip));
          setStatus(trip.status || 'live');
        }
      })
      .catch((e) => Alert.alert('Could not load', apiMessage(e)))
      .finally(() => setLoading(false));
  }, [tripId, navigation]);

  const set = (key) => (value) => setForm((x) => ({ ...x, [key]: value }));
  // Photos finish uploading one by one, so they update from the latest list.
  const setPhotos = (update) => setForm((x) => ({ ...x, photos: update(x.photos) }));
  // Calendar days a batch spans: the itinerary if written (incl. Day 0), else the days.
  const spanDays = Math.max(1, form.itinerary.length || parseInt(form.duration, 10) || 1);

  const save = async (nextStatus) => {
    if (uploading) return Alert.alert('Photos still uploading', 'Give it a moment, then save.');
    let fields;
    try {
      fields = buildTrip(form);
    } catch (e) {
      return Alert.alert('Check the details', e.message);
    }
    // Live trips need a day-by-day plan (the server checks this too).
    if (nextStatus === 'live' && !form.itinerary.length) {
      return Alert.alert(
        'Add the itinerary',
        'Add at least Day 1 under "Day by day" before publishing.'
      );
    }
    setSaving(nextStatus);
    try {
      const body = { ...fields, status: nextStatus };
      if (tripId) await updateMyTrip(tripId, body);
      else await createMyTrip(body);
      navigation.goBack();
    } catch (e) {
      Alert.alert('Could not save', apiMessage(e));
    } finally {
      setSaving(null);
    }
  };

  const tag = TRIP_STATUS[status];

  return (
    <View style={styles.container}>
      <Header title={tripId ? 'Edit trip' : 'New trip'} onBack={() => navigation.goBack()} />
      {loading ? (
        <ActivityIndicator style={{ marginTop: SPACING.xl }} color={colors.ink} />
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          <ScrollView
            contentContainerStyle={[styles.content, { paddingBottom: SPACING.xl + insets.bottom }]}
            keyboardShouldPersistTaps="handled"
          >
            {tripId ? (
              <View style={styles.statusRow}>
                <Text style={f.hint}>Status</Text>
                <Tag label={tag.label} variant={tag.variant} />
              </View>
            ) : null}

            <PhotosEditor photos={form.photos} onChange={setPhotos} onBusy={setUploading} />

            <Text style={f.section}>Overview</Text>
            <Input
              label="Trip name *"
              value={form.name}
              onChangeText={set('name')}
              placeholder="Manali Sissu Kasol Kheerganga"
              maxLength={100}
            />
            <Input
              label="About this trip"
              value={form.description}
              onChangeText={set('description')}
              multiline
              maxLength={2000}
            />
            <Text style={f.label}>What’s in it</Text>
            <ChipRow options={TRIP_TAGS} value={form.tags} onChange={set('tags')} multi />
            <Text style={f.label}>Difficulty</Text>
            <ChipRow
              options={DIFFICULTIES}
              value={form.difficulty}
              onChange={set('difficulty')}
              format={cap}
            />
            <Text style={f.label}>Landscapes (pick all that fit)</Text>
            <ChipRow
              options={IMAGE_TYPES}
              value={form.imageTypes}
              onChange={(v) => v.length && set('imageTypes')(v)}
              format={cap}
              multi
            />

            <Text style={f.section}>Duration & route</Text>
            <View style={f.two}>
              <Input
                label="Days *"
                value={form.duration}
                onChangeText={(v) => set('duration')(v.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad"
                maxLength={2}
                style={f.half}
              />
              <Input
                label="Nights"
                value={form.nights}
                onChangeText={(v) => set('nights')(v.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad"
                placeholder={form.duration ? String(Math.max(0, form.duration - 1)) : ''}
                maxLength={2}
                style={f.half}
              />
              <Input
                label="Max group"
                value={form.groupMax}
                onChangeText={(v) => set('groupMax')(v.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad"
                maxLength={3}
                style={f.half}
              />
            </View>
            <View style={f.two}>
              <Input
                label="Starts from"
                value={form.startPoint}
                onChangeText={set('startPoint')}
                placeholder="Delhi"
                maxLength={100}
                style={f.half}
              />
              <Input
                label="Ends at"
                value={form.endPoint}
                onChangeText={set('endPoint')}
                placeholder="Delhi"
                maxLength={100}
                style={f.half}
              />
            </View>
            <Input
              label="Pickup point"
              value={form.pickupPoint}
              onChangeText={set('pickupPoint')}
              placeholder="Majnu Ka Tilla, near Vidhan Sabha Metro"
              maxLength={150}
            />
            <Input
              label="Places covered (comma separated)"
              value={form.places}
              onChangeText={set('places')}
              placeholder="Manali, Sissu, Kasol, Kheerganga"
            />

            <PricingEditor form={form} set={set} />

            <DeparturesEditor
              departures={form.departures}
              onChange={set('departures')}
              spanDays={spanDays}
            />

            <ItineraryEditor
              days={form.itinerary}
              dayZero={form.dayZero}
              onChange={set('itinerary')}
              onDayZero={set('dayZero')}
            />

            <Text style={f.section}>Inclusions & more</Text>
            <Text style={f.hint}>One per line.</Text>
            <Input
              label="Highlights"
              value={form.highlights}
              onChangeText={set('highlights')}
              multiline
            />
            <Input
              label="Included"
              value={form.inclusions}
              onChangeText={set('inclusions')}
              placeholder={'AC Tempo Traveller from Delhi\n4 nights stay on sharing\n8 meals'}
              multiline
            />
            <Input
              label="Not included"
              value={form.exclusions}
              onChangeText={set('exclusions')}
              placeholder={'Travel insurance\nPersonal expenses'}
              multiline
            />
            <Input
              label="Things to carry"
              value={form.packingList}
              onChangeText={set('packingList')}
              placeholder={'Trekking shoes\n40–60 L rucksack with rain cover'}
              multiline
            />

            <Text style={f.section}>Policies</Text>
            <Input
              label="Important notes"
              value={form.notes}
              onChangeText={set('notes')}
              placeholder="Itinerary may change with weather and road conditions."
              multiline
              maxLength={2000}
            />
            <Input
              label="Cancellation policy"
              value={form.cancellationPolicy}
              onChangeText={set('cancellationPolicy')}
              placeholder={
                '30+ days before: full refund\n15–30 days: 50%\nUnder 15 days: no refund'
              }
              multiline
              maxLength={2000}
            />

            <View style={styles.actions}>
              {verified ? (
                <Button
                  title={status === 'live' ? 'Save' : 'Publish'}
                  loading={saving === 'live'}
                  onPress={() => save('live')}
                />
              ) : (
                <Text style={f.hint}>Publishing unlocks once your agency is verified.</Text>
              )}
              {status === 'live' && tripId ? (
                <Button
                  title="Pause bookings"
                  variant="outline"
                  loading={saving === 'paused'}
                  onPress={() => save('paused')}
                />
              ) : (
                <Button
                  title="Save as draft"
                  variant={verified ? 'outline' : 'primary'}
                  loading={saving === (status === 'paused' ? 'paused' : 'draft')}
                  onPress={() => save(status === 'paused' ? 'paused' : 'draft')}
                />
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: {
      padding: SPACING.lg,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    statusRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
    actions: { gap: SPACING.sm, marginTop: SPACING.lg },
  });
}
