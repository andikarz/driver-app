import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, StatusColors } from '../../src/constants/config';
import { getRideDetail, updateRideStatus, Ride } from '../../src/services/ride-service';
import { getToken } from '../../src/utils/storage';

// Map status to next action
const STATUS_ACTIONS: Record<string, { nextStatus: string; label: string; icon: string; color: string }> = {
  accepted: {
    nextStatus: 'on_the_way',
    label: 'Menuju Lokasi Jemput',
    icon: '🏍️',
    color: Colors.info,
  },
  on_the_way: {
    nextStatus: 'arrived',
    label: 'Sudah Sampai di Lokasi',
    icon: '📍',
    color: '#7C3AED',
  },
  arrived: {
    nextStatus: 'in_progress',
    label: 'Mulai Perjalanan',
    icon: '🚀',
    color: Colors.primaryDark,
  },
  in_progress: {
    nextStatus: 'completed',
    label: 'Selesaikan Perjalanan',
    icon: '✅',
    color: Colors.primary,
  },
};

// Timeline steps
const TIMELINE_STEPS = [
  { key: 'accepted', label: 'Order Diterima', icon: '✓' },
  { key: 'on_the_way', label: 'Menuju Lokasi', icon: '🏍️' },
  { key: 'arrived', label: 'Sampai di Lokasi', icon: '📍' },
  { key: 'in_progress', label: 'Dalam Perjalanan', icon: '🚀' },
  { key: 'completed', label: 'Selesai', icon: '✅' },
];

