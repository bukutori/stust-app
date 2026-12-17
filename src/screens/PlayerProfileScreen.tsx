import React, { useState } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  View,
  Image,
  StatusBar,
  ScrollView,
  Modal,
  TextInput,
} from 'react-native';
import { AvatarId } from './LoginScreen';
import { getAvatarImageSource } from './RegisterScreen';
import PixelText from '../components/PixelText';

interface PlayerProfileScreenProps {
  username: string;
  displayName: string;
  userId: string;
  avatarId?: AvatarId;
  avatarUri?: string;
  steps?: number;
  collectedArtifactsCount?: number;
  unlockedLocationsCount?: number;
  onBackToMap: () => void;
  onLogout: () => void;
  onChangeAvatar: () => void;
  onSaveIdentity: (displayName: string, userId: string) => Promise<string | null>;
}

export default function PlayerProfileScreen({
  username,
  displayName,
  userId,
  avatarId,
  avatarUri,
  steps = 0,
  collectedArtifactsCount = 0,
  unlockedLocationsCount = 0,
  onBackToMap,
  onLogout,
  onChangeAvatar,
  onSaveIdentity,
}: PlayerProfileScreenProps) {
  const [showIdentityEditor, setShowIdentityEditor] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState(displayName);
  const [editUserId, setEditUserId] = useState(userId);
  const [identityError, setIdentityError] = useState('');

  const openIdentityEditor = () => {
    setEditDisplayName(displayName);
    setEditUserId(userId);
    setIdentityError('');
    setShowIdentityEditor(true);
  };

  const saveIdentity = async () => {
    const nextName = editDisplayName.trim();
    const nextId = editUserId.trim();

    if (!nextName) {
      setIdentityError('! 名稱不可空白');
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(nextId) || nextId.length < 3) {
      setIdentityError('! ID 需為 3 碼以上英文、數字或底線');
      return;
    }

    const error = await onSaveIdentity(nextName, nextId);
    if (error) {
      setIdentityError(error);
      return;
    }
    setShowIdentityEditor(false);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* 頂部導覽列 */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          activeOpacity={0.85}
          onPress={onBackToMap}
        >
          <PixelText style={styles.backBtnText}>← 地圖</PixelText>
        </TouchableOpacity>

        <PixelText style={styles.headerTitle}>冒險者檔案</PixelText>

        <TouchableOpacity
          style={styles.logoutBtn}
          activeOpacity={0.85}
          onPress={onLogout}
        >
          <PixelText style={styles.logoutBtnText}>登出</PixelText>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 玩家主卡片 */}
        <View style={styles.heroCard}>
          <View style={styles.avatarFrame}>
            <Image
              source={
                avatarUri ? { uri: avatarUri } : getAvatarImageSource(avatarId)
              }
              style={styles.avatarImg}
              resizeMode="contain"
            />
            <TouchableOpacity
              style={styles.editAvatarButton}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="修改頭貼"
              onPress={onChangeAvatar}
            >
              <PixelText style={styles.editAvatarIcon}>✎</PixelText>
            </TouchableOpacity>
          </View>

          <View style={styles.heroInfo}>
            <View style={styles.badgePill}>
              <PixelText style={styles.badgeText}>STUST CAMPUS EXPLORER</PixelText>
            </View>
            <View style={styles.identityRow}>
              <PixelText style={styles.playerName} numberOfLines={1}>
                {username}
              </PixelText>
              <TouchableOpacity
                style={styles.editIdentityButton}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel="修改名字或 ID"
                onPress={openIdentityEditor}
              >
                <PixelText style={styles.editIdentityIcon}>✎</PixelText>
              </TouchableOpacity>
            </View>
            <PixelText style={styles.subCaption}>南台校園迷霧探索紀錄</PixelText>
          </View>
        </View>

        {/* 探索數據總覽 */}
        <View style={styles.sectionCard}>
          <PixelText style={styles.sectionTitle}>探索進度</PixelText>

          <View style={styles.statGrid}>
            <View style={styles.statBox}>
              <PixelText style={styles.statNumber}>{steps}</PixelText>
              <PixelText style={styles.statLabel}>累計步數</PixelText>
            </View>

            <View style={styles.statBox}>
              <PixelText style={styles.statNumber}>{collectedArtifactsCount}</PixelText>
              <PixelText style={styles.statLabel}>已撿文物</PixelText>
            </View>

            <View style={styles.statBox}>
              <PixelText style={styles.statNumber}>{unlockedLocationsCount}</PixelText>
              <PixelText style={styles.statLabel}>解鎖地點</PixelText>
            </View>
          </View>
        </View>

        {/* 冒險紀錄 */}
        <View style={styles.sectionCard}>
          <PixelText style={styles.sectionTitle}>冒險紀錄</PixelText>

          <View style={styles.infoRow}>
            <PixelText style={styles.infoLabel}>目前狀態</PixelText>
            <PixelText style={styles.infoValue}>校園探索中</PixelText>
          </View>

          <View style={styles.infoDivider} />

          <View style={styles.infoRow}>
            <PixelText style={styles.infoLabel}>資料模式</PixelText>
            <PixelText style={styles.infoValue}>本機測試階段</PixelText>
          </View>
        </View>

        <TouchableOpacity
          style={styles.primaryReturnBtn}
          activeOpacity={0.85}
          onPress={onBackToMap}
        >
          <PixelText style={styles.primaryReturnText}>回到校園地圖</PixelText>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={showIdentityEditor}
        transparent
        animationType="fade"
        onRequestClose={() => setShowIdentityEditor(false)}
      >
        <View style={styles.identityModalOverlay}>
          <View style={styles.identityModal}>
            <PixelText style={styles.identityModalTitle}>修改玩家資料</PixelText>
            <PixelText style={styles.identityFieldLabel}>玩家名稱</PixelText>
            <TextInput
              style={styles.identityInput}
              value={editDisplayName}
              onChangeText={setEditDisplayName}
              maxLength={24}
              placeholder="輸入玩家名稱"
              placeholderTextColor="#8E96A4"
            />
            <PixelText style={styles.identityFieldLabel}>玩家 ID</PixelText>
            <TextInput
              style={styles.identityInput}
              value={editUserId}
              onChangeText={setEditUserId}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={32}
              placeholder="輸入玩家 ID"
              placeholderTextColor="#8E96A4"
            />
            {identityError ? (
              <PixelText style={styles.identityError}>{identityError}</PixelText>
            ) : null}
            <View style={styles.identityModalActions}>
              <TouchableOpacity
                style={styles.identityCancelButton}
                activeOpacity={0.85}
                onPress={() => setShowIdentityEditor(false)}
              >
                <PixelText style={styles.identityCancelText}>取消</PixelText>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.identitySaveButton}
                activeOpacity={0.85}
                onPress={() => void saveIdentity()}
              >
                <PixelText style={styles.identitySaveText}>儲存</PixelText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ECEEF2',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 14,
    paddingHorizontal: 16,
    backgroundColor: '#DFE3EA',
    borderBottomWidth: 3,
    borderBottomColor: '#4A5162',
  },
  backBtn: {
    backgroundColor: '#5C667A',
    borderWidth: 3,
    borderColor: '#2E3440',
    borderBottomWidth: 5,
    borderRadius: 0,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#F8F9FA',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#2E3440',
    letterSpacing: 1,
  },
  logoutBtn: {
    backgroundColor: '#D4D9E2',
    borderWidth: 3,
    borderColor: '#7B8494',
    borderBottomWidth: 5,
    borderRadius: 0,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  logoutBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#2E3440',
  },
  scrollContent: {
    padding: 18,
    gap: 14,
    paddingBottom: 36,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#4A5162',
    borderBottomWidth: 6,
    borderRadius: 0,
    padding: 16,
  },
  avatarFrame: {
    position: 'relative',
    width: 82,
    height: 82,
    backgroundColor: '#DFE3EA',
    borderWidth: 3,
    borderColor: '#4A5162',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 6,
  },
  editAvatarButton: {
    position: 'absolute',
    right: -10,
    bottom: -10,
    width: 30,
    height: 30,
    backgroundColor: '#F3C969',
    borderWidth: 2,
    borderColor: '#2E3440',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editAvatarIcon: {
    color: '#2E3440',
    fontSize: 20,
    lineHeight: 24,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  heroInfo: {
    flex: 1,
    gap: 5,
  },
  badgePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#DFE3EA',
    borderWidth: 2,
    borderColor: '#7B8494',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#636B7E',
    letterSpacing: 1,
  },
  playerName: {
    fontSize: 19,
    fontWeight: '900',
    color: '#2E3440',
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
  },
  editIdentityButton: {
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#7B8494',
  },
  editIdentityIcon: {
    color: '#7B8494',
    fontSize: 18,
    lineHeight: 20,
  },
  subCaption: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#636B7E',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#9AA3B2',
    borderBottomWidth: 5,
    borderRadius: 0,
    padding: 16,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#2E3440',
    letterSpacing: 1,
  },
  statGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#DFE3EA',
    borderWidth: 2.5,
    borderColor: '#7B8494',
    borderBottomWidth: 4,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 4,
  },
  statNumber: {
    fontSize: 18,
    fontWeight: '900',
    color: '#2E3440',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#636B7E',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 3,
  },
  infoDivider: {
    height: 2,
    backgroundColor: '#DFE3EA',
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#636B7E',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '900',
    color: '#2E3440',
  },
  primaryReturnBtn: {
    marginTop: 4,
    backgroundColor: '#5C667A',
    borderWidth: 3,
    borderColor: '#2E3440',
    borderBottomWidth: 6,
    borderRadius: 0,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryReturnText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#F8F9FA',
    letterSpacing: 3,
  },
  identityModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(46, 52, 64, 0.45)',
    paddingHorizontal: 32,
  },
  identityModal: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: 4,
    borderColor: '#2E3440',
    borderBottomWidth: 8,
    borderBottomColor: '#2E3440',
    padding: 18,
  },
  identityModalTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#2E3440',
    textAlign: 'center',
    marginBottom: 12,
  },
  identityFieldLabel: {
    fontSize: 12,
    fontWeight: '900',
    color: '#636B7E',
    marginTop: 4,
    marginBottom: 5,
  },
  identityInput: {
    height: 46,
    borderWidth: 3,
    borderColor: '#9AA3B2',
    color: '#2E3440',
    fontSize: 15,
    fontWeight: 'bold',
    paddingHorizontal: 12,
  },
  identityError: {
    color: '#C94A4A',
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 8,
  },
  identityModalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  identityCancelButton: {
    flex: 1,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#D4D9E2',
    borderWidth: 3,
    borderColor: '#7B8494',
  },
  identityCancelText: {
    color: '#2E3440',
    fontSize: 14,
    fontWeight: '900',
  },
  identitySaveButton: {
    flex: 1,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#5C667A',
    borderWidth: 3,
    borderColor: '#2E3440',
  },
  identitySaveText: {
    color: '#F8F9FA',
    fontSize: 14,
    fontWeight: '900',
  },
});