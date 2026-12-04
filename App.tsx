import React, { useEffect, useState } from 'react';
import { Alert, View, ActivityIndicator } from 'react-native';
import { useFonts, DotGothic16_400Regular } from '@expo-google-fonts/dotgothic16';
import LoginScreen, { UserAccount } from './src/screens/LoginScreen';
import RegisterScreen, { NewUserPayload } from './src/screens/RegisterScreen';
import MapScreen from './src/screens/MapScreen';
import PlayerProfileScreen from './src/screens/PlayerProfileScreen';
import { localAuthStorage } from './src/storage/localAuthStorage';

type ScreenRoute = 'login' | 'register' | 'map' | 'profile';

export default function App() {
  const [fontsLoaded] = useFonts({
    DotGothic16_400Regular,
  });

  const [route, setRoute] = useState<ScreenRoute>('login');
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [registeredUsers, setRegisteredUsers] = useState<UserAccount[]>([]);

  useEffect(() => {
    (async () => {
      const savedUsers = await localAuthStorage.loadRegisteredUsers();
      const savedSession = await localAuthStorage.loadCurrentUser();

      setRegisteredUsers(savedUsers);
      if (savedSession) {
        setCurrentUser(savedSession);
        setRoute('map');
      }
    })();
  }, []);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#EAE4D3' }}>
        <ActivityIndicator size="large" color="#1E2229" />
      </View>
    );
  }

  const handleRegisterSuccess = async (newUser: NewUserPayload) => {
    const idExists = registeredUsers.some(
      (u) => u.userId.toLowerCase() === newUser.userId.toLowerCase()
    );
    const emailExists = registeredUsers.some(
      (u) => u.email.toLowerCase() === newUser.email.toLowerCase()
    );

    if (idExists) {
      Alert.alert('註冊失敗', '這個使用者 ID 已經被註冊過了，請換一個！');
      return;
    }

    if (emailExists) {
      Alert.alert('註冊失敗', '這個 Gmail 已經註冊過帳號了！');
      return;
    }

    const updatedUsers = [...registeredUsers, newUser];
    setRegisteredUsers(updatedUsers);
    await localAuthStorage.saveRegisteredUsers(updatedUsers);

    Alert.alert(
      '註冊成功',
      `冒險者「${newUser.displayName} (@${newUser.userId})」已建立！現在可以使用名稱、ID 或 Gmail 登入。`,
      [
        {
          text: '前往登入',
          onPress: () => setRoute('login'),
        },
      ]
    );
  };

  const handleLoginSuccess = async (user: UserAccount) => {
    setCurrentUser(user);
    await localAuthStorage.saveCurrentUser(user);
    setRoute('map');
  };

  const handleLogout = async () => {
    setCurrentUser(null);
    await localAuthStorage.saveCurrentUser(null);
    setRoute('login');
  };

  if (route === 'register') {
    return (
      <RegisterScreen
        onRegisterSuccess={handleRegisterSuccess}
        onBackToLogin={() => setRoute('login')}
      />
    );
  }

  if (route === 'profile' && currentUser) {
    return (
      <PlayerProfileScreen
        username={`${currentUser.displayName} (@${currentUser.userId})`}
        avatarId={currentUser.avatarId}
        onBackToMap={() => setRoute('map')}
        onLogout={handleLogout}
      />
    );
  }

  if (route === 'map' && currentUser) {
    return (
      <MapScreen
        username={`${currentUser.displayName} (@${currentUser.userId})`}
        avatarId={currentUser.avatarId}
        onOpenProfile={() => setRoute('profile')}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <LoginScreen
      registeredUsers={registeredUsers}
      onLoginSuccess={handleLoginSuccess}
      onGoToRegister={() => setRoute('register')}
    />
  );
}