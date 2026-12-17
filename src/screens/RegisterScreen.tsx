import React, { useEffect, useRef, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Image,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ScrollView,
} from 'react-native';
import { AvatarId } from './LoginScreen';

export interface NewUserPayload {
  userId: string;
  displayName: string;
  email: string;
  password: string;
  avatarId: AvatarId;
  avatarUri?: string;
}

interface RegisterScreenProps {
  onRegisterSuccess: (user: NewUserPayload) => Promise<boolean>;
  onBackToLogin: () => void;
}

export const AVATAR_CHOICES: {
  id: AvatarId;
  label: string;
  source: number;
}[] = [
  {
    id: 'avatar1',
    label: '角色 01',
    source: require('../../assets/avatar-1.png'),
  },
  {
    id: 'avatar2',
    label: '角色 02',
    source: require('../../assets/avatar-2.png'),
  },
  {
    id: 'avatar3',
    label: '自訂 03',
    source: require('../../assets/avatar-3.png'),
  },
];

export function getAvatarImageSource(avatarId?: AvatarId): number {
  const found = AVATAR_CHOICES.find((item) => item.id === avatarId);
  return found ? found.source : AVATAR_CHOICES[0].source;
}

const ID_REGEX = /^[a-zA-Z0-9_]+$/;
const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;

