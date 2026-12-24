import React, { useEffect, useRef, useState } from 'react';
import { Alert, View, ActivityIndicator, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useFonts, DotGothic16_400Regular } from '@expo-google-fonts/dotgothic16';
import { Accelerometer } from 'expo-sensors';
import LoginScreen, { UserAccount } from './src/screens/LoginScreen';
import RegisterScreen, { NewUserPayload } from './src/screens/RegisterScreen';
import MapScreen from './src/screens/MapScreen';
import PlayerProfileScreen from './src/screens/PlayerProfileScreen';
import BackpackScreen, { CapturedPhoto } from './src/screens/BackpackScreen';
import { localAuthStorage } from './src/storage/localAuthStorage';
import {
  dailyStepsStorage,
  getLocalDateKey,
} from './src/storage/dailyStepsStorage';
import { photoStorage } from './src/storage/photoStorage';
import { avatarStorage } from './src/storage/avatarStorage';

type ScreenRoute = 'login' | 'register' | 'map' | 'profile' | 'backpack';

export default function App() {
  const [fontsLoaded] = useFonts({
    DotGothic16_400Regular,
  });

  const [route, setRoute] = useState<ScreenRoute>('login');
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [registeredUsers, setRegisteredUsers] = useState<UserAccount[]>([]);

  // 步數與感測器狀態
  const [steps, setSteps] = useState<number>(0);
  const [isPedometerAvailable, setIsPedometerAvailable] =
    useState<boolean>(false);
  const stepsRef = useRef<number>(0);
  const activeDateKeyRef = useRef<string>(getLocalDateKey());
  const currentUserRef = useRef<UserAccount | null>(null);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  // 拍下的相簿照片列表
  const [capturedPhotos, setCapturedPhotos] = useState<CapturedPhoto[]>([]);

  const syncStepsState = (nextSteps: number, persist: boolean = false) => {
    const safeSteps = Math.max(0, Math.floor(nextSteps));
    stepsRef.current = safeSteps;
    setSteps(safeSteps);
    const activeUser = currentUserRef.current;
    if (persist && activeUser && Platform.OS !== 'web') {
      void dailyStepsStorage.saveTodaySteps(activeUser.userId, safeSteps);
    }
  };

  // 啟動時從本地端載入已註冊帳號、上次登入狀態、該帳號今日步數與相簿照片
  useEffect(() => {
    (async () => {
      const todayKey = getLocalDateKey();
      activeDateKeyRef.current = todayKey;

      if (Platform.OS === 'web') {
        syncStepsState(0, false);
        setCapturedPhotos([]);
        return;
      }

      try {
        const savedUsers = await localAuthStorage.loadRegisteredUsers();
        const savedSession = await localAuthStorage.loadCurrentUser();

        setRegisteredUsers(savedUsers);
        if (savedSession) {
          const loadedSteps = await dailyStepsStorage.loadTodaySteps(
            savedSession.userId
          );
          const loadedPhotos = await photoStorage.loadUserPhotos(
            savedSession.userId
          );
          syncStepsState(loadedSteps, false);
          setCapturedPhotos(loadedPhotos);
          setCurrentUser(savedSession);
          currentUserRef.current = savedSession;
          setRoute('map');
        } else {
          syncStepsState(0, false);
          setCapturedPhotos([]);
        }
      } catch {
        syncStepsState(0, false);
        setCapturedPhotos([]);
      }
    })();
  }, []);

  // 前景定時檢查是否跨日（依目前登入帳號各自歸零重算）
  useEffect(() => {
    if (!currentUser) return;
    const userId = currentUser.userId;

    const timer = setInterval(() => {
      const nowKey = getLocalDateKey();
      if (nowKey !== activeDateKeyRef.current) {
        activeDateKeyRef.current = nowKey;
        syncStepsState(0, false);
        if (Platform.OS !== 'web') {
          void dailyStepsStorage.saveTodaySteps(userId, 0);
        }
      }
    }, 30000);

    return () => clearInterval(timer);
  }, [currentUser]);

  // 透過加速度計偵測走動／晃動起伏來更新步數（方便在實機 Expo Go 實測）
  useEffect(() => {
    if (!currentUser || Platform.OS === 'web') return;
    const userId = currentUser.userId;

    let isMounted = true;
    let lastStepTime = 0;

    Accelerometer.setUpdateInterval(100);

    (async () => {
      try {
        const available = await Accelerometer.isAvailableAsync();
        if (isMounted) {
          setIsPedometerAvailable(available);
        }
      } catch {
        if (isMounted) {
          setIsPedometerAvailable(false);
        }
      }
    })();

    const subscription = Accelerometer.addListener(({ x, y, z }) => {
      const magnitude = Math.sqrt(x * x + y * y + z * z);
      const deltaG = Math.abs(magnitude - 1);
      const now = Date.now();

      if (deltaG > 0.28 && now - lastStepTime > 350) {
        lastStepTime = now;

        const nowKey = getLocalDateKey();
        if (nowKey !== activeDateKeyRef.current) {
          activeDateKeyRef.current = nowKey;
          syncStepsState(1, false);
          void dailyStepsStorage.saveTodaySteps(userId, 1);
          return;
        }

        const nextSteps = stepsRef.current + 1;
        syncStepsState(nextSteps, false);
        void dailyStepsStorage.saveTodaySteps(userId, nextSteps);
      }
    });

    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, [currentUser]);

  if (!fontsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#ECEEF2',
        }}
      >
        <ActivityIndicator size="large" color="#2E3440" />
      </View>
    );
  }

  const handleRegisterSuccess = async (
    newUser: NewUserPayload
  ): Promise<boolean> => {
    const idExists = registeredUsers.some(
      (u) => u.userId.toLowerCase() === newUser.userId.toLowerCase()
    );
    const emailExists = registeredUsers.some(
      (u) => u.email.toLowerCase() === newUser.email.toLowerCase()
    );

    if (idExists) {
      Alert.alert('註冊失敗', '這個使用者 ID 已經被註冊過了，請換一個！');
      return false;
    }

    if (emailExists) {
      Alert.alert('註冊失敗', '這個 Gmail 已經註冊過帳號了！');
      return false;
    }

    let registeredUser: NewUserPayload = newUser;
    if (
      newUser.avatarId === 'avatar3' &&
      newUser.avatarUri &&
      Platform.OS !== 'web'
    ) {
      try {
        const savedAvatarUri = await avatarStorage.saveUserAvatar(
          newUser.userId,
          newUser.avatarUri
        );
        registeredUser = { ...newUser, avatarUri: savedAvatarUri };
      } catch (error) {
        console.error('儲存註冊自訂頭貼失敗：', error);
        Alert.alert('註冊失敗', '無法儲存自訂頭貼，請重新選擇圖片。');
        return false;
      }
    }

    const updatedUsers = [...registeredUsers, registeredUser];
    setRegisteredUsers(updatedUsers);
    if (Platform.OS !== 'web') {
      await localAuthStorage.saveRegisteredUsers(updatedUsers);
    }

    return true;
  };

  const handleLoginSuccess = async (user: UserAccount) => {
    const todayKey = getLocalDateKey();
    activeDateKeyRef.current = todayKey;

    if (Platform.OS === 'web') {
      syncStepsState(0, false);
      setCapturedPhotos([]);
      setCurrentUser(user);
      currentUserRef.current = user;
      setRoute('map');
      return;
    }

    try {
      const loadedSteps = await dailyStepsStorage.loadTodaySteps(user.userId);
      const loadedPhotos = await photoStorage.loadUserPhotos(user.userId);

      syncStepsState(loadedSteps, false);
      setCapturedPhotos(loadedPhotos);
      setCurrentUser(user);
      currentUserRef.current = user;
      await localAuthStorage.saveCurrentUser(user);
      setRoute('map');
    } catch {
      syncStepsState(0, false);
      setCapturedPhotos([]);
      setCurrentUser(user);
      currentUserRef.current = user;
      setRoute('map');
    }
  };

  const handleLogout = async () => {
    const activeUser = currentUserRef.current ?? currentUser;
    if (activeUser && Platform.OS !== 'web') {
      await dailyStepsStorage.saveTodaySteps(
        activeUser.userId,
        stepsRef.current
      );
    }
    syncStepsState(0, false);
    setCurrentUser(null);
    currentUserRef.current = null;
    setCapturedPhotos([]);
    if (Platform.OS !== 'web') {
      await localAuthStorage.saveCurrentUser(null);
    }
    setRoute('login');
  };

  const handlePhotoCaptured = async (uri: string) => {
    const activeUser = currentUserRef.current ?? currentUser;
    if (!activeUser) return;

    if (Platform.OS === 'web') {
      const nextIndex = capturedPhotos.length + 1;
      const now = new Date();
      const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const webPhoto: CapturedPhoto = {
        id: `web_photo_${Date.now()}_${nextIndex}`,
        title: `校園快照 #${String(nextIndex).padStart(2, '0')}`,
        uri,
        capturedAt: timeLabel,
      };
      setCapturedPhotos((prev) => [webPhoto, ...prev]);
      return;
    }

    const existingPhotos = await photoStorage.loadUserPhotos(activeUser.userId);
    const nextIndex = existingPhotos.length + 1;
    const now = new Date();
    const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const updatedPhotos = await photoStorage.saveCapturedPhoto(
      activeUser.userId,
      uri,
      nextIndex,
      timeLabel
    );
    setCapturedPhotos(updatedPhotos);
  };

  const handleDeletePhoto = async (photoId: string) => {
    const activeUser = currentUserRef.current ?? currentUser;
    if (!activeUser) {
      throw new Error('找不到目前登入帳號');
    }

    if (Platform.OS === 'web') {
      setCapturedPhotos((prev) => prev.filter((photo) => photo.id !== photoId));
      return;
    }

    const updatedPhotos = await photoStorage.deleteCapturedPhoto(
      activeUser.userId,
      photoId
    );
    setCapturedPhotos(updatedPhotos);
  };

  const handleChangeAvatar = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9,
      });

      if (result.canceled) return;

      const activeUser = currentUserRef.current;
      if (!activeUser) return;

      const pickedUri = result.assets[0].uri;

      if (Platform.OS === 'web') {
        const updatedUser = { ...activeUser, avatarUri: pickedUri };
        setCurrentUser(updatedUser);
        currentUserRef.current = updatedUser;
        return;
      }

      const avatarUri = await avatarStorage.saveUserAvatar(
        activeUser.userId,
        pickedUri
      );
      const updatedUser = { ...activeUser, avatarUri };
      const updatedUsers = registeredUsers.map((user) =>
        user.userId === activeUser.userId ? updatedUser : user
      );

      setCurrentUser(updatedUser);
      currentUserRef.current = updatedUser;
      setRegisteredUsers(updatedUsers);
      await localAuthStorage.saveRegisteredUsers(updatedUsers);
      await localAuthStorage.saveCurrentUser(updatedUser);
      if (activeUser.avatarUri) {
        try {
          await avatarStorage.removeUserAvatar(
            activeUser.userId,
            activeUser.avatarUri
          );
        } catch (error) {
          console.error('清除舊頭貼失敗：', error);
        }
      }
    } catch (error) {
      console.error('更新頭貼失敗：', error);
      Alert.alert('更新失敗', '無法更新頭貼，請稍後再試。');
    }
  };

  const handleSaveIdentity = async (
    nextDisplayName: string,
    nextUserId: string
  ): Promise<string | null> => {
    const activeUser = currentUserRef.current;
    if (!activeUser) return '! 無法取得目前玩家資料';

    const idChanged =
      activeUser.userId.toLowerCase() !== nextUserId.toLowerCase();
    if (
      idChanged &&
      registeredUsers.some(
        (user) =>
          user.userId.toLowerCase() === nextUserId.toLowerCase()
      )
    ) {
      return '! 這個使用者 ID 已經被使用';
    }

    if (idChanged && Platform.OS !== 'web') {
      await dailyStepsStorage.saveTodaySteps(nextUserId, stepsRef.current);
      await photoStorage.transferUserPhotos(activeUser.userId, nextUserId);
      await localAuthStorage.saveRegisteredUsers(
        registeredUsers.map((user) =>
          user.userId === activeUser.userId
            ? { ...user, displayName: nextDisplayName, userId: nextUserId }
            : user
        )
      );
    }

    const updatedUser = {
      ...activeUser,
      displayName: nextDisplayName,
      userId: nextUserId,
    };
    const updatedUsers = registeredUsers.map((user) =>
      user.userId === activeUser.userId ? updatedUser : user
    );

    setCurrentUser(updatedUser);
    currentUserRef.current = updatedUser;
    setRegisteredUsers(updatedUsers);
    await localAuthStorage.saveRegisteredUsers(updatedUsers);
    await localAuthStorage.saveCurrentUser(updatedUser);
    return null;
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
        displayName={currentUser.displayName}
        userId={currentUser.userId}
        avatarId={currentUser.avatarId}
        avatarUri={currentUser.avatarUri}
        steps={steps}
        collectedArtifactsCount={capturedPhotos.length}
        onBackToMap={() => setRoute('map')}
        onLogout={handleLogout}
        onChangeAvatar={handleChangeAvatar}
        onSaveIdentity={handleSaveIdentity}
      />
    );
  }

  if (route === 'backpack' && currentUser) {
    return (
      <BackpackScreen
        steps={steps}
        photos={capturedPhotos}
        onDeletePhoto={handleDeletePhoto}
        onBackToMap={() => setRoute('map')}
      />
    );
  }

  if (route === 'map' && currentUser) {
    return (
      <MapScreen
        username={`${currentUser.displayName} (@${currentUser.userId})`}
        avatarId={currentUser.avatarId}
        avatarUri={currentUser.avatarUri}
        steps={steps}
        capturedPhotosCount={capturedPhotos.length}
        isPedometerAvailable={isPedometerAvailable}
        onPhotoCaptured={handlePhotoCaptured}
        onOpenProfile={() => setRoute('profile')}
        onOpenBackpack={() => setRoute('backpack')}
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