export default function RideDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [ride, setRide] = useState<Ride | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const fetchRide = useCallback(async () => {
    try {
      const token = await getToken();
      if (!token || !id) return;
      const result = await getRideDetail(Number(id), token);
      setRide(result.ride);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Gagal memuat detail ride');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchRide();
  }, [fetchRide]);

  const handleUpdateStatus = async () => {
    if (!ride) return;
    const action = STATUS_ACTIONS[ride.status];
    if (!action) return;

    Alert.alert(
      'Konfirmasi',
      `Ubah status menjadi "${StatusColors[action.nextStatus]?.label || action.nextStatus}"?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Ya, Lanjut',
          onPress: async () => {
            try {
              setUpdating(true);
              const token = await getToken();
              if (!token) return;
              await updateRideStatus(Number(id), action.nextStatus, token);
              await fetchRide(); // Refresh

              if (action.nextStatus === 'completed') {
                Alert.alert('Selesai! 🎉', 'Perjalanan telah selesai. Terima kasih!', [
                  { text: 'Kembali', onPress: () => router.back() },
                ]);
              }
            } catch (error: any) {
              Alert.alert('Gagal', error.message || 'Gagal update status.');
            } finally {
              setUpdating(false);
            }
          },
        },
      ]
    );
  };

  const formatPrice = (price: number) => 'Rp ' + price.toLocaleString('id-ID');

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStepStatus = (stepKey: string): 'done' | 'current' | 'upcoming' => {
    if (!ride) return 'upcoming';
    const stepOrder = TIMELINE_STEPS.map((s) => s.key);
    const currentIndex = stepOrder.indexOf(ride.status);
    const stepIndex = stepOrder.indexOf(stepKey);

    if (stepIndex < currentIndex) return 'done';
    if (stepIndex === currentIndex) return 'current';
    return 'upcoming';
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Memuat detail order...</Text>
      </View>
    );
  }

  if (!ride) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorIcon}>❌</Text>
        <Text style={styles.errorText}>Ride tidak ditemukan</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Kembali</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const statusInfo = StatusColors[ride.status] || StatusColors.pending;
  const action = STATUS_ACTIONS[ride.status];
  const isCompleted = ride.status === 'completed';
  const isCancelled = ride.status === 'cancelled';

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBackBtn} onPress={() => router.back()}>
          <Text style={styles.headerBackIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Order #{ride.id}</Text>
          <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
            <Text style={[styles.statusBadgeText, { color: statusInfo.text }]}>{statusInfo.label}</Text>
          </View>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Customer Card */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>CUSTOMER</Text>
          <View style={styles.customerRow}>
            <View style={styles.customerAvatar}>
              <Text style={styles.customerAvatarText}>{ride.customer_name?.charAt(0) || '?'}</Text>
            </View>
            <View style={styles.customerInfo}>
              <Text style={styles.customerName}>{ride.customer_name}</Text>
              <Text style={styles.rideDate}>{formatDate(ride.created_at)}</Text>
            </View>
          </View>
        </View>

        {/* Route Card */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>RUTE PERJALANAN</Text>
          <View style={styles.routeSection}>
            <View style={styles.routeDots}>
              <View style={[styles.routeDot, { backgroundColor: Colors.primary }]} />
              <View style={styles.routeLine} />
              <View style={[styles.routeDot, { backgroundColor: Colors.danger }]} />
            </View>
            <View style={styles.routeTexts}>
              <View style={styles.routeBlock}>
                <Text style={styles.routeBlockLabel}>Titik Jemput</Text>
                <Text style={styles.routeBlockAddress}>{ride.pickup_address}</Text>
              </View>
              <View style={styles.routeBlock}>
                <Text style={styles.routeBlockLabel}>Tujuan</Text>
                <Text style={styles.routeBlockAddress}>{ride.destination_address}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Info Card */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>DETAIL ORDER</Text>
          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <Text style={styles.infoIcon}>📏</Text>
              <Text style={styles.infoItemLabel}>Jarak</Text>
              <Text style={styles.infoItemValue}>{ride.distance_km.toFixed(1)} km</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoIcon}>💰</Text>
              <Text style={styles.infoItemLabel}>Harga Estimasi</Text>
              <Text style={styles.infoItemValue}>{formatPrice(ride.estimated_price)}</Text>
            </View>
            {ride.final_price && (
              <View style={styles.infoItem}>
                <Text style={styles.infoIcon}>💵</Text>
                <Text style={styles.infoItemLabel}>Harga Akhir</Text>
                <Text style={[styles.infoItemValue, { color: Colors.primary }]}>
                  {formatPrice(ride.final_price)}
                </Text>
              </View>
            )}
          </View>
          {ride.notes && (
            <View style={styles.notesBox}>
              <Text style={styles.notesLabel}>📝 Catatan Customer:</Text>
              <Text style={styles.notesText}>{ride.notes}</Text>
            </View>
          )}
        </View>

        {/* Timeline */}
        {!isCancelled && (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>PROGRESS</Text>
            <View style={styles.timeline}>
              {TIMELINE_STEPS.map((step, index) => {
                const stepStatus = getStepStatus(step.key);
                return (
                  <View key={step.key} style={styles.timelineStep}>
                    <View style={styles.timelineLeft}>
                      <View
                        style={[
                          styles.timelineDot,
                          stepStatus === 'done' && styles.timelineDotDone,
                          stepStatus === 'current' && styles.timelineDotCurrent,
                          stepStatus === 'upcoming' && styles.timelineDotUpcoming,
                        ]}
                      >
                        <Text style={styles.timelineDotIcon}>
                          {stepStatus === 'done' ? '✓' : step.icon}
                        </Text>
                      </View>
                      {index < TIMELINE_STEPS.length - 1 && (
                        <View
                          style={[
                            styles.timelineConnector,
                            stepStatus === 'done' && styles.timelineConnectorDone,
                          ]}
                        />
                      )}
                    </View>
                    <View style={styles.timelineContent}>
                      <Text
                        style={[
                          styles.timelineLabel,
                          stepStatus === 'current' && styles.timelineLabelCurrent,
                          stepStatus === 'upcoming' && styles.timelineLabelUpcoming,
                        ]}
                      >
                        {step.label}
                      </Text>
                      {stepStatus === 'current' && (
                        <Text style={styles.timelineCurrentTag}>Saat ini</Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Cancelled notice */}
        {isCancelled && (
          <View style={[styles.card, { backgroundColor: Colors.dangerBg, borderColor: '#FECACA' }]}>
            <View style={styles.cancelledRow}>
              <Text style={styles.cancelledIcon}>❌</Text>
              <View>
                <Text style={styles.cancelledTitle}>Order Dibatalkan</Text>
                <Text style={styles.cancelledSubtitle}>Order ini telah dibatalkan oleh customer.</Text>
              </View>
            </View>
          </View>
        )}

        {/* Completed notice */}
        {isCompleted && (
          <View style={[styles.card, { backgroundColor: Colors.primaryBg, borderColor: Colors.primaryLight }]}>
            <View style={styles.completedRow}>
              <Text style={styles.completedIcon}>🎉</Text>
              <View>
                <Text style={styles.completedTitle}>Perjalanan Selesai!</Text>
                <Text style={styles.completedSubtitle}>Terima kasih sudah mengantarkan penumpang.</Text>
              </View>
            </View>
          </View>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Bottom Action Button */}
      {action && !isCompleted && !isCancelled && (
        <View style={styles.bottomAction}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: action.color }]}
            onPress={handleUpdateStatus}
            disabled={updating}
            activeOpacity={0.85}
          >
            {updating ? (
              <ActivityIndicator color={Colors.textOnPrimary} />
            ) : (
              <>
                <Text style={styles.actionBtnIcon}>{action.icon}</Text>
                <Text style={styles.actionBtnText}>{action.label}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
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
  errorIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: Colors.text,
    fontWeight: '600',
  },
  backButton: {
    marginTop: 16,
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 12,
  },
  backButtonText: {
    color: Colors.textOnPrimary,
    fontWeight: '600',
  },

  // ─── Header ─────────────────────
  header: {
    backgroundColor: Colors.surface,
    paddingTop: 52,
    paddingBottom: 16,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    shadowColor: Colors.shadow,
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 3,
  },
  headerBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerBackIcon: {
    fontSize: 20,
    color: Colors.text,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },

  // ─── Scroll Content ─────────────
  scrollContent: {
    flex: 1,
    padding: 20,
  },

  // ─── Card ───────────────────────
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 1,
  },
  cardLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 1,
    marginBottom: 14,
  },

  // ─── Customer ───────────────────
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  customerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.primaryBg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.primaryLight,
  },
  customerAvatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.primary,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  rideDate: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },

  // ─── Route ──────────────────────
  routeSection: {
    flexDirection: 'row',
    gap: 14,
  },
  routeDots: {
    alignItems: 'center',
    paddingTop: 4,
    width: 16,
  },
  routeDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  routeLine: {
    width: 2,
    flex: 1,
    backgroundColor: Colors.border,
    marginVertical: 4,
    minHeight: 24,
  },
  routeTexts: {
    flex: 1,
    gap: 16,
  },
  routeBlock: {
    gap: 4,
  },
  routeBlockLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  routeBlockAddress: {
    fontSize: 14,
    color: Colors.text,
    lineHeight: 20,
  },

  // ─── Info Grid ──────────────────
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 4,
  },
  infoItem: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  infoIcon: {
    fontSize: 20,
  },
  infoItemLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  infoItemValue: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  notesBox: {
    backgroundColor: Colors.warningBg,
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
    gap: 4,
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.warning,
  },
  notesText: {
    fontSize: 13,
    color: Colors.text,
    lineHeight: 19,
  },

  // ─── Timeline ───────────────────
  timeline: {
    gap: 0,
  },
  timelineStep: {
    flexDirection: 'row',
    gap: 14,
  },
  timelineLeft: {
    alignItems: 'center',
    width: 36,
  },
  timelineDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timelineDotDone: {
    backgroundColor: Colors.primary,
  },
  timelineDotCurrent: {
    backgroundColor: Colors.primaryBg,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  timelineDotUpcoming: {
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  timelineDotIcon: {
    fontSize: 14,
  },
  timelineConnector: {
    width: 2,
    height: 24,
    backgroundColor: Colors.border,
  },
  timelineConnectorDone: {
    backgroundColor: Colors.primary,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 20,
    justifyContent: 'center',
  },
  timelineLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  timelineLabelCurrent: {
    fontWeight: '700',
    color: Colors.primary,
  },
  timelineLabelUpcoming: {
    color: Colors.textMuted,
  },
  timelineCurrentTag: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },

  // ─── Cancelled / Completed ──────
  cancelledRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  cancelledIcon: {
    fontSize: 28,
  },
  cancelledTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.danger,
  },
  cancelledSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  completedRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  completedIcon: {
    fontSize: 28,
  },
  completedTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  completedSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },

  // ─── Bottom Action ──────────────
  bottomAction: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    paddingBottom: 32,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    shadowColor: Colors.shadow,
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 12,
    elevation: 8,
  },
  actionBtn: {
    height: 56,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    elevation: 6,
  },
  actionBtnIcon: {
    fontSize: 20,
  },
  actionBtnText: {
    color: Colors.textOnPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
});
