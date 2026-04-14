import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text } from 'react-native';
import type { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

export const SWIPE_DELETE_WIDTH = 80;

interface Props {
  drag: SharedValue<number>;
  swipeable: SwipeableMethods;
  onPress: () => void;
  label?: string;
  rowHeight: number | null;
}

export default function SwipeDeleteAction({
  drag,
  swipeable,
  onPress,
  label = 'Delete',
  rowHeight,
}: Props) {
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: drag.value + SWIPE_DELETE_WIDTH }],
  }));

  return (
    <Animated.View
      style={[
        styles.container,
        rowHeight !== null ? { height: rowHeight } : { height: '100%' },
        animStyle,
      ]}
    >
      <Pressable
        style={{ flex: 1 }}
        className="justify-center items-center bg-red-500 rounded-r-lg"
        onPress={() => {
          swipeable.close();
          onPress();
        }}
      >
        <Ionicons name="trash-outline" size={20} color="#fff" />
        <Text className="mx-1 text-xs font-medium text-white">{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: SWIPE_DELETE_WIDTH,
  },
});
