import { createNavigationContainerRef } from '@react-navigation/native';

/** For the few things outside screens that need to navigate (e.g. RatingGate). */
export const navigationRef = createNavigationContainerRef();

export const goHome = () => {
  if (navigationRef.isReady()) navigationRef.navigate('MainTabs', { screen: 'HomeTab' });
};
