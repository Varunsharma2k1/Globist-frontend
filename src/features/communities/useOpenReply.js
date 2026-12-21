import { useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useCommunityActions, useCommunityData } from '../../hooks/useCommunities';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { getCommunity } from '../../data/communities';
import { confirmDialog } from '../../components/ConfirmDialog';

/**
 * Returns `openReply(post)`: opens the full-screen Reply page for a post
 * (post on top, keyboard below, like Twitter). Every "comment" button uses it.
 *
 * Checks first, so the page never opens just to fail on send:
 *   - not signed in      → the sign-in screen
 *   - not a member       → offers "Join & reply"
 */
export function useOpenReply() {
  const navigation = useNavigation();
  const { requireAuth } = useRequireAuth(navigation);
  const { isJoined } = useCommunityData();
  const { toggleJoin } = useCommunityActions();

  return useCallback(
    (post) => {
      if (!post || !requireAuth(null)) return;
      const open = () => navigation.navigate('PostReply', { postId: post.id });
      const community = getCommunity(post.communityId);
      if (!community || isJoined(community.id)) return open();

      confirmDialog({
        title: `Join c/${community.handle}?`,
        message: 'Join this community to reply to posts.',
        confirmLabel: 'Join & reply',
        cancelLabel: 'Not now',
      }).then(async (ok) => {
        if (!ok) return;
        await toggleJoin(community.id);
        open();
      });
    },
    [navigation, requireAuth, isJoined, toggleJoin]
  );
}
