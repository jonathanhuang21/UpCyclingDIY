import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../services/supabase';
import { getUserCreations, UserCreation } from '../services/creationsService';
import { loadUserFavorites, saveUserFavorites } from '../services/favoritesService';
import { calculateExpSummary } from '../services/expService';

interface ProfileScreenProps {
  onBack?: () => void;
  onLogoutSuccess?: () => void;
}

interface AchievementItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  progressText: string;
}

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const MENU_ITEMS = [
  { icon: 'person-outline', label: 'Edit Profil', color: '#2D7A3A' },
  { icon: 'key-outline', label: 'Ubah Kata Sandi', color: '#1B5E20' },
  { icon: 'trophy-outline', label: 'Pencapaian Saya', color: '#F59E0B' },
  { icon: 'heart-outline', label: 'Favorit Saya', color: '#EF4444' },
  { icon: 'settings-outline', label: 'Pengaturan', color: '#6B7280' },
  { icon: 'help-circle-outline', label: 'Bantuan & FAQ', color: '#3B82F6' },
  { icon: 'information-circle-outline', label: 'Tentang Aplikasi', color: '#8B5CF6' },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-exp',
    question: 'Bagaimana cara mendapatkan XP dan naik level?',
    answer:
      'Setiap kali Anda menyelesaikan proyek kreasi daur ulang, XP akan ditambahkan ke akun Anda. Setiap kelipatan 100 XP akan menaikkan level serta gelar kreator Anda.',
  },
  {
    id: 'faq-badge',
    question: 'Bagaimana cara membuka lencana di Pencapaian Saya?',
    answer:
      'Lencana terbuka otomatis berdasarkan progres kreasi selesai, total XP terkumpul, dan jumlah kategori bahan berbeda yang sudah Anda buat.',
  },
  {
    id: 'faq-data',
    question: 'Apakah kreasi dan favorit tersimpan per akun?',
    answer:
      'Ya, kreasi tersimpan terhubung dengan akun aktif Anda, sementara daftar favorit juga dikelola sesuai sesi akun yang sedang digunakan.',
  },
  {
    id: 'faq-profile',
    question: 'Bagaimana cara mengganti nama, username, avatar, atau sandi?',
    answer:
      'Pilih "Edit Profil" untuk mengubah avatar, nama lengkap, dan username, atau pilih "Ubah Kata Sandi" untuk memperbarui kata sandi akun.',
  },
];

const AVATAR_OPTIONS = ['👨🏽‍🦱', '👩🏻‍🎨', '🧑🏼‍🌱', '🧔🏾‍♂️', '👩🏽‍🌾', '♻️'];

const ERROR_RED = '#DC2626';
const ERROR_BG = '#FEF2F2';

const resolveUserName = (user: any): string => {
  return (
    user?.user_metadata?.display_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.user_metadata?.username ||
    user?.email?.split('@')[0] ||
    'Kreator'
  );
};

const resolveUserHandle = (user: any, displayName: string): string => {
  const rawHandle =
    user?.user_metadata?.username ||
    user?.user_metadata?.handle ||
    user?.email?.split('@')[0] ||
    displayName;

  const cleanHandle = String(rawHandle)
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/\s+/g, '_');

  return `@${cleanHandle || 'kreator'}`;
};

const sanitizeUsername = (raw: string): string => {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_');
};

