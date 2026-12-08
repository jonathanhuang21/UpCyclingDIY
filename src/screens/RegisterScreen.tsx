import React, { useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
} from 'react-native';
import { supabase } from '../services/supabase';

interface RegisterScreenProps {
  onPressLogin?: () => void;
  onPressBack?: () => void;
  onRegisterSuccess?: (hasSession?: boolean) => void;
}

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const GREEN = '#1B5E20';
const LIGHT_GREEN = '#2E7D32';
const BG_COLOR = '#F3F9F1';
const ERROR_RED = '#DC2626';
const ERROR_BG = '#FEF2F2';

const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export default function RegisterScreen({
  onPressLogin,
  onPressBack,
  onRegisterSuccess,
}: RegisterScreenProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  const [securePassword, setSecurePassword] = useState(true);
  const [secureConfirm, setSecureConfirm] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleBackToOnboarding = () => {
    if (onPressBack) {
      onPressBack();
    } else if (onPressLogin) {
      onPressLogin();
    }
  };

  const validateForm = (): boolean => {
    const nextErrors: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      nextErrors.name = 'Nama lengkap harus diisi.';
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Email harus diisi.';
    } else if (!isValidEmail(trimmedEmail)) {
      nextErrors.email = 'Format email tidak valid (contoh: nama@email.com).';
    }

    if (!password) {
      nextErrors.password = 'Password harus diisi.';
    } else if (password.length < 6) {
      nextErrors.password = 'Password minimal 6 karakter.';
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Konfirmasi password harus diisi.';
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Password dan Konfirmasi Password tidak sama.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleRegister = async () => {
    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: password,
        options: {
          data: {
            full_name: name.trim(),
          },
        },
      });

      if (error) {
        const lowerMsg = error.message.toLowerCase();
        if (lowerMsg.includes('email')) {
          setErrors((prev) => ({ ...prev, email: error.message }));
        } else if (lowerMsg.includes('password')) {
          setErrors((prev) => ({ ...prev, password: error.message }));
        } else {
          Alert.alert('Gagal Daftar', error.message);
        }
        setLoading(false);
        return;
      }

      const isSignedIn = Boolean(data?.session);

      Alert.alert(
        'Berhasil!',
        isSignedIn
          ? 'Akun Anda berhasil dibuat dan Anda sudah masuk.'
          : 'Akun Anda berhasil dibuat. Silakan masuk.',
        [
          {
            text: 'OK',
            onPress: () => {
              if (onRegisterSuccess) {
                onRegisterSuccess(isSignedIn);
              } else if (!isSignedIn && onPressLogin) {
                onPressLogin();
              }
            },
          },
        ]
      );
    } catch (err: any) {
      Alert.alert('Terjadi Kesalahan', err?.message || 'Gagal melakukan registrasi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity
        style={styles.backBtn}
        onPress={handleBackToOnboarding}
        disabled={loading}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Text style={styles.backText}>← Kembali</Text>
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header / Logo */}
        <View style={styles.headerContainer}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoEmoji}>🌱</Text>
          </View>
          <Text style={styles.title}>Buat Akun</Text>
          <Text style={styles.subtitle}>
            Mulai perjalanan kreatifmu bersama Upcycling DIY.
          </Text>
        </View>

        {/* Form Card Container */}
        <View style={styles.formCard}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nama Lengkap</Text>
            <TextInput
              style={[styles.input, errors.name && styles.inputError]}
              placeholder="Budi Santoso"
              placeholderTextColor="#A0A0A0"
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (errors.name) {
                  setErrors((prev) => ({ ...prev, name: undefined }));
                }
              }}
            />
            {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={[styles.input, errors.email && styles.inputError]}
              placeholder="budi@diycreative.com"
              placeholderTextColor="#A0A0A0"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email) {
                  setErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
            />
            {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={[styles.passwordContainer, errors.password && styles.inputError]}>
              <TextInput
                style={styles.passwordInput}
                placeholder="••••••••••••"
                placeholderTextColor="#A0A0A0"
                secureTextEntry={securePassword}
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (errors.password) {
                    setErrors((prev) => ({ ...prev, password: undefined }));
                  }
                  if (errors.confirmPassword && confirmPassword && text === confirmPassword) {
                    setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                  }
                }}
              />
              <TouchableOpacity
                onPress={() => setSecurePassword(!securePassword)}
                disabled={loading}
              >
                <Text style={styles.eyeIcon}>{securePassword ? '👁️' : '🙈'}</Text>
              </TouchableOpacity>
            </View>
            {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Konfirmasi Password</Text>
            <View
              style={[
                styles.passwordContainer,
                errors.confirmPassword && styles.inputError,
              ]}
            >
              <TextInput
                style={styles.passwordInput}
                placeholder="••••••••••••"
                placeholderTextColor="#A0A0A0"
                secureTextEntry={secureConfirm}
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  if (errors.confirmPassword) {
                    setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                  }
                }}
              />
              <TouchableOpacity
                onPress={() => setSecureConfirm(!secureConfirm)}
                disabled={loading}
              >
                <Text style={styles.eyeIcon}>{secureConfirm ? '👁️' : '🙈'}</Text>
              </TouchableOpacity>
            </View>
            {errors.confirmPassword && (
              <Text style={styles.errorText}>{errors.confirmPassword}</Text>
            )}
          </View>

          <TouchableOpacity
            style={[styles.registerButton, loading && { opacity: 0.7 }]}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={styles.registerButtonText}>
              {loading ? 'Memproses...' : 'Daftar'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Footer Login Link */}
        <View style={styles.footerContainer}>
          <Text style={styles.footerText}>Sudah punya akun? </Text>
          <TouchableOpacity onPress={onPressLogin} disabled={loading}>
            <Text style={styles.loginLink}>Masuk</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG_COLOR,
  },
  backBtn: {
    position: 'absolute',
    top: 44,
    left: 24,
    zIndex: 10,
    paddingVertical: 6,
  },
  backText: {
    fontSize: 13,
    fontWeight: '600',
    color: GREEN,
  },
  scrollContent: {
    padding: 24,
    paddingTop: 72,
    flexGrow: 1,
    justifyContent: 'center',
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2EFE0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  logoEmoji: {
    fontSize: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: GREEN,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: '#666666',
    textAlign: 'center',
  },
  formCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  inputGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: LIGHT_GREEN,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#F9FBF9',
    borderWidth: 1,
    borderColor: '#E2EFE0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#1E1E1E',
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FBF9',
    borderWidth: 1,
    borderColor: '#E2EFE0',
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 14,
    color: '#1E1E1E',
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
  eyeIcon: {
    fontSize: 16,
  },
  registerButton: {
    backgroundColor: GREEN,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    shadowColor: GREEN,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  registerButtonText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  footerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  footerText: {
    fontSize: 13,
    color: '#888888',
  },
  loginLink: {
    fontSize: 13,
    color: LIGHT_GREEN,
    fontWeight: 'bold',
  },
});