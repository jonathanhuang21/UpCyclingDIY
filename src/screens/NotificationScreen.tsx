
import React, { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import { getUserActivities } from '../services/activitiesService';
import type { UserActivity } from '../services/activitiesService';

interface NotificationScreenProps {
  onBack: () => void;
}

// ======================================
// ICON AKTIVITAS
// ======================================

const getActivityIcon = (
  type: string
): keyof typeof Ionicons.glyphMap => {
  switch (type) {
    case 'project_viewed':
      return 'book-outline';

    case 'project_started':
      return 'play-circle-outline';

    case 'project_completed':
      return 'checkmark-circle-outline';

    case 'favorite_added':
      return 'heart';

    case 'favorite_removed':
      return 'heart-dislike-outline';

    default:
      return 'time-outline';
  }
};

// ======================================
// WARNA AKTIVITAS
// ======================================

const getActivityColor = (type: string): string => {
  switch (type) {
    case 'project_viewed':
      return '#6B8A5E';

    case 'project_started':
      return '#3979B9';

    case 'project_completed':
      return '#2D7A3A';

    case 'favorite_added':
      return '#D85B75';

    case 'favorite_removed':
      return '#8A8A8A';

    default:
      return '#6B8A5E';
  }
};

// ======================================
// FORMAT WAKTU
// ======================================

const formatActivityTime = (value: string): string => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Waktu tidak tersedia';
  }

  const now = new Date();

  const difference = Math.max(
    0,
    now.getTime() - date.getTime()
  );

  const minute = 60 * 1000;
  const hour = 60 * minute;

  if (difference < minute) {
    return 'Baru saja';
  }

  if (difference < hour) {
    return `${Math.floor(difference / minute)} menit lalu`;
  }

  const time = date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (date.toDateString() === now.toDateString()) {
    return `Hari ini, ${time}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (date.toDateString() === yesterday.toDateString()) {
    return `Kemarin, ${time}`;
  }

  const dateLabel = date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return `${dateLabel} • ${time}`;
};

// ======================================
// NOTIFICATION SCREEN
// ======================================

export default function NotificationScreen({
  onBack,
}: NotificationScreenProps) {

  const [activities, setActivities] = useState<UserActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // ======================================
  // LOAD ACTIVITIES
  // ======================================

  const loadActivities = useCallback(async (refresh = false) => {

    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {

      const result = await getUserActivities();

      if (result.error) {
        throw result.error;
      }

      setActivities(result.data);
      setErrorMessage('');

    } catch (error: any) {

      console.log(
        'Gagal mengambil aktivitas:',
        error?.message ?? error
      );

      setErrorMessage(
        'Riwayat aktivitas gagal dimuat. Silakan coba kembali.'
      );

    } finally {

      setLoading(false);
      setRefreshing(false);

    }

  }, []);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  // ======================================
  // RENDER ACTIVITY CARD
  // ======================================

  const renderActivity = ({
    item,
  }: {
    item: UserActivity;
  }) => {

    const color = getActivityColor(item.activity_type);

    return (
      <View style={styles.activityCard}>

        {/* Icon */}
        <View
          style={[
            styles.activityIcon,
            { backgroundColor: `${color}18` },
          ]}
        >
          <Ionicons
            name={getActivityIcon(item.activity_type)}
            size={22}
            color={color}
          />
        </View>

        {/* Activity Information */}
        <View style={styles.activityContent}>

          <Text style={styles.activityTitle}>
            {item.title}
          </Text>

          <Text style={styles.activityDescription}>
            {item.description}
          </Text>

          <View style={styles.timeContainer}>
            <Ionicons
              name="time-outline"
              size={12}
              color="#94A28E"
            />

            <Text style={styles.activityTime}>
              {formatActivityTime(item.created_at)}
            </Text>
          </View>

        </View>

      </View>
    );
  };

  // ======================================
  // MAIN RENDER
  // ======================================

  return (
    <View style={styles.container}>

      {/* HEADER */}
      <View style={styles.header}>

        <TouchableOpacity
          style={styles.backButton}
          onPress={onBack}
          activeOpacity={0.8}
        >
          <Ionicons
            name="arrow-back"
            size={21}
            color="#1A3C1A"
          />
        </TouchableOpacity>

        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>
            Notifikasi
          </Text>

          <Text style={styles.headerSubtitle}>
            Riwayat aktivitas akun kamu
          </Text>
        </View>

        <View style={styles.headerRight} />

      </View>

      {/* SECTION TITLE */}
      <View style={styles.sectionHeader}>

        <View>
          <Text style={styles.sectionTitle}>
            Aktivitas Terbaru
          </Text>

          <Text style={styles.sectionSubtitle}>
            Semua kegiatan yang kamu lakukan
          </Text>
        </View>

        <View style={styles.countBadge}>
          <Text style={styles.countText}>
            {activities.length}
          </Text>
        </View>

      </View>

      {/* LOADING */}
      {loading ? (

        <View style={styles.centerState}>

          <ActivityIndicator
            size="large"
            color="#2D7A3A"
          />

          <Text style={styles.stateText}>
            Memuat aktivitas...
          </Text>

        </View>

      ) : errorMessage ? (

        /* ERROR STATE */
        <View style={styles.centerState}>

          <Ionicons
            name="cloud-offline-outline"
            size={48}
            color="#A1B49A"
          />

          <Text style={styles.emptyTitle}>
            Gagal Memuat Aktivitas
          </Text>

          <Text style={styles.emptyDescription}>
            {errorMessage}
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => loadActivities()}
          >
            <Text style={styles.retryText}>
              Coba Lagi
            </Text>
          </TouchableOpacity>

        </View>

      ) : activities.length === 0 ? (

        /* EMPTY STATE */
        <View style={styles.centerState}>

          <View style={styles.emptyIconContainer}>
            <Ionicons
              name="notifications-off-outline"
              size={42}
              color="#8EAD82"
            />
          </View>

          <Text style={styles.emptyTitle}>
            Belum Ada Aktivitas
          </Text>

          <Text style={styles.emptyDescription}>
            Aktivitas yang kamu lakukan di aplikasi
            akan muncul di halaman ini.
          </Text>

        </View>

      ) : (

        /* ACTIVITY LIST */
        <FlatList
          data={activities}
          keyExtractor={(item) => item.id}
          renderItem={renderActivity}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadActivities(true)}
              tintColor="#2D7A3A"
              colors={['#2D7A3A']}
            />
          }
        />

      )}

    </View>
  );
}

// ======================================
// STYLES
// ======================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#F3F9F1',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 22,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },

  headerText: {
    flex: 1,
    alignItems: 'center',
  },

  headerTitle: {
    color: '#1A3C1A',
    fontSize: 20,
    fontWeight: '800',
  },

  headerSubtitle: {
    color: '#6D8765',
    fontSize: 12,
    marginTop: 3,
  },

  headerRight: {
    width: 42,
  },

  // Section
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 15,
  },

  sectionTitle: {
    color: '#1A3C1A',
    fontSize: 16,
    fontWeight: '800',
  },

  sectionSubtitle: {
    color: '#879780',
    fontSize: 11,
    marginTop: 4,
  },

  countBadge: {
    minWidth: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#DCEFD7',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },

  countText: {
    color: '#2D7A3A',
    fontSize: 12,
    fontWeight: '800',
  },

  // Activity List
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 30,
  },

  activityCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    marginBottom: 11,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8F0E4',
  },

  activityIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  activityContent: {
    flex: 1,
  },

  activityTitle: {
    color: '#203D20',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 5,
  },

  activityDescription: {
    color: '#64735F',
    fontSize: 12,
    lineHeight: 19,
  },

  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 9,
    gap: 5,
  },

  activityTime: {
    color: '#94A28E',
    fontSize: 10,
  },

  // Loading / Empty / Error
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 34,
    paddingBottom: 60,
  },

  stateText: {
    color: '#77906E',
    fontSize: 12,
    marginTop: 12,
  },

  emptyIconContainer: {
    width: 90,
    height: 90,
    backgroundColor: '#FFFFFF',
    borderRadius: 45,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },

  emptyTitle: {
    color: '#234423',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 12,
  },

  emptyDescription: {
    color: '#74866D',
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
  },

  retryButton: {
    backgroundColor: '#2D7A3A',
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 22,
    marginTop: 18,
  },

  retryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

});
