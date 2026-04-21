import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useRef } from 'react';
import { Dimensions, StyleSheet, Text } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useTranslation } from '@/hooks/useTranslation';

const SCREEN_WIDTH = Dimensions.get('window').width;
const DELETE_THRESHOLD = SCREEN_WIDTH * 0.35;

interface Props {
  onDelete: () => Promise<void>;
  label?: string;
  itemGap?: number;
  children: React.ReactNode;
}

export default function SwipeableItem({ onDelete, label, itemGap = 12, children }: Props) {
  const { dictionary } = useTranslation();
  const displayLabel = label ?? dictionary.swipeable.delete;
  const x = useSharedValue(0);
  const itemHeight = useSharedValue(0);
  const heightFraction = useSharedValue(1);
  const onDeleteRef = useRef(onDelete);
  onDeleteRef.current = onDelete;

  function snapBack() {
    x.value = withSpring(0, { overshootClamping: true });
    heightFraction.value = withTiming(1, { duration: 150 });
  }

  function triggerDelete() {
    onDeleteRef.current().catch(() => snapBack());
  }

  const panGesture = Gesture.Pan()
    .failOffsetY([-5, 5])
    .activeOffsetX([-10, 10])
    .onUpdate((e) => {
      x.value = Math.min(0, e.translationX);
    })
    .onEnd((e) => {
      const triggered = x.value < -DELETE_THRESHOLD || e.velocityX < -800;
      if (triggered) {
        x.value = withSpring(-SCREEN_WIDTH, { overshootClamping: true });
        heightFraction.value = withDelay(250, withTiming(0, { duration: 200 }));
        runOnJS(triggerDelete)();
      } else {
        x.value = withSpring(0, { overshootClamping: true });
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));

  const containerStyle = useAnimatedStyle(() => ({
    height: itemHeight.value > 0 ? heightFraction.value * itemHeight.value : undefined,
    marginBottom: heightFraction.value * itemGap,
    overflow: 'hidden',
  }));

  return (
    <Animated.View
      style={containerStyle}
      onLayout={(e) => {
        if (itemHeight.value === 0) {
          itemHeight.value = e.nativeEvent.layout.height;
        }
      }}
    >
      <Animated.View style={styles.background}>
        <Ionicons name="trash-outline" size={22} color="#fff" />
        <Text style={styles.label}>{displayLabel}</Text>
      </Animated.View>
      <GestureDetector gesture={panGesture}>
        <Animated.View style={[cardStyle, styles.card]}>{children}</Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  background: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#ef4444',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingRight: 24,
    gap: 8,
  },
  label: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});
