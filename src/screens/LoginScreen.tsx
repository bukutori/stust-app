import React, { useState } from 'react';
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
} from 'react-native';

export type AvatarId = 'avatar1' | 'avatar2' | 'avatar3';

export interface UserAccount {
  userId: string;
  displayName: string;
  email: string;
  password: string;
  avatarId?: AvatarId;
  avatarUri?: string;
}

interface LoginScreenProps {
  registeredUsers: UserAccount[];
  onLoginSuccess: (user: UserAccount) => void;
  onGoToRegister: () => void;
}

const QUICK_TEST_USER: UserAccount = {
  userId: 'web_tester',
  displayName: '網頁測試員',
  email: 'tester@stust.edu.tw',
  password: 'testpassword',
  avatarId: 'avatar1',
};

export default function LoginScreen({
  registeredUsers,
  onLoginSuccess,
  onGoToRegister,
}: LoginScreenProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = () => {
    const trimmedInput = identifier.trim();

    if (!trimmedInput || !password) {
      setErrorMsg('! 請輸入帳號與密碼');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('! 密碼長度至少需要 6 碼');
      return;
    }

    const lowerInput = trimmedInput.toLowerCase();
    const matchedUser = registeredUsers.find(
      (u) =>
        (u.userId.toLowerCase() === lowerInput ||
          u.displayName === trimmedInput ||
          u.email.toLowerCase() === lowerInput) &&
        u.password === password
    );

    if (!matchedUser) {
      setErrorMsg('! 帳號尚未註冊，或名稱、ID、Gmail、密碼有誤');
      return;
    }

    setErrorMsg('');
    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      onLoginSuccess({
        ...matchedUser,
        avatarId: matchedUser.avatarId ?? 'avatar1',
      });
    }, 350);
  };

  // 網頁版測試用：不用註冊、隨便填或不填都能直接登入
  const handleQuickTestLogin = () => {
    const rawName = identifier.trim();
    const safeId = rawName
      ? rawName.toLowerCase().replace(/[^a-zA-Z0-9_-]/g, '_') || 'web_tester'
      : QUICK_TEST_USER.userId;

    setErrorMsg('');
    setIsSubmitting(true);

    const testAccount: UserAccount = {
      ...QUICK_TEST_USER,
      userId: safeId,
      displayName: rawName || QUICK_TEST_USER.displayName,
    };

    setTimeout(() => {
      setIsSubmitting(false);
      onLoginSuccess(testAccount);
    }, 150);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" />

      {/* 單獨靠上的 Logo 區域 */}
      <View style={styles.logoSection}>
        <View style={styles.logoFrame}>
          <Image
            source={require('../../assets/icon.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.subtitle}>STUST CAMPUS EXPLORER</Text>
      </View>

      {/* 垂直置中區塊 */}
      <View style={styles.formSection}>
        <TextInput
          style={styles.inputBox}
          placeholder="名稱 / ID / Gmail（測試可隨意填）"
          placeholderTextColor="#8E96A4"
          value={identifier}
          onChangeText={setIdentifier}
          autoCapitalize="none"
          autoCorrect={false}
          textAlign="center"
        />

        <TextInput
          style={styles.inputBox}
          placeholder="密  碼"
          placeholderTextColor="#8E96A4"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          textAlign="center"
        />

        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

        <TouchableOpacity
          style={[styles.loginBtn, isSubmitting && styles.btnDisabled]}
          activeOpacity={0.85}
          onPress={handleLogin}
          disabled={isSubmitting}
        >
          <Text style={styles.loginBtnText}>
            {isSubmitting ? '讀 取 中...' : '登  入'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.registerBtn, isSubmitting && styles.btnDisabled]}
          activeOpacity={0.85}
          onPress={onGoToRegister}
          disabled={isSubmitting}
        >
          <Text style={styles.registerBtnText}>註  冊</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.quickTestBtn, isSubmitting && styles.btnDisabled]}
          activeOpacity={0.85}
          onPress={handleQuickTestLogin}
          disabled={isSubmitting}
        >
          <Text style={styles.quickTestBtnText}>測試快速登入（免註冊）</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ECEEF2',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  logoSection: {
    position: 'absolute',
    top: 48,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  logoFrame: {
    width: 112,
    height: 112,
    backgroundColor: '#DFE3EA',
    borderWidth: 4,
    borderColor: '#4A5162',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  subtitle: {
    color: '#636B7E',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginTop: 8,
    fontFamily: Platform.OS === 'android' ? 'monospace' : 'Courier',
  },
  formSection: {
    width: '100%',
    marginTop: 60,
  },
  inputBox: {
    backgroundColor: '#FFFFFF',
    color: '#2E3440',
    borderWidth: 3,
    borderColor: '#9AA3B2',
    borderRadius: 0,
    height: 50,
    paddingHorizontal: 14,
    fontSize: 15,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginBottom: 14,
  },
  errorText: {
    color: '#C94A4A',
    fontSize: 13,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 12,
  },
  loginBtn: {
    backgroundColor: '#5C667A',
    borderWidth: 3,
    borderColor: '#2E3440',
    borderBottomWidth: 6,
    borderBottomColor: '#2E3440',
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 12,
  },
  loginBtnText: {
    color: '#F8F9FA',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 4,
  },
  registerBtn: {
    backgroundColor: '#D4D9E2',
    borderWidth: 3,
    borderColor: '#7B8494',
    borderBottomWidth: 6,
    borderBottomColor: '#8E96A4',
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  registerBtnText: {
    color: '#2E3440',
    fontSize: 17,
    fontWeight: 'bold',
    letterSpacing: 4,
  },
  quickTestBtn: {
    backgroundColor: '#E6EAF0',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#636B7E',
    height: 42,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickTestBtnText: {
    color: '#4A5162',
    fontSize: 13,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },
  btnDisabled: {
    opacity: 0.6,
  },
});
