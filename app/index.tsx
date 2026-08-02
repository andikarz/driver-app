import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import { getToken } from '../src/utils/storage';
import { Colors } from '../src/constants/config';

export default function SplashScreen() {
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    // Animate logo in
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Check auth and redirect
    const timer = setTimeout(async () => {
      const token = await getToken();
      if (token) {
        router.replace('/(tabs)/home' as any);
      } else {
        router.replace('/(auth)/login' as any);
      }
    }, 2500);

    return () => clearTimeout(timer);
  }, [fadeAnim, scaleAnim, slideAnim, router]);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Logo */}
        <View style={styles.logoBox}>
          <View style={styles.logoShapeLeft} />
          <View style={styles.logoShapeRight} />
        </View>

        {/* Brand text */}
        <Animated.View style={{ transform: [{ translateY: slideAnim }], opacity: fadeAnim }}>
          <Text style={styles.logoText}>JEK-K</Text>
          <View style={styles.badgeContainer}>
            <View style={styles.driverBadge}>
              <Text style={styles.driverBadgeText}>DRIVER</Text>
            </View>
          </View>
        </Animated.View>
      </Animated.View>

      {/* Bottom tagline */}
      <Animated.Text style={[styles.tagline, { opacity: fadeAnim }]}>
        Siap antar, kapan saja.
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  content: {
    alignItems: 'center',
  },
  logoBox: {
    width: 90,
    height: 90,
    backgroundColor: Colors.surface,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: Colors.shadow,
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  logoShapeLeft: {
    position: 'absolute',
    width: 28,
    height: 44,
    backgroundColor: Colors.primary,
    top: 10,
    left: 16,
    borderTopLeftRadius: 6,
    borderBottomLeftRadius: 6,
    transform: [{ skewY: '-15deg' }],
  },
  logoShapeRight: {
    position: 'absolute',
    width: 28,
    height: 44,
    backgroundColor: Colors.accentYellow,
    bottom: 10,
    right: 16,
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
    transform: [{ skewY: '-15deg' }],
  },
  logoText: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 6,
    color: Colors.text,
    textAlign: 'center',
  },
  badgeContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  driverBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderRadius: 20,
  },
  driverBadgeText: {
    color: Colors.textOnPrimary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 3,
  },
  tagline: {
    position: 'absolute',
    bottom: 60,
    fontSize: 14,
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
});
