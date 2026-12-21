import { Alert } from 'react-native';
import { Pin, PinOff, Trash2, Ban } from 'lucide-react-native';
import { useCommunityActions, useCommunityData } from '../../hooks/useCommunities';

/**
 * The moderator items for a post's or comment's "…" menu (ReportDeleteSheet's
 * `modActions`). Empty unless you moderate the community and it isn't yours.
 *
 *   const { forPost, forComment } = useModActions(communityId);
 *   <ReportDeleteSheet modActions={forPost(post, { onRemoved })} … />
 */
export function useModActions(communityId) {
  const { isModerator } = useCommunityData();
  const { pinPost, deletePost, deleteComment, banUser } = useCommunityActions();
  const isMod = Boolean(communityId) && isModerator(communityId);

  const ban = (handle, userId) => ({
    label: `Ban u/${handle}`,
    icon: Ban,
    destructive: true,
    confirm: {
      title: `Ban u/${handle}?`,
      message: 'They can still read this community but can no longer post or comment here.',
      button: 'Ban',
    },
    onPress: async () => {
      if (await banUser(communityId, userId, true)) {
        Alert.alert('Banned', `u/${handle} can no longer post or comment here.`);
      }
    },
  });

  const forPost = (post, { onRemoved } = {}) => {
    if (!isMod || post.isMine || !post.authorId) return [];
    return [
      {
        label: post.pinned ? 'Unpin' : 'Pin to top',
        icon: post.pinned ? PinOff : Pin,
        onPress: () => pinPost(communityId, post.id, !post.pinned),
      },
      {
        label: 'Remove post',
        icon: Trash2,
        destructive: true,
        confirm: {
          title: 'Remove this post?',
          message: 'It will be removed for everyone.',
          button: 'Remove',
        },
        onPress: async () => {
          if (await deletePost(post.id)) onRemoved?.();
        },
      },
      ban(post.handle, post.authorId),
    ];
  };

  const forComment = (comment, postId) => {
    if (!isMod || comment.isMine || !comment.authorId) return [];
    return [
      {
        label: 'Remove comment',
        icon: Trash2,
        destructive: true,
        confirm: {
          title: 'Remove this comment?',
          message: 'It will be removed for everyone.',
          button: 'Remove',
        },
        onPress: () => deleteComment(postId, comment.id),
      },
      ban(comment.handle, comment.authorId),
    ];
  };

  return { forPost, forComment };
}