export default function ProfileScreen({ onBack, onLogoutSuccess }: ProfileScreenProps) {
  const [userName, setUserName] = useState<string>('Kreator');
  const [userHandle, setUserHandle] = useState<string>('@kreator');
  const [userEmail, setUserEmail] = useState<string>('-');
  const [avatarEmoji, setAvatarEmoji] = useState<string>('👨🏽‍🦱');
  const [creations, setCreations] = useState<UserCreation[]>([]);
  const [loadingCreations, setLoadingCreations] = useState<boolean>(true);

  // State untuk modal edit profil
  const [editProfileModalVisible, setEditProfileModalVisible] = useState<boolean>(false);
  const [editName, setEditName] = useState<string>('');
  const [editUsername, setEditUsername] = useState<string>('');
  const [editAvatar, setEditAvatar] = useState<string>('👨🏽‍🦱');
  const [nameError, setNameError] = useState<string>('');
  const [usernameError, setUsernameError] = useState<string>('');
  const [updatingProfile, setUpdatingProfile] = useState<boolean>(false);

  // State untuk modal ubah kata sandi
  const [passwordModalVisible, setPasswordModalVisible] = useState<boolean>(false);
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [updatingPassword, setUpdatingPassword] = useState<boolean>(false);

  // State untuk modal pencapaian saya
  const [achievementsModalVisible, setAchievementsModalVisible] = useState<boolean>(false);

  // State untuk modal pengaturan
  const [settingsModalVisible, setSettingsModalVisible] = useState<boolean>(false);
  const [activityNotifications, setActivityNotifications] = useState<boolean>(true);
  const [dailyReminder, setDailyReminder] = useState<boolean>(false);

  // State untuk modal bantuan & FAQ
  const [faqModalVisible, setFaqModalVisible] = useState<boolean>(false);
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  // State untuk modal tentang aplikasi
  const [aboutModalVisible, setAboutModalVisible] = useState<boolean>(false);

  // State untuk modal favorit
  const [favoritesModalVisible, setFavoritesModalVisible] = useState<boolean>(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  const loadCreations = async () => {
    setLoadingCreations(true);
    const { data, error } = await getUserCreations();
    if (!error) {
      setCreations(data);
    }
    setLoadingCreations(false);
  };

  const loadFavoritesList = async () => {
    const ids = await loadUserFavorites();
    setFavoriteIds(ids);
  };

  useEffect(() => {
    let isMounted = true;

    const applyUserData = (user: any) => {
      if (!isMounted) return;
      if (user) {
        const name = resolveUserName(user);
        setUserName(name);
        setUserHandle(resolveUserHandle(user, name));
        setUserEmail(user?.email || '-');
        if (user?.user_metadata?.avatar_emoji) {
          setAvatarEmoji(user.user_metadata.avatar_emoji);
        }
      } else {
        setUserName('Kreator');
        setUserHandle('@kreator');
        setUserEmail('-');
        setAvatarEmoji('👨🏽‍🦱');
      }
    };

    const loadCurrentUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      applyUserData(user);
      if (isMounted) {
        await loadCreations();
        await loadFavoritesList();
      }
    };

    loadCurrentUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      applyUserData(session?.user ?? null);
      if (isMounted) {
        loadCreations();
        loadFavoritesList();
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const {
    totalCreations,
    totalExp,
    currentLevel,
    levelTitle,
    nextLevelExp,
    progressPercent,
  } = calculateExpSummary(creations);

  const achievements: AchievementItem[] = useMemo(() => {
    const uniqueCategories = new Set(
      creations
        .map((c) => (c.category_name || '').trim().toLowerCase())
        .filter(Boolean)
    ).size;

    return [
      {
        id: 'first-step',
        title: 'Langkah Pertama',
        description: 'Selesaikan 1 proyek kreasi daur ulang pertama.',
        icon: '🌱',
        unlocked: totalCreations >= 1,
        progressText: `${Math.min(totalCreations, 1)}/1 kreasi`,
      },
      {
        id: 'starter-xp',
        title: 'Kreator Pemula',
        description: 'Kumpulkan minimal 50 XP dari proyek selesai.',
        icon: '⭐',
        unlocked: totalExp >= 50,
        progressText: `${Math.min(totalExp, 50)}/50 XP`,
      },
      {
        id: 'material-explorer',
        title: 'Penjelajah Material',
        description: 'Buat kreasi dari minimal 2 kategori bahan berbeda.',
        icon: '🧭',
        unlocked: uniqueCategories >= 2,
        progressText: `${Math.min(uniqueCategories, 2)}/2 kategori`,
      },
      {
        id: 'eco-warrior',
        title: 'Pejuang Daur Ulang',
        description: 'Selesaikan 3 proyek kreasi ramah lingkungan.',
        icon: '♻️',
        unlocked: totalCreations >= 3,
        progressText: `${Math.min(totalCreations, 3)}/3 kreasi`,
      },
      {
        id: 'xp-collector',
        title: 'Kolektor XP',
        description: 'Kumpulkan total 150 XP untuk naik tingkat.',
        icon: '🏅',
        unlocked: totalExp >= 150,
        progressText: `${Math.min(totalExp, 150)}/150 XP`,
      },
      {
        id: 'upcycle-master',
        title: 'Master Kreasi',
        description: 'Selesaikan 5 proyek kreasi upcycling.',
        icon: '👑',
        unlocked: totalCreations >= 5,
        progressText: `${Math.min(totalCreations, 5)}/5 kreasi`,
      },
    ];
  }, [creations, totalCreations, totalExp]);

  const unlockedBadgeCount = useMemo(
    () => achievements.filter((item) => item.unlocked).length,
    [achievements]
  );

  const nextLockedAchievement = useMemo(
    () => achievements.find((item) => !item.unlocked) || null,
    [achievements]
  );

  const openEditProfileModal = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const currentFullName =
      user?.user_metadata?.full_name ||
      user?.user_metadata?.display_name ||
      userName;
    const currentCleanUsername = sanitizeUsername(
      user?.user_metadata?.username || userHandle.replace(/^@/, '')
    );
    const currentAvatar = user?.user_metadata?.avatar_emoji || avatarEmoji;

    setEditName(currentFullName);
    setEditUsername(currentCleanUsername);
    setEditAvatar(currentAvatar);
    setNameError('');
    setUsernameError('');
    setEditProfileModalVisible(true);
  };

  const closeEditProfileModal = () => {
    if (updatingProfile) return;
    setNameError('');
    setUsernameError('');
    setEditProfileModalVisible(false);
  };

  const handleSaveProfile = async () => {
    const trimmedName = editName.trim();
    const cleanedUsername = sanitizeUsername(editUsername);

    let nextNameError = '';
    let nextUsernameError = '';

    if (!trimmedName) {
      nextNameError = 'Nama lengkap harus diisi!';
    }

    if (!cleanedUsername) {
      nextUsernameError = 'Username harus diisi!';
    } else if (cleanedUsername.length < 3) {
      nextUsernameError = 'Username minimal 3 karakter!';
    }

    setNameError(nextNameError);
    setUsernameError(nextUsernameError);

    if (nextNameError || nextUsernameError) {
      return;
    }

    setUpdatingProfile(true);
    try {
      const { data, error } = await supabase.auth.updateUser({
        data: {
          full_name: trimmedName,
          display_name: trimmedName,
          username: cleanedUsername,
          avatar_emoji: editAvatar,
        },
      });

      if (error) {
        Alert.alert('Gagal Menyimpan Profil', error.message);
        return;
      }

      if (data?.user) {
        setUserName(resolveUserName(data.user));
        setUserHandle(resolveUserHandle(data.user, trimmedName));
        setAvatarEmoji(editAvatar);
      } else {
        setUserName(trimmedName);
        setUserHandle(`@${cleanedUsername}`);
        setAvatarEmoji(editAvatar);
      }

      setEditProfileModalVisible(false);
      Alert.alert('Berhasil', 'Profil Anda telah diperbarui.');
    } catch (err: any) {
      Alert.alert('Terjadi Kesalahan', err?.message || 'Gagal memperbarui profil.');
    } finally {
      setUpdatingProfile(false);
    }
  };

  const openPasswordModal = () => {
    setNewPassword('');
    setConfirmPassword('');
    setPasswordModalVisible(true);
  };

  const closePasswordModal = () => {
    if (updatingPassword) return;
    setNewPassword('');
    setConfirmPassword('');
    setPasswordModalVisible(false);
  };

  const handleUpdatePassword = async () => {
    if (newPassword.length < 6) {
      Alert.alert('Peringatan', 'Kata sandi baru minimal 6 karakter!');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Peringatan', 'Konfirmasi kata sandi tidak sama!');
      return;
    }

    setUpdatingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        Alert.alert('Gagal Mengubah Sandi', error.message);
        return;
      }

      setNewPassword('');
      setConfirmPassword('');
      setPasswordModalVisible(false);
      Alert.alert('Berhasil', 'Kata sandi Anda telah diperbarui.');
    } catch (err: any) {
      Alert.alert('Terjadi Kesalahan', err?.message || 'Gagal memperbarui kata sandi.');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleOpenFavorites = async () => {
    await loadFavoritesList();
    setFavoritesModalVisible(true);
  };

  const handleRemoveFavoriteId = async (targetId: string) => {
    const updated = favoriteIds.filter((id) => id !== targetId);
    setFavoriteIds(updated);
    await saveUserFavorites(updated);
  };

  const handleMenuPress = (label: string) => {
    if (label === 'Edit Profil') {
      openEditProfileModal();
    } else if (label === 'Ubah Kata Sandi') {
      openPasswordModal();
    } else if (label === 'Pencapaian Saya') {
      setAchievementsModalVisible(true);
    } else if (label === 'Favorit Saya') {
      handleOpenFavorites();
    } else if (label === 'Pengaturan') {
      setSettingsModalVisible(true);
    } else if (label === 'Bantuan & FAQ') {
      setExpandedFaqId(FAQ_ITEMS[0].id);
      setFaqModalVisible(true);
    } else if (label === 'Tentang Aplikasi') {
      setAboutModalVisible(true);
    }
  };

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Gagal melakukan logout:', error.message);
        return;
      }

      if (onLogoutSuccess) {
        onLogoutSuccess();
      }
    } catch (err) {
      console.error('Terjadi kesalahan saat logout:', err);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header with back button */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="arrow-back" size={22} color="#1A3C1A" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Profil</Text>
        <View style={styles.topBarRight} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarWrapper}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarEmoji}>{avatarEmoji}</Text>
            </View>
          </View>
          <Text style={styles.userName} numberOfLines={1}>
            {userName}
          </Text>
          <Text style={styles.userHandle} numberOfLines={1}>
            {userHandle}
          </Text>

          {/* Stats row */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{totalExp}</Text>
              <Text style={styles.statLabel}>XP</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{totalCreations}</Text>
              <Text style={styles.statLabel}>Kreasi</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{unlockedBadgeCount}</Text>
              <Text style={styles.statLabel}>Badge</Text>
            </View>
          </View>
        </View>

        {/* XP Progress */}
        <View style={styles.xpCard}>
          <View style={styles.xpHeader}>
            <View style={styles.xpTitleRow}>
              <Ionicons name="star" size={16} color="#FFB800" />
              <Text style={styles.xpTitle}>Progress XP</Text>
            </View>
            <Text style={styles.xpLevel}>
              Level {currentLevel} • {levelTitle}
            </Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
          </View>
          <Text style={styles.xpCaption}>
            {totalExp} / {nextLevelExp} XP menuju Level {currentLevel + 1}
          </Text>
        </View>

        {/* Saved Creations from Supabase */}
        <View style={styles.creationsCard}>
          <View style={styles.creationsHeader}>
            <Text style={styles.creationsTitle}>Kreasi Tersimpan</Text>
            <Text style={styles.creationsCount}>{totalCreations} proyek</Text>
          </View>

          {loadingCreations ? (
            <ActivityIndicator size="small" color="#2D7A3A" style={{ paddingVertical: 12 }} />
          ) : creations.length === 0 ? (
            <Text style={styles.emptyCreationsText}>
              Belum ada kreasi yang tersimpan untuk akun ini.
            </Text>
          ) : (
            creations.map((item, idx) => (
              <View
                key={item.id}
                style={[
                  styles.creationRow,
                  idx < creations.length - 1 && styles.creationRowBorder,
                ]}
              >
                <View style={styles.creationBadge}>
                  <Ionicons name="checkmark-circle" size={18} color="#2D7A3A" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.creationName} numberOfLines={1}>
                    {item.project_title}
                  </Text>
                  <Text style={styles.creationSub}>
                    {item.category_name ? `${item.category_name} • ` : ''}+{item.exp_earned} XP
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Menu List */}
        <View style={styles.menuCard}>
          {MENU_ITEMS.map((item, index) => (
            <TouchableOpacity
              key={item.label}
              style={[
                styles.menuItem,
                index < MENU_ITEMS.length - 1 && styles.menuItemBorder,
              ]}
              onPress={() => handleMenuPress(item.label)}
              activeOpacity={0.75}
            >
              <View style={[styles.menuIconContainer, { backgroundColor: item.color + '20' }]}>
                <Ionicons name={item.icon as any} size={20} color={item.color} />
              </View>
              <Text style={styles.menuLabel}>{item.label}</Text>
              {item.label === 'Pencapaian Saya' && (
                <View style={styles.badgeCountPill}>
                  <Text style={styles.badgeCountPillText}>
                    {unlockedBadgeCount}/{achievements.length}
                  </Text>
                </View>
              )}
              {item.label === 'Favorit Saya' && favoriteIds.length > 0 && (
                <View style={styles.favCountBadge}>
                  <Text style={styles.favCountText}>{favoriteIds.length}</Text>
                </View>
              )}
              <Ionicons name="chevron-forward" size={18} color="#CCC" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Logout Button */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <Ionicons name="log-out-outline" size={20} color="#EF4444" />
          <Text style={styles.logoutText}>Keluar</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal Tentang Aplikasi */}
      <Modal
        visible={aboutModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAboutModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.aboutBadgeIcon}>
              <Text style={{ fontSize: 26 }}>♻️</Text>
            </View>
            <Text style={[styles.modalTitle, { textAlign: 'center' }]}>Tentang Aplikasi</Text>
            <Text style={[styles.modalSubtitle, { textAlign: 'center' }]}>
              Platform eksplorasi kreasi upcycling dan daur ulang berbasis progres XP.
            </Text>

            <View style={styles.aboutInfoBox}>
              <View style={styles.aboutInfoRow}>
                <Text style={styles.aboutInfoLabel}>Versi Aplikasi</Text>
                <Text style={styles.aboutInfoValue}>v1.0.0</Text>
              </View>
              <View style={styles.aboutInfoRow}>
                <Text style={styles.aboutInfoLabel}>Framework</Text>
                <Text style={styles.aboutInfoValue}>React Native • Expo</Text>
              </View>
              <View style={[styles.aboutInfoRow, { marginBottom: 0 }]}>
                <Text style={styles.aboutInfoLabel}>Fokus Utama</Text>
                <Text style={styles.aboutInfoValue}>Kreasi & Daur Ulang</Text>
              </View>
            </View>

            <Text style={styles.aboutFooterNote}>
              Ubah bahan bekas menjadi karya bermanfaat sambil memantau kreasi tersimpan, XP, level, dan lencana pencapaian Anda.
            </Text>

            <TouchableOpacity
              style={[styles.modalSaveBtn, { marginTop: 14, flex: 0 }]}
              onPress={() => setAboutModalVisible(false)}
            >
              <Text style={styles.modalSaveText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Bantuan & FAQ */}
      <Modal
        visible={faqModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFaqModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Bantuan & FAQ</Text>
            <Text style={styles.modalSubtitle}>
              Jawaban singkat seputar XP, badge, kreasi, dan pengelolaan akun.
            </Text>

            <ScrollView style={{ maxHeight: 330 }} showsVerticalScrollIndicator={false}>
              {FAQ_ITEMS.map((faq, idx) => {
                const isExpanded = expandedFaqId === faq.id;
                return (
                  <View
                    key={faq.id}
                    style={[
                      styles.faqCard,
                      idx < FAQ_ITEMS.length - 1 && { marginBottom: 10 },
                    ]}
                  >
                    <TouchableOpacity
                      style={styles.faqQuestionRow}
                      onPress={() =>
                        setExpandedFaqId((prev) => (prev === faq.id ? null : faq.id))
                      }
                      activeOpacity={0.75}
                    >
                      <Text style={styles.faqQuestionText}>{faq.question}</Text>
                      <Ionicons
                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                        size={18}
                        color="#2D7A3A"
                      />
                    </TouchableOpacity>
                    {isExpanded && <Text style={styles.faqAnswerText}>{faq.answer}</Text>}
                  </View>
                );
              })}
            </ScrollView>

            <TouchableOpacity
              style={[styles.modalSaveBtn, { marginTop: 14, flex: 0 }]}
              onPress={() => setFaqModalVisible(false)}
            >
              <Text style={styles.modalSaveText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Pengaturan */}
      <Modal
        visible={settingsModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSettingsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Pengaturan</Text>
            <Text style={styles.modalSubtitle}>
              Atur preferensi notifikasi dan informasi akun Anda.
            </Text>

            <View style={styles.settingSwitchRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.settingItemTitle}>Notifikasi Aktivitas</Text>
                <Text style={styles.settingItemDesc}>
                  Info badge baru, level XP, dan tantangan mingguan.
                </Text>
              </View>
              <Switch
                value={activityNotifications}
                onValueChange={setActivityNotifications}
                trackColor={{ false: '#D1D5DB', true: '#A7F3D0' }}
                thumbColor={activityNotifications ? '#2D7A3A' : '#F9FAFB'}
              />
            </View>

            <View style={styles.settingSwitchRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.settingItemTitle}>Pengingat Kreasi Harian</Text>
                <Text style={styles.settingItemDesc}>
                  Pengingat santai untuk mencoba proyek upcycling.
                </Text>
              </View>
              <Switch
                value={dailyReminder}
                onValueChange={setDailyReminder}
                trackColor={{ false: '#D1D5DB', true: '#A7F3D0' }}
                thumbColor={dailyReminder ? '#2D7A3A' : '#F9FAFB'}
              />
            </View>

            <View style={styles.settingAccountBox}>
              <Text style={styles.settingAccountLabel}>Email Akun Aktif</Text>
              <Text style={styles.settingAccountValue} numberOfLines={1}>
                {userEmail}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.settingActionRow}
              onPress={() => {
                setSettingsModalVisible(false);
                openPasswordModal();
              }}
            >
              <Ionicons name="key-outline" size={18} color="#1B5E20" />
              <Text style={styles.settingActionText}>Ubah Kata Sandi</Text>
              <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalSaveBtn, { marginTop: 14, flex: 0 }]}
              onPress={() => setSettingsModalVisible(false)}
            >
              <Text style={styles.modalSaveText}>Selesai</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Pencapaian Saya */}
      <Modal
        visible={achievementsModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAchievementsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.achievementHeaderRow}>
              <Text style={[styles.modalTitle, { marginBottom: 0 }]}>Pencapaian Saya</Text>
              <View style={styles.achievementCounterPill}>
                <Ionicons name="trophy" size={13} color="#D97706" />
                <Text style={styles.achievementCounterText}>
                  {unlockedBadgeCount}/{achievements.length} Badge
                </Text>
              </View>
            </View>

            <Text style={styles.modalSubtitle}>
              {nextLockedAchievement
                ? `Target berikutnya: "${nextLockedAchievement.title}" (${nextLockedAchievement.progressText}).`
                : 'Semua lencana daur ulang berhasil Anda buka!'}
            </Text>

            <ScrollView style={{ maxHeight: 330 }} showsVerticalScrollIndicator={false}>
              {achievements.map((badge, idx) => (
                <View
                  key={badge.id}
                  style={[
                    styles.achievementRow,
                    !badge.unlocked && styles.achievementRowLocked,
                    idx < achievements.length - 1 && { marginBottom: 10 },
                  ]}
                >
                  <View
                    style={[
                      styles.achievementIconBox,
                      badge.unlocked
                        ? styles.achievementIconUnlocked
                        : styles.achievementIconLocked,
                    ]}
                  >
                    <Text style={styles.achievementEmoji}>
                      {badge.unlocked ? badge.icon : '🔒'}
                    </Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <View style={styles.achievementTitleRow}>
                      <Text
                        style={[
                          styles.achievementName,
                          !badge.unlocked && styles.achievementNameLocked,
                        ]}
                        numberOfLines={1}
                      >
                        {badge.title}
                      </Text>
                      <View
                        style={[
                          styles.statusTag,
                          badge.unlocked ? styles.statusTagUnlocked : styles.statusTagLocked,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusTagText,
                            badge.unlocked
                              ? styles.statusTagTextUnlocked
                              : styles.statusTagTextLocked,
                          ]}
                        >
                          {badge.unlocked ? 'Terbuka' : badge.progressText}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.achievementDesc}>{badge.description}</Text>
                  </View>
                </View>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={[styles.modalSaveBtn, { marginTop: 14, flex: 0 }]}
              onPress={() => setAchievementsModalVisible(false)}
            >
              <Text style={styles.modalSaveText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Edit Profil */}
      <Modal
        visible={editProfileModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeEditProfileModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Profil</Text>
            <Text style={styles.modalSubtitle}>
              Perbarui avatar, nama lengkap, dan username akun Anda.
            </Text>

            <View style={styles.avatarPickerRow}>
              {AVATAR_OPTIONS.map((emoji) => {
                const selected = editAvatar === emoji;
                return (
                  <TouchableOpacity
                    key={emoji}
                    style={[styles.avatarOptionBtn, selected && styles.avatarOptionSelected]}
                    onPress={() => setEditAvatar(emoji)}
                    disabled={updatingProfile}
                  >
                    <Text style={styles.avatarOptionEmoji}>{emoji}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalLabel}>Nama Lengkap</Text>
              <TextInput
                style={[styles.modalInput, nameError ? styles.inputError : null]}
                placeholder="Masukkan nama lengkap"
                placeholderTextColor="#9CA3AF"
                value={editName}
                onChangeText={(text) => {
                  setEditName(text);
                  if (nameError) setNameError('');
                }}
              />
              {nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalLabel}>Username</Text>
              <TextInput
                style={[styles.modalInput, usernameError ? styles.inputError : null]}
                placeholder="cth: budi_kreasi"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                autoCorrect={false}
                value={editUsername}
                onChangeText={(text) => {
                  setEditUsername(text);
                  if (usernameError) setUsernameError('');
                }}
              />
              {usernameError ? <Text style={styles.errorText}>{usernameError}</Text> : null}
            </View>

            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, updatingProfile && styles.disabledBtn]}
                onPress={closeEditProfileModal}
                disabled={updatingProfile}
              >
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalSaveBtn, updatingProfile && styles.disabledBtn]}
                onPress={handleSaveProfile}
                disabled={updatingProfile}
              >
                {updatingProfile ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.modalSaveText}>Simpan</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Ubah Kata Sandi */}
      <Modal
        visible={passwordModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closePasswordModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Ubah Kata Sandi</Text>
            <Text style={styles.modalSubtitle}>
              Masukkan kata sandi baru untuk akun yang sedang aktif.
            </Text>

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalLabel}>Kata Sandi Baru</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Minimal 6 karakter"
                placeholderTextColor="#9CA3AF"
                secureTextEntry
                value={newPassword}
                onChangeText={setNewPassword}
              />
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalLabel}>Konfirmasi Kata Sandi Baru</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Ulangi kata sandi baru"
                placeholderTextColor="#9CA3AF"
                secureTextEntry
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />
            </View>

            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, updatingPassword && styles.disabledBtn]}
                onPress={closePasswordModal}
                disabled={updatingPassword}
              >
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalSaveBtn, updatingPassword && styles.disabledBtn]}
                onPress={handleUpdatePassword}
                disabled={updatingPassword}
              >
                {updatingPassword ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.modalSaveText}>Simpan</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Favorit Saya */}
      <Modal
        visible={favoritesModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFavoritesModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Favorit Saya</Text>
            <Text style={styles.modalSubtitle}>
              {favoriteIds.length} item tersimpan di favorit akun ini.
            </Text>

            {favoriteIds.length === 0 ? (
              <Text style={styles.emptyCreationsText}>
                Belum ada favorit tersimpan.
              </Text>
            ) : (
              <ScrollView style={{ maxHeight: 260 }} showsVerticalScrollIndicator={false}>
                {favoriteIds.map((favId, idx) => {
                  const matchedCreation = creations.find(
                    (c) => String(c.id) === favId || c.project_title === favId
                  );
                  const displayTitle = matchedCreation?.project_title || favId;
                  const displaySub = matchedCreation?.category_name
                    ? `${matchedCreation.category_name} • +${matchedCreation.exp_earned} XP`
                    : 'Item Favorit';

                  return (
                    <View
                      key={favId}
                      style={[
                        styles.creationRow,
                        idx < favoriteIds.length - 1 && styles.creationRowBorder,
                      ]}
                    >
                      <View style={styles.favBadge}>
                        <Ionicons name="heart" size={16} color="#EF4444" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.creationName} numberOfLines={1}>
                          {displayTitle}
                        </Text>
                        <Text style={styles.creationSub}>{displaySub}</Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => handleRemoveFavoriteId(favId)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons name="trash-outline" size={18} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </ScrollView>
            )}

            <TouchableOpacity
              style={[styles.modalSaveBtn, { marginTop: 14, flex: 0 }]}
              onPress={() => setFavoritesModalVisible(false)}
            >
              <Text style={styles.modalSaveText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F9F1',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 45,
  },
  backButton: {
    width: 40,
    height: 40,
    backgroundColor: '#FFF',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
  },
  topBarTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A3C1A',
  },
  topBarRight: {
    width: 40,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: 14,
  },
  avatarCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#C8E6C9',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#E8F5E8',
  },
  avatarEmoji: {
    fontSize: 46,
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    backgroundColor: '#2D7A3A',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFF',
  },
  userName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1A3C1A',
    marginBottom: 4,
  },
  userHandle: {
    fontSize: 13,
    color: '#7A9A7A',
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1A3C1A',
  },
  statLabel: {
    fontSize: 12,
    color: '#7A9A7A',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#E0E0E0',
  },
  xpCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  xpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  xpTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  xpTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A3C1A',
  },
  xpLevel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2D7A3A',
    backgroundColor: '#E8F5E8',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E8F5E8',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2D7A3A',
    borderRadius: 4,
  },
  xpCaption: {
    fontSize: 12,
    color: '#7A9A7A',
  },
  creationsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  creationsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  creationsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A3C1A',
  },
  creationsCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2D7A3A',
  },
  emptyCreationsText: {
    fontSize: 13,
    color: '#7A9A7A',
    paddingVertical: 6,
  },
  creationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 10,
  },
  creationRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F2F4F2',
  },
  creationBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E8F5E8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  favBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  creationName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A3C1A',
  },
  creationSub: {
    fontSize: 12,
    color: '#5A7A5A',
    marginTop: 2,
  },
  menuCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  menuIconContainer: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    color: '#333',
    fontWeight: '500',
  },
  badgeCountPill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginRight: 8,
  },
  badgeCountPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D97706',
  },
  favCountBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginRight: 8,
  },
  favCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EF4444',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF',
    borderRadius: 20,
    paddingVertical: 16,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 16,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#EF4444',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#FFF',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E5EFE3',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1A3C1A',
    marginBottom: 6,
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 18,
  },
  aboutBadgeIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E8F5E8',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 10,
  },
  aboutInfoBox: {
    backgroundColor: '#F3F9F1',
    borderWidth: 1,
    borderColor: '#D1E2CD',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  aboutInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  aboutInfoLabel: {
    fontSize: 12,
    color: '#5A7A5A',
    fontWeight: '600',
  },
  aboutInfoValue: {
    fontSize: 13,
    color: '#1A3C1A',
    fontWeight: '700',
  },
  aboutFooterNote: {
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 18,
    textAlign: 'center',
  },
  faqCard: {
    backgroundColor: '#F3F9F1',
    borderWidth: 1,
    borderColor: '#D1E2CD',
    borderRadius: 14,
    padding: 12,
  },
  faqQuestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  faqQuestionText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#1A3C1A',
    lineHeight: 18,
  },
  faqAnswerText: {
    marginTop: 8,
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 18,
  },
  settingSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F3F9F1',
    borderWidth: 1,
    borderColor: '#D1E2CD',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  settingItemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A3C1A',
    marginBottom: 2,
  },
  settingItemDesc: {
    fontSize: 12,
    color: '#5A7A5A',
    lineHeight: 16,
  },
  settingAccountBox: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  settingAccountLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 2,
  },
  settingAccountValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1F2937',
  },
  settingActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#F3F9F1',
  },
  settingActionText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#1B5E20',
  },
  achievementHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  achievementCounterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  achievementCounterText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
  },
  achievementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F9F1',
    borderWidth: 1,
    borderColor: '#D1E2CD',
    borderRadius: 14,
    padding: 12,
    gap: 12,
  },
  achievementRowLocked: {
    backgroundColor: '#F9FAFB',
    borderColor: '#E5E7EB',
  },
  achievementIconBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
  achievementIconUnlocked: {
    backgroundColor: '#DCFCE7',
  },
  achievementIconLocked: {
    backgroundColor: '#E5E7EB',
  },
  achievementEmoji: {
    fontSize: 20,
  },
  achievementTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 3,
  },
  achievementName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#1A3C1A',
  },
  achievementNameLocked: {
    color: '#6B7280',
  },
  achievementDesc: {
    fontSize: 12,
    color: '#5A7A5A',
    lineHeight: 16,
  },
  statusTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  statusTagUnlocked: {
    backgroundColor: '#DCFCE7',
  },
  statusTagLocked: {
    backgroundColor: '#E5E7EB',
  },
  statusTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusTagTextUnlocked: {
    color: '#166534',
  },
  statusTagTextLocked: {
    color: '#4B5563',
  },
  avatarPickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 6,
  },
  avatarOptionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F3F9F1',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#D1E2CD',
  },
  avatarOptionSelected: {
    backgroundColor: '#DCFCE7',
    borderColor: '#2D7A3A',
  },
  avatarOptionEmoji: {
    fontSize: 22,
  },
  modalInputGroup: {
    marginBottom: 14,
  },
  modalLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: '#F3F9F1',
    borderWidth: 1,
    borderColor: '#D1E2CD',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#111827',
  },
  inputError: {
    borderColor: ERROR_RED,
    backgroundColor: ERROR_BG,
  },
  errorText: {
    color: ERROR_RED,
    fontSize: 12,
    fontWeight: '500',
    marginTop: 5,
  },
  modalButtonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  modalCancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  modalSaveBtn: {
    flex: 1,
    backgroundColor: '#2D7A3A',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  modalSaveText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFF',
  },
  disabledBtn: {
    opacity: 0.7,
  },
});