import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import Avatar from '../../../components/Avatar';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../hooks/useTheme';
import { useFocusAfterTransition } from '../../../hooks/useFocusAfterTransition';
import { useCommunityActions, useCommunityData } from '../../../hooks/useCommunities';
import { getCommunity } from '../../../data/communities';
import { WRITING_INPUT } from '../../../components/writingInput';
import { SPACING, RADIUS, FONTS, LAYOUT } from '../../../theme';
import { timeAgo } from '../utils/format';

const AVATAR = 40;

/**
 * Reply to a community post, like Twitter's reply screen: ✕ and Reply at the
 * top, the post (scrollable) with a thread line down to your avatar and the
 * "Post your reply" box, and the keyboard open below.
 * Route params: { postId }. Opened through useOpenReply().
 */
export default function PostReplyScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { user } = useAuth();
  const { getPostById } = useCommunityData();
  const { addComment } = useCommunityActions();

  const post = getPostById(route.params?.postId);
  const community = post && getCommunity(post.communityId);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);
  // Keyboard up once the page has risen, not mid-rise (jumpy on Android).
  const inputRef = useFocusAfterTransition(navigation, true);

  if (!post || !community) return <View style={styles.container} />;

  const canSend = text.trim().length > 0 && !sending;
  const send = async () => {
    if (!canSend) return;
    setSending(true);
    const saved = await addComment(post.id, text.trim());
    setSending(false);
    // Saved → close. Failed → an alert was shown; keep the text to try again.
    if (saved) navigation.goBack();
  };

  // Keep the typing box in view: the post sits above it, scrolled up.
  const keepBoxInView = () => scrollRef.current?.scrollToEnd({ animated: false });

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={10}
          style={styles.close}
          accessibilityRole="button"
          accessibilityLabel="Cancel reply"
        >
          <X size={24} color={colors.ink} />
        </Pressable>
        <Pressable
          onPress={send}
          disabled={!canSend}
          style={[styles.replyBtn, !canSend && styles.replyBtnOff]}
          accessibilityRole="button"
          accessibilityLabel="Post reply"
          accessibilityState={{ disabled: !canSend }}
        >
          {sending ? (
            <ActivityIndicator size="small" color={colors.inkContrast} />
          ) : (
            <Text style={styles.replyText}>Reply</Text>
          )}
        </Pressable>
      </View>

      {/* "padding": the content area shrinks to the space above the keyboard
          (Android is edge-to-edge here, so the window doesn't resize itself). */}
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          // New line typed, or the keyboard shrank the area: keep the box in view.
          onContentSizeChange={keepBoxInView}
          onLayout={keepBoxInView}
        >
          {/* The post, with a thread line from its avatar down to yours. */}
          <View style={styles.row}>
            <View style={styles.rail}>
              <Avatar uri={post.avatar} size={AVATAR} />
              <View style={styles.threadLine} />
            </View>
            <View style={styles.main}>
              <Text style={styles.meta} numberOfLines={1}>
                <Text style={styles.metaStrong}>u/{post.handle}</Text> · {timeAgo(post.hoursAgo)}
              </Text>
              <Text style={styles.title}>{post.title}</Text>
              {post.body ? <Text style={styles.body}>{post.body}</Text> : null}
              {post.image ? (
                <Image source={post.image} style={styles.image} resizeMode="cover" />
              ) : null}
              <Text style={styles.replyingTo}>
                Replying to <Text style={styles.replyingStrong}>u/{post.handle}</Text> in{' '}
                <Text style={styles.replyingStrong}>c/{community.handle}</Text>
              </Text>
            </View>
          </View>

          {/* Your reply. */}
          <View style={styles.row}>
            <View style={styles.rail}>
              <Avatar uri={user?.avatar} size={AVATAR} />
            </View>
            <TextInput
              {...WRITING_INPUT} // keyboard autocorrect (Gboard too)
              style={styles.input}
              value={text}
              onChangeText={setText}
              placeholder="Post your reply"
              placeholderTextColor={colors.textMuted}
              multiline
              ref={inputRef}
              editable={!sending}
              accessibilityLabel="Your reply"
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    flex: { flex: 1 },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    },
    close: { padding: 4 },
    replyBtn: {
      minWidth: 84,
      minHeight: 38,
      paddingHorizontal: SPACING.lg,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.ink,
      alignItems: 'center',
      justifyContent: 'center',
    },
    replyBtnOff: { opacity: 0.4 },
    replyText: { ...FONTS.heading, fontSize: 15, lineHeight: 20, color: colors.inkContrast },
    content: {
      padding: SPACING.md,
      paddingBottom: SPACING.lg,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    row: { flexDirection: 'row', gap: SPACING.md - 2 },
    // Left column: the avatar, and under the post's avatar the thread line.
    rail: { width: AVATAR, alignItems: 'center' },
    threadLine: {
      flex: 1,
      width: 2,
      marginVertical: 4,
      borderRadius: 1,
      backgroundColor: colors.divider,
    },
    main: { flex: 1, paddingBottom: SPACING.lg },
    meta: { ...FONTS.body, fontSize: 13, lineHeight: 18, color: colors.textMuted },
    metaStrong: { ...FONTS.semibold, color: colors.text },
    title: { ...FONTS.bold, fontSize: 17, lineHeight: 23, color: colors.ink, marginTop: 2 },
    body: {
      ...FONTS.body,
      fontSize: 15,
      lineHeight: 22,
      color: colors.text,
      marginTop: SPACING.xs,
    },
    image: {
      width: '100%',
      height: 170,
      borderRadius: RADIUS.md,
      marginTop: SPACING.sm,
      backgroundColor: colors.surfaceMuted,
    },
    replyingTo: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 19,
      color: colors.textMuted,
      marginTop: SPACING.md,
    },
    replyingStrong: { ...FONTS.semibold, color: colors.link },
    input: {
      flex: 1,
      ...FONTS.body,
      fontSize: 18,
      lineHeight: 24,
      color: colors.text,
      paddingTop: 8, // lines the first line up with the avatar's middle
      minHeight: AVATAR + 40,
      textAlignVertical: 'top', // Android: start typing at the top
    },
  });
}
