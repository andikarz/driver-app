import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, StatusColors } from '../../src/constants/config';
import { getPendingRides, getMyDriverRides, acceptRide, Ride } from '../../src/services/ride-service';
import { getToken, getUser } from '../../src/utils/storage';
import type { StoredUser } from '../../src/utils/storage';

export default function HomeScreen() {
  const router = useRouter();
  const [user, setUser] = useState<StoredUser | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingRides, setPendingRides] = useState<Ride[]>([]);
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [acceptingId, setAcceptingId] = useState<number | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const token = await getToken();
      const userData = await getUser();
      if (!token || !userData) return;
      setUser(userData);

      // Fetch pending rides
      const pendingResult = await getPendingRides(token);
      setPendingRides(pendingResult.rides || []);

      // Fetch my rides to find active one
      const myResult = await getMyDriverRides(token);
      const active = (myResult.rides || []).find(
        (r) => ['accepted', 'on_the_way', 'arrived', 'in_progress'].includes(r.status)
      );
      setActiveRide(active || null);
    } catch (error) {
      console.error('Fetch data error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    // Auto-refresh setiap 10 detik
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleAcceptRide = async (rideId: number) => {
    try {
      setAcceptingId(rideId);
      const token = await getToken();
      if (!token) return;
      await acceptRide(rideId, token);
      Alert.alert('Berhasil! 🎉', 'Order berhasil diterima.', [
        { text: 'Lihat Detail', onPress: () => router.push(`/ride/${rideId}` as any) },
      ]);
      fetchData();
    } catch (error: any) {
      Alert.alert('Gagal', error.message || 'Gagal menerima order.');
    } finally {
      setAcceptingId(null);
    }
  };

  const formatPrice = (price: number) => {
    return 'Rp ' + price.toLocaleString('id-ID');
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Baru saja';
    if (diffMins < 60) return `${diffMins} menit lalu`;
    const diffHrs = Math.floor(diffMins / 60);
    if (diffHrs < 24) return `${diffHrs} jam lalu`;
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  };

  const renderActiveRide = () => {
    if (!activeRide) return null;
    const statusInfo = StatusColors[activeRide.status];
    return (
      <TouchableOpacity
        style={styles.activeRideCard}
        onPress={() => router.push(`/ride/${activeRide.id}` as any)}
        activeOpacity={0.9}
      >
        <View style={styles.activeRideHeader}>
          <View style={styles.activeRidePulse} />
          <Text style={styles.activeRideTitle}>Order Aktif</Text>
          <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
            <Text style={[styles.statusBadgeText, { color: statusInfo.text }]}>{statusInfo.label}</Text>
          </View>
        </View>
        <View style={styles.activeRideBody}>
          <View style={styles.routeInfo}>
            <View style={styles.routeDots}>
              <View style={[styles.routeDot, { backgroundColor: Colors.primary }]} />
              <View style={styles.routeLine} />
              <View style={[styles.routeDot, { backgroundColor: Colors.danger }]} />
            </View>
            <View style={styles.routeTexts}>
              <Text style={styles.routeAddress} numberOfLines={1}>{activeRide.pickup_address}</Text>
              <Text style={styles.routeAddress} numberOfLines={1}>{activeRide.destination_address}</Text>
            </View>
          </View>
          <Text style={styles.activeRideCta}>Ketuk untuk detail →</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderPendingRideCard = ({ item }: { item: Ride }) => (
    <View style={styles.rideCard}>
      {/* Header */}
      <View style={styles.rideCardHeader}>
        <View style={styles.customerInfo}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{item.customer_name?.charAt(0) || '?'}</Text>
          </View>
          <View>
            <Text style={styles.customerName}>{item.customer_name}</Text>
            <Text style={styles.rideTime}>{formatTime(item.created_at)}</Text>
          </View>
        </View>
        <View style={styles.priceBox}>
          <Text style={styles.priceLabel}>Estimasi</Text>
          <Text style={styles.priceValue}>{formatPrice(item.estimated_price)}</Text>
        </View>
      </View>

      {/* Route */}
      <View style={styles.routeSection}>
        <View style={styles.routeDots}>
          <View style={[styles.routeDot, { backgroundColor: Colors.primary }]} />
          <View style={styles.routeLine} />
          <View style={[styles.routeDot, { backgroundColor: Colors.danger }]} />
        </View>
        <View style={styles.routeTexts}>
          <View style={styles.routeTextBlock}>
            <Text style={styles.routeLabel}>Jemput</Text>
            <Text style={styles.routeAddress} numberOfLines={2}>{item.pickup_address}</Text>
          </View>
          <View style={styles.routeTextBlock}>
            <Text style={styles.routeLabel}>Tujuan</Text>
            <Text style={styles.routeAddress} numberOfLines={2}>{item.destination_address}</Text>
          </View>
        </View>
      </View>

      {/* Meta */}
      <View style={styles.rideMeta}>
        <View style={styles.metaItem}>
          <Text style={styles.metaIcon}>📏</Text>
          <Text style={styles.metaText}>{item.distance_km.toFixed(1)} km</Text>
        </View>
        {item.notes && (
          <View style={styles.metaItem}>
            <Text style={styles.metaIcon}>📝</Text>
            <Text style={styles.metaText} numberOfLines={1}>{item.notes}</Text>
          </View>
        )}
      </View>

      {/* Accept Button */}
      <TouchableOpacity
        style={styles.acceptBtn}
        onPress={() => handleAcceptRide(item.id)}
        disabled={acceptingId === item.id}
        activeOpacity={0.85}
      >
        {acceptingId === item.id ? (
          <ActivityIndicator color={Colors.textOnPrimary} size="small" />
        ) : (
          <Text style={styles.acceptBtnText}>Terima Order</Text>
        )}
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Memuat data...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>Halo, {user?.full_name?.split(' ')[0] || 'Driver'} 👋</Text>
            <Text style={styles.headerSubtitle}>
              {isOnline ? 'Anda sedang online' : 'Anda sedang offline'}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.statusToggle, isOnline ? styles.statusOnline : styles.statusOffline]}
            onPress={() => setIsOnline(!isOnline)}
            activeOpacity={0.8}
          >
            <View style={[styles.statusDot, { backgroundColor: isOnline ? '#22C55E' : Colors.textMuted }]} />
            <Text style={[styles.statusText, { color: isOnline ? Colors.primary : Colors.textMuted }]}>
              {isOnline ? 'Online' : 'Offline'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statIcon}>📦</Text>
            <Text style={styles.statValue}>{pendingRides.length}</Text>
            <Text style={styles.statLabel}>Order Masuk</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statIcon}>🚗</Text>
            <Text style={styles.statValue}>{activeRide ? '1' : '0'}</Text>
            <Text style={styles.statLabel}>Order Aktif</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statIcon}>✅</Text>
            <Text style={styles.statValue}>—</Text>
            <Text style={styles.statLabel}>Selesai Hari Ini</Text>
          </View>
        </View>
      </View>

      {/* Content */}
      <FlatList
        data={isOnline ? pendingRides : []}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderPendingRideCard}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[Colors.primary]} />
        }
        ListHeaderComponent={
          <>
            {renderActiveRide()}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {isOnline ? '📍 Order Tersedia' : '💤 Mode Offline'}
              </Text>
              {isOnline && pendingRides.length > 0 && (
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>{pendingRides.length}</Text>
                </View>
              )}
            </View>
          </>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>{isOnline ? '🔍' : '💤'}</Text>
            <Text style={styles.emptyTitle}>
              {isOnline ? 'Belum ada order' : 'Anda sedang offline'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {isOnline
                ? 'Order baru akan muncul otomatis. Tarik ke bawah untuk refresh.'
                : 'Aktifkan status online untuk menerima order.'}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },

  // ─── Header ─────────────────────
  header: {
    backgroundColor: Colors.surface,
    paddingTop: 56,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: Colors.shadow,
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    elevation: 4,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  headerSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statusToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
    borderWidth: 1.5,
  },
  statusOnline: {
    backgroundColor: Colors.primaryBg,
    borderColor: Colors.primaryLight,
  },
  statusOffline: {
    backgroundColor: Colors.surfaceAlt,
    borderColor: Colors.border,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  statIcon: {
    fontSize: 20,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '600',
  },

  // ─── Active Ride ────────────────
  activeRideCard: {
    backgroundColor: Colors.primaryBg,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: Colors.primaryLight,
  },
  activeRideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  activeRidePulse: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  activeRideTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  activeRideBody: {},
  activeRideCta: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: 10,
    textAlign: 'right',
  },

  // ─── Section Header ─────────────
  listContent: {
    padding: 20,
    paddingBottom: 100,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  countBadge: {
    backgroundColor: Colors.primary,
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  countBadgeText: {
    color: Colors.textOnPrimary,
    fontSize: 12,
    fontWeight: '700',
  },

  // ─── Ride Card ──────────────────
  rideCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
  },
  rideCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  customerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.primaryBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary,
  },
  customerName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  rideTime: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 1,
  },
  priceBox: {
    alignItems: 'flex-end',
  },
  priceLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  priceValue: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
  },

  // ─── Route ──────────────────────
  routeSection: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  routeInfo: {
    flexDirection: 'row',
    gap: 12,
  },
  routeDots: {
    alignItems: 'center',
    paddingTop: 4,
    width: 16,
  },
  routeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  routeLine: {
    width: 2,
    flex: 1,
    backgroundColor: Colors.border,
    marginVertical: 4,
    minHeight: 20,
  },
  routeTexts: {
    flex: 1,
    gap: 12,
  },
  routeTextBlock: {
    gap: 2,
  },
  routeLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  routeAddress: {
    fontSize: 13,
    color: Colors.text,
    lineHeight: 18,
  },

  // ─── Meta ───────────────────────
  rideMeta: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaIcon: {
    fontSize: 14,
  },
  metaText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '500',
  },

  // ─── Accept Button ──────────────
  acceptBtn: {
    backgroundColor: Colors.primary,
    height: 46,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 4,
  },
  acceptBtnText: {
    color: Colors.textOnPrimary,
    fontSize: 15,
    fontWeight: '700',
  },

  // ─── Status Badge ───────────────
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },

  // ─── Empty State ────────────────
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 32,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