export default function RegisterScreen({
  onRegisterSuccess,
  onBackToLogin,
}: RegisterScreenProps) {
  const [selectedAvatar, setSelectedAvatar] = useState<AvatarId>('avatar1');
  const [userId, setUserId] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customAvatarUri, setCustomAvatarUri] = useState<string | null>(null);
  const [showSuccessWindow, setShowSuccessWindow] = useState(false);
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
      }
    };
  }, []);

  const handleAvatarPress = async (avatarId: AvatarId) => {
    setSelectedAvatar(avatarId);

    if (avatarId !== 'avatar3') return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9,
      });

      if (result.canceled || result.assets.length === 0) return;
      setCustomAvatarUri(result.assets[0].uri);
    } catch (error) {
      console.error('選擇自訂頭貼失敗：', error);
      setErrorMsg('! 無法開啟相簿，請稍後再試');
    }
  };

  const handleRegisterSubmit = () => {
    const trimmedId = userId.trim();
    const trimmedName = displayName.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedId || !trimmedName || !trimmedEmail || !password || !confirmPassword) {
      setErrorMsg('! 請完整填寫所有欄位');
      return;
    }

    if (!ID_REGEX.test(trimmedId) || trimmedId.length < 3) {
      setErrorMsg('! 使用者 ID 需為 3 碼以上英文、數字或底線');
      return;
    }

    if (!GMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg('! 請輸入有效的 @gmail.com 信箱');
      return;
    }

    if (selectedAvatar === 'avatar3' && !customAvatarUri) {
      setErrorMsg('! 請為自訂頭像選擇一張圖片');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('! 密碼長度至少需要 6 碼');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('! 兩次輸入的密碼不一致');
      return;
    }

    setErrorMsg('');
    setIsSubmitting(true);

    setTimeout(async () => {
      setIsSubmitting(false);
      const registered = await onRegisterSuccess({
        userId: trimmedId,
        displayName: trimmedName,
        email: trimmedEmail,
        password,
        avatarId: selectedAvatar,
        avatarUri:
          selectedAvatar === 'avatar3' ? customAvatarUri ?? undefined : undefined,
      });

      if (!registered) return;

      setShowSuccessWindow(true);
      successTimerRef.current = setTimeout(() => {
        setShowSuccessWindow(false);
        onBackToLogin();
      }, 2000);
    }, 350);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* 單獨靠上的 Logo 區域 */}
        <View style={styles.logoSection}>
          <View style={styles.logoFrame}>
            <Image
              source={require('../../assets/icon.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.subtitle}>NEW EXPLORER REGISTER</Text>
        </View>

        {/* 註冊表單區塊 */}
        <View style={styles.formSection}>
          {/* 頭像 3 選 1 區塊 */}
          <View style={styles.avatarBox}>
            <Text style={styles.avatarTitle}>選 擇 探 索 頭 像</Text>
            <View style={styles.avatarRow}>
              {AVATAR_CHOICES.map((item) => {
                const isSelected = selectedAvatar === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.avatarCard,
                      isSelected && styles.avatarCardSelected,
                    ]}
                    activeOpacity={0.85}
                    onPress={() => void handleAvatarPress(item.id)}
                  >
                    <Image
                      source={
                        item.id === 'avatar3' && customAvatarUri
                          ? { uri: customAvatarUri }
                          : item.source
                      }
                      style={styles.avatarImg}
                      resizeMode="contain"
                    />
                    <Text
                      style={[
                        styles.avatarLabel,
                        isSelected && styles.avatarLabelSelected,
                      ]}
                    >
                      {isSelected ? `▶ ${item.label}` : item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <TextInput
            style={styles.inputBox}
            placeholder="使用者 ID (英文)"
            placeholderTextColor="#8E96A4"
            value={userId}
            onChangeText={setUserId}
            autoCapitalize="none"
            autoCorrect={false}
            textAlign="center"
          />

          <TextInput
            style={styles.inputBox}
            placeholder="使用者名稱 (顯示的名字)"
            placeholderTextColor="#8E96A4"
            value={displayName}
            onChangeText={setDisplayName}
            textAlign="center"
          />

          <TextInput
            style={styles.inputBox}
            placeholder="Gmail 信箱"
            placeholderTextColor="#8E96A4"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            textAlign="center"
          />

          <TextInput
            style={styles.inputBox}
            placeholder="設 定 密 碼"
            placeholderTextColor="#8E96A4"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            textAlign="center"
          />

          <TextInput
            style={styles.inputBox}
            placeholder="確 認 密 碼"
            placeholderTextColor="#8E96A4"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            autoCapitalize="none"
            textAlign="center"
          />

          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

          <TouchableOpacity
            style={[styles.submitBtn, isSubmitting && styles.btnDisabled]}
            activeOpacity={0.85}
            onPress={handleRegisterSubmit}
            disabled={isSubmitting}
          >
            <Text style={styles.submitBtnText}>
              {isSubmitting ? '建 立 中...' : '完 成 註 冊'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.85}
            onPress={onBackToLogin}
          >
            <Text style={styles.backBtnText}>返 回 登 入</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {showSuccessWindow ? (
        <View style={styles.successOverlay}>
          <View style={styles.successWindow}>
            <Text style={styles.successCheck}>✓</Text>
            <Text style={styles.successTitle}>註冊完成</Text>
          </View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ECEEF2',
  },
  successOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(46, 52, 64, 0.35)',
  },
  successWindow: {
    width: 180,
    height: 140,
    backgroundColor: '#FFFFFF',
    borderWidth: 4,
    borderColor: '#2E3440',
    borderBottomWidth: 8,
    borderBottomColor: '#2E3440',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successCheck: {
    color: '#4C8C66',
    fontSize: 48,
    lineHeight: 52,
    fontWeight: '900',
  },
  successTitle: {
    color: '#2E3440',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 3,
    marginTop: 6,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 132,
    paddingBottom: 28,
  },
  logoSection: {
    position: 'absolute',
    top: 28,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  logoFrame: {
    width: 76,
    height: 76,
    backgroundColor: '#DFE3EA',
    borderWidth: 4,
    borderColor: '#4A5162',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 6,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  subtitle: {
    color: '#636B7E',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginTop: 6,
    fontFamily: Platform.OS === 'android' ? 'monospace' : 'Courier',
  },
  formSection: {
    width: '100%',
  },
  avatarBox: {
    backgroundColor: '#DFE3EA',
    borderWidth: 3,
    borderColor: '#7B8494',
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginBottom: 12,
  },
  avatarTitle: {
    color: '#2E3440',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 2,
    textAlign: 'center',
    marginBottom: 8,
  },
  avatarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  avatarCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#9AA3B2',
    paddingVertical: 6,
    alignItems: 'center',
  },
  avatarCardSelected: {
    backgroundColor: '#FFF9EC',
    borderWidth: 3,
    borderColor: '#2E3440',
    borderBottomWidth: 5,
    borderBottomColor: '#2E3440',
  },
  avatarImg: {
    width: 52,
    height: 52,
  },
  avatarLabel: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: 'bold',
    color: '#636B7E',
  },
  avatarLabelSelected: {
    color: '#2E3440',
    fontWeight: '900',
  },
  inputBox: {
    backgroundColor: '#FFFFFF',
    color: '#2E3440',
    borderWidth: 3,
    borderColor: '#9AA3B2',
    borderRadius: 0,
    height: 46,
    paddingHorizontal: 14,
    fontSize: 15,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  errorText: {
    color: '#C94A4A',
    fontSize: 13,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  submitBtn: {
    backgroundColor: '#5C667A',
    borderWidth: 3,
    borderColor: '#2E3440',
    borderBottomWidth: 6,
    borderBottomColor: '#2E3440',
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 10,
  },
  submitBtnText: {
    color: '#F8F9FA',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 4,
  },
  backBtn: {
    backgroundColor: '#D4D9E2',
    borderWidth: 3,
    borderColor: '#7B8494',
    borderBottomWidth: 6,
    borderBottomColor: '#8E96A4',
    height: 46,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backBtnText: {
    color: '#2E3440',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 4,
  },
  btnDisabled: {
    opacity: 0.6,
  },
});