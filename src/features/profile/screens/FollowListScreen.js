import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import Header from '../../../components/Header';
import { getFollowList } from '../../../api/follows';
import { useTheme } from '../../../hooks/useTheme';
import { useOpenProfile } from '../../../hooks/useOpenProfile';
import Avatar from '../../../components/Avatar';
import { SPACING, FONTS, LAYOUT } from '../../../theme';

/** Followers or Following of a user. Route params: { userId, kind }. */
export default function FollowListScreen({ navigation, route }) {
  const { userId, kind } = route.params;
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [people, setPeople] = useState(null);
  const [failed, setFailed] = useState(false);
  const openProfile = useOpenProfile();

  useEffect(() => {
    let alive = true;
    getFollowList(userId, kind)
      .then((list) => alive && setPeople(list))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [userId, kind]);

  const empty = kind === 'followers' ? 'No followers yet.' : 'Not following anyone yet.';

  return (
    <View style={styles.container}>
      <Header
        title={kind === 'followers' ? 'Followers' : 'Following'}
        onBack={() => navigation.goBack()}
      />
      {!people && !failed ? (
        <ActivityIndicator color={colors.ink} style={{ marginTop: SPACING.xl }} />
      ) : (
        <FlatList
          // Render ~3 screens of rows, not the default 21: less work per
          // scroll frame, which is what keeps Android smooth.
          initialNumToRender={6}
          windowSize={7}
          data={people || []}
          keyExtractor={(p) => p._id}
          contentContainerStyle={styles.content}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {failed ? 'Could not load. Check your connection.' : empty}
            </Text>
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.row}
              onPress={() => openProfile(item)}
              accessibilityRole="button"
            >
              <Avatar uri={item.avatar} size={44} />
              <Text style={styles.name}>{item.name}</Text>
            </Pressable>
          )}
        />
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
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.md,
      paddingVertical: SPACING.sm,
    },
    name: { ...FONTS.heading, fontSize: 14, lineHeight: 19, color: colors.ink },
    empty: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 19,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: SPACING.xl,
    },
  });
}
