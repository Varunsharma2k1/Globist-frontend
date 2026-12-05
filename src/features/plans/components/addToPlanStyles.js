import { StyleSheet } from 'react-native';
import { FONTS, SPACING, RADIUS } from '../../../theme';

/** Styles for AddToPlanSheet (kept apart to keep the component short). */
const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    maxHeight: '80%',
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...FONTS.heading, fontSize: 20 },
  sub: { ...FONTS.body, fontSize: 13, marginTop: 2 },
  list: { marginTop: SPACING.sm, flexGrow: 0 },
  spin: { marginVertical: SPACING.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md - 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  icon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, marginHorizontal: SPACING.md - 4 },
  name: { ...FONTS.semibold, fontSize: 15 },
  meta: { ...FONTS.body, fontSize: 12.5, marginTop: 1 },
  added: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  addedText: { ...FONTS.semibold, fontSize: 13 },
  label: {
    ...FONTS.semibold,
    fontSize: 12,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  newRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    height: 46,
    borderRadius: RADIUS.md - 4,
    paddingHorizontal: SPACING.md - 2,
    ...FONTS.body,
    fontSize: 15,
  },
  create: {
    height: 46,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.md - 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createText: { ...FONTS.semibold, fontSize: 15 },
  error: { ...FONTS.body, fontSize: 13, marginTop: SPACING.sm },
});

export default styles;
