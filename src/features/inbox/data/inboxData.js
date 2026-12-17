// Notifications/Communities need theme colors (icon tones, pastel tiles), so
// they're factory functions of `colors` rather than plain constants — they
// must only be called inside a component that already has `colors` from
// useTheme(), never at module load time.

// Order matters: Chats comes first because it's what people expect when they
// tap a message icon (it's also the tab the Inbox opens on — see DEFAULT_TAB).
// Activity isn't a tab: it's its own screen behind the bell in the header.
export const TABS = [
  { key: 'chat', label: 'Chats' },
  { key: 'communities', label: 'Communities' },
];

/** The tab the Inbox always opens on when you tap its icon in the nav bar. */
export const DEFAULT_TAB = 'chat';
