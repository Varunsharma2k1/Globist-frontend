import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  TextInput,
  Platform,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Send, X } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { CommentAvatar } from './ReelCommentRow';
import ReelCommentThread from './ReelCommentThread';

/**
 * Comments bottom sheet — a real Modal (not part of the reel's own overlay
 * stack) since it needs to sit on the app's normal light/dark surface, not
 * the reel's always-dark video backdrop.
 *
 * `thread` is everything from useReelComments: the comments, the composer's
 * text, replying, liking, deleting, retrying and loading older comments.
 */
export default function ReelCommentsSheet({
  visible,
  thread,
  onClose,
  currentUserName,
  onOpenUser,
}) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const { comments, commentText, setCommentText, replyTo, cancelReply } = thread;
  const canPost = commentText.trim().length > 0;
  const actions = { ...thread, onOpenUser };

  // Tapping "Reply" puts the cursor straight in the box.
  useEffect(() => {
    if (replyTo) inputRef.current?.focus();
  }, [replyTo]);

  const handlePost = () => {
    // New comments go on top, so bring the list back up to show it.
    if (thread.handlePostComment()) listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.modalRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <TouchableWithoutFeedback onPress={onClose} accessibilityLabel="Close comments">
          <View style={styles.modalBackdrop} />
        </TouchableWithoutFeedback>

        <View style={styles.commentsSheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <View style={{ width: 20 }} />
            <Text style={styles.sheetTitle}>Comments</Text>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel="Close comments"
            >
              <X size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          <FlatList
            ref={listRef}
            data={comments}
            keyExtractor={(c) => c.key}
            renderItem={({ item }) => <ReelCommentThread comment={item} actions={actions} />}
            style={styles.commentsList}
            contentContainerStyle={styles.commentsContent}
            keyboardShouldPersistTaps="handled"
            // Older comments load as you near the end (cursor pages).
            onEndReached={thread.loadMore}
            onEndReachedThreshold={0.5}
            ListFooterComponent={
              thread.loadingMore ? (
                <ActivityIndicator style={styles.footer} color={colors.textMuted} />
              ) : null
            }
            ListEmptyComponent={
              thread.loading ? (
                <ActivityIndicator style={styles.footer} color={colors.textMuted} />
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyTitle}>No comments yet</Text>
                  <Text style={styles.emptyText}>Start the conversation.</Text>
                </View>
              )
            }
          />

          {replyTo && (
            <View style={styles.replyBar}>
              <Text style={styles.replyBarText} numberOfLines={1}>
                Replying to {replyTo.author}
              </Text>
              <TouchableOpacity
                onPress={cancelReply}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel="Cancel reply"
              >
                <X size={16} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          )}

          <View style={[styles.commentInputRow, { paddingBottom: SPACING.sm + insets.bottom }]}>
            <CommentAvatar name={currentUserName || 'You'} />
            <TextInput
              ref={inputRef}
              style={styles.commentInput}
              value={commentText}
              onChangeText={setCommentText}
              placeholder={replyTo ? `Reply to ${replyTo.author}...` : 'Add a comment...'}
              placeholderTextColor={colors.textMuted}
              returnKeyType="send"
              onSubmitEditing={handlePost}
              submitBehavior="submit"
              maxLength={500}
            />
            <TouchableOpacity
              style={[styles.commentPostBtn, canPost && { backgroundColor: colors.ink }]}
              onPress={handlePost}
              disabled={!canPost}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Post comment"
            >
              <Send size={16} color={canPost ? colors.inkContrast : colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    modalRoot: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    modalBackdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0,0,0,0.5)',
    },
    commentsSheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: RADIUS.lg,
      borderTopRightRadius: RADIUS.lg,
      maxHeight: '75%',
      minHeight: '45%',
      paddingTop: SPACING.sm,
    },
    sheetHandle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.divider,
      alignSelf: 'center',
      marginBottom: SPACING.sm,
    },
    sheetHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: SPACING.lg,
      paddingBottom: SPACING.sm,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    },
    sheetTitle: {
      ...FONTS.heading,
      fontSize: 14,
      lineHeight: 19,
      color: colors.ink,
    },
    commentsList: {
      flexGrow: 1,
    },
    commentsContent: {
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.sm,
    },
    footer: { paddingVertical: SPACING.md },
    replyBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.xs + 2,
      backgroundColor: colors.surfaceMuted,
    },
    replyBarText: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
      flexShrink: 1,
    },
    emptyState: {
      alignItems: 'center',
      paddingVertical: SPACING.xl,
    },
    emptyTitle: {
      ...FONTS.heading,
      fontSize: 14,
      lineHeight: 19,
      color: colors.ink,
    },
    emptyText: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 19,
      color: colors.textMuted,
      marginTop: SPACING.xs,
    },
    commentInputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      paddingHorizontal: SPACING.md,
      paddingTop: SPACING.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.divider,
      backgroundColor: colors.background,
    },
    commentInput: {
      flex: 1,
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.pill,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm + 2,
      ...FONTS.body,
      fontSize: 14,
      color: colors.ink,
    },
    commentPostBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
}
