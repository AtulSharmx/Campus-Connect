import Feather from '@expo/vector-icons/Feather';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View, type ColorValue, type PressableProps } from 'react-native';

import { AppText } from '@/components/AppText';
import { colors, fonts } from '@/theme';

type IconName = ComponentProps<typeof Feather>['name'];

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ color }: { color: ColorValue }) => <Feather name={icon} size={22} color={color as string} />,
});

// Ask Me sits in the middle as a raised round button, so it is easy to find with a thumb.
function AskButton({ onPress, selected }: { onPress?: PressableProps['onPress']; selected: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel="Ask Me"
      accessibilityState={{ selected }}
      style={styles.askWrap}>
      <View style={[styles.askCircle, selected && styles.askCircleOn]}>
        <Feather name="message-circle" size={24} color={colors.onPrimary} />
      </View>
      <AppText style={[styles.askLabel, { color: selected ? colors.navy : colors.textFaint }]}>Ask Me</AppText>
    </Pressable>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.navy,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12 },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, overflow: 'visible' },
        tabBarHideOnKeyboard: true,
        sceneStyle: { backgroundColor: colors.background },
      }}>
      <Tabs.Screen name="index" options={tab('Home', 'home')} />
      <Tabs.Screen name="clubs" options={tab('Clubs', 'users')} />
      <Tabs.Screen
        name="ask"
        options={{
          title: 'Ask Me',
          tabBarButton: (props) => (
            <AskButton onPress={props.onPress as PressableProps['onPress']} selected={!!props.accessibilityState?.selected || props['aria-selected'] === true} />
          ),
        }}
      />
      <Tabs.Screen name="notices" options={tab('Notices', 'bell')} />
      <Tabs.Screen name="me" options={tab('Me', 'user')} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  askWrap: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 4 },
  askCircle: {
    width: 48,
    height: 48,
    marginTop: -8,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.navy,
    borderWidth: 4,
    borderColor: colors.surface,
    shadowColor: colors.navy,
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  askCircleOn: { backgroundColor: colors.blue },
  askLabel: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, marginTop: 2 },
});
