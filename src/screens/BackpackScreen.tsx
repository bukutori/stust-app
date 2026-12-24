import React, { useState } from 'react';
import {
  Alert,
  StyleSheet,
  TouchableOpacity,
  View,
  Image,
  StatusBar,
  ScrollView,
} from 'react-native';
import PixelText from '../components/PixelText';

export interface BackpackItem {
  id: string;
  name: string;
  count: number;
  desc: string;
}

export interface CapturedPhoto {
  id: string;
  title: string;
  uri: string;
  capturedAt: string;
}

type BackpackTab = 'items' | 'photos';

interface BackpackScreenProps {
  steps?: number;
  items?: BackpackItem[];
  photos?: CapturedPhoto[];
  onDeletePhoto: (photoId: string) => void | Promise<void>;
  onBackToMap: () => void;
}

const DEFAULT_BACKPACK_ITEMS: BackpackItem[] = [
  {
    id: 'item_1',
    name: '校門口舊校徽',
    count: 1,
    desc: '在南台正南一街校門口附近拾獲的金屬紀念徽章。',
  },
  {
    id: 'item_2',
    name: '泛黃校園導覽圖',
    count: 1,
    desc: '記載著早期建築配置的手繪校園地圖碎片。',
  },
  {
    id: 'item_3',
    name: '警衛室巡邏紀錄簿',
    count: 1,
    desc: '寫滿校園日常點滴的舊筆記本。',
  },
];

export default function BackpackScreen({
  steps = 0,
  items = DEFAULT_BACKPACK_ITEMS,
  photos = [],
  onDeletePhoto,
  onBackToMap,
}: BackpackScreenProps) {
  const [activeTab, setActiveTab] = useState<BackpackTab>('items');

  const safeItems = items.length > 0 ? items : DEFAULT_BACKPACK_ITEMS;
  const [selectedItemId, setSelectedItemId] = useState<string>(safeItems[0].id);

  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(
    photos[0]?.id ?? null
  );

  const selectedItem =
    safeItems.find((item) => item.id === selectedItemId) ?? safeItems[0];

  const selectedPhoto =
    photos.find((photo) => photo.id === selectedPhotoId) ?? photos[0] ?? null;

  const totalItemSlots = 9;
  const emptyItemSlotCount = Math.max(0, totalItemSlots - safeItems.length);

  const totalPhotoSlots = 6;
  const emptyPhotoSlotCount = Math.max(0, totalPhotoSlots - photos.length);

  const confirmDeletePhoto = (photo: CapturedPhoto) => {
    Alert.alert(
      '刪除照片',
      `確定要刪除「${photo.title}」嗎？刪除後無法復原。`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '刪除',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                await onDeletePhoto(photo.id);
              } catch (error) {
                console.error('刪除照片失敗：', error);
                Alert.alert('刪除失敗', '無法刪除照片，請稍後再試。');
              }
            })();
          },
        },
      ]
    );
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

        <PixelText style={styles.headerTitle}>冒險背包</PixelText>

        <View style={styles.stepBadge}>
          <PixelText style={styles.stepBadgeText}>
            {steps.toLocaleString()} 步
          </PixelText>
        </View>
      </View>

      {/* 薩爾達相機／圖鑑風格分頁列 */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'items' && styles.tabBtnActive]}
          activeOpacity={0.85}
          onPress={() => setActiveTab('items')}
        >
          <PixelText
            style={[
              styles.tabBtnText,
              activeTab === 'items' && styles.tabBtnTextActive,
            ]}
          >
            道具 ({safeItems.length})
          </PixelText>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'photos' && styles.tabBtnActive]}
          activeOpacity={0.85}
          onPress={() => setActiveTab('photos')}
        >
          <PixelText
            style={[
              styles.tabBtnText,
              activeTab === 'photos' && styles.tabBtnTextActive,
            ]}
          >
            相簿 ({photos.length})
          </PixelText>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'items' ? (
          <>
            {/* 道具格區 */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeaderRow}>
                <PixelText style={styles.sectionTitle}>隨身物品</PixelText>
                <PixelText style={styles.slotCounterText}>
                  {safeItems.length} / {totalItemSlots}
                </PixelText>
              </View>

              <View style={styles.slotGrid}>
                {safeItems.map((item) => {
                  const isSelected = item.id === selectedItem.id;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        styles.itemSlot,
                        isSelected && styles.itemSlotSelected,
                      ]}
                      activeOpacity={0.85}
                      onPress={() => setSelectedItemId(item.id)}
                    >
                      <PixelText style={styles.itemSlotName} numberOfLines={2}>
                        {item.name}
                      </PixelText>
                      <PixelText style={styles.itemSlotCount}>
                        x{item.count}
                      </PixelText>
                    </TouchableOpacity>
                  );
                })}

                {Array.from({ length: emptyItemSlotCount }).map((_, idx) => (
                  <View key={`empty_item_${idx}`} style={styles.emptySlot}>
                    <PixelText style={styles.emptySlotText}>空</PixelText>
                  </View>
                ))}
              </View>
            </View>

            {/* 道具說明區 */}
            <View style={styles.detailCard}>
              <PixelText style={styles.detailTitle}>{selectedItem.name}</PixelText>
              <PixelText style={styles.detailDesc}>{selectedItem.desc}</PixelText>
            </View>
          </>
        ) : (
          <>
            {/* 相簿縮圖格區 */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeaderRow}>
                <PixelText style={styles.sectionTitle}>探索相簿</PixelText>
                <PixelText style={styles.slotCounterText}>
                  {photos.length} 張照片
                </PixelText>
              </View>

              <View style={styles.slotGrid}>
                {photos.map((photo) => {
                  const isSelected = selectedPhoto?.id === photo.id;
                  return (
                    <TouchableOpacity
                      key={photo.id}
                      style={[
                        styles.photoSlot,
                        isSelected && styles.itemSlotSelected,
                      ]}
                      activeOpacity={0.85}
                      onPress={() => setSelectedPhotoId(photo.id)}
                    >
                      <Image
                        source={{ uri: photo.uri }}
                        style={styles.photoSlotImg}
                        resizeMode="cover"
                      />
                      <View style={styles.photoSlotCaptionBar}>
                        <PixelText
                          style={styles.photoSlotCaption}
                          numberOfLines={1}
                        >
                          {photo.title}
                        </PixelText>
                      </View>
                    </TouchableOpacity>
                  );
                })}

                {Array.from({ length: emptyPhotoSlotCount }).map((_, idx) => (
                  <View key={`empty_photo_${idx}`} style={styles.emptySlot}>
                    <PixelText style={styles.emptySlotText}>未拍攝</PixelText>
                  </View>
                ))}
              </View>
            </View>

            {/* 選中照片預覽與紀錄區 */}
            <View style={styles.detailCard}>
              {selectedPhoto ? (
                <>
                  <View style={styles.photoPreviewBox}>
                    <Image
                      source={{ uri: selectedPhoto.uri }}
                      style={styles.photoPreviewImg}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={styles.photoMetaRow}>
                    <PixelText style={styles.detailTitle}>
                      {selectedPhoto.title}
                    </PixelText>
                    <PixelText style={styles.photoTimeText}>
                      拍攝時間 {selectedPhoto.capturedAt}
                    </PixelText>
                  </View>
                  <PixelText style={styles.detailDesc}>
                    於校園探索途中拍下的影像紀錄。
                  </PixelText>
                  <TouchableOpacity
                    style={styles.deletePhotoBtn}
                    activeOpacity={0.85}
                    onPress={() => confirmDeletePhoto(selectedPhoto)}
                  >
                    <PixelText style={styles.deletePhotoText}>刪除照片</PixelText>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <PixelText style={styles.detailTitle}>尚無照片紀錄</PixelText>
                  <PixelText style={styles.detailDesc}>
                    回到地圖後點選右下角相機圖示拍照，照片就會收錄在這裡。
                  </PixelText>
                </>
              )}
            </View>
          </>
        )}

        <TouchableOpacity
          style={styles.primaryReturnBtn}
          activeOpacity={0.85}
          onPress={onBackToMap}
        >
          <PixelText style={styles.primaryReturnText}>回到校園地圖</PixelText>
        </TouchableOpacity>
      </ScrollView>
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
    letterSpacing: 1.5,
  },
  stepBadge: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#4A5162',
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  stepBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#2E3440',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#DFE3EA',
    borderBottomWidth: 3,
    borderBottomColor: '#4A5162',
    paddingHorizontal: 18,
    paddingTop: 10,
    gap: 10,
  },
  tabBtn: {
    flex: 1,
    backgroundColor: '#C8CFD9',
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderRightWidth: 3,
    borderColor: '#7B8494',
    paddingVertical: 9,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#2E3440',
    marginBottom: -3,
    borderBottomWidth: 3,
    borderBottomColor: '#FFFFFF',
  },
  tabBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#5C667A',
    letterSpacing: 1.5,
  },
  tabBtnTextActive: {
    color: '#2E3440',
  },
  scrollContent: {
    padding: 18,
    gap: 14,
    paddingBottom: 36,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#4A5162',
    borderBottomWidth: 6,
    borderRadius: 0,
    padding: 16,
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#2E3440',
    letterSpacing: 1,
  },
  slotCounterText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#636B7E',
  },
  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  itemSlot: {
    width: '31%',
    aspectRatio: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#7B8494',
    padding: 7,
    justifyContent: 'space-between',
  },
  photoSlot: {
    width: '31%',
    aspectRatio: 1,
    backgroundColor: '#2E3440',
    borderWidth: 2.5,
    borderColor: '#7B8494',
    overflow: 'hidden',
    position: 'relative',
  },
  photoSlotImg: {
    width: '100%',
    height: '100%',
  },
  photoSlotCaptionBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(30, 34, 41, 0.82)',
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  photoSlotCaption: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#F8F9FA',
  },
  itemSlotSelected: {
    backgroundColor: '#DFE3EA',
    borderColor: '#2E3440',
    borderWidth: 3,
  },
  itemSlotName: {
    fontSize: 11,
    fontWeight: '900',
    color: '#2E3440',
  },
  itemSlotCount: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#5C667A',
    alignSelf: 'flex-end',
  },
  emptySlot: {
    width: '31%',
    aspectRatio: 1,
    backgroundColor: '#DFE3EA',
    borderWidth: 2,
    borderColor: '#9AA3B2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptySlotText: {
    fontSize: 11,
    color: '#8E96A4',
  },
  detailCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#9AA3B2',
    borderBottomWidth: 5,
    borderRadius: 0,
    padding: 16,
    gap: 8,
  },
  photoPreviewBox: {
    height: 180,
    backgroundColor: '#2E3440',
    borderWidth: 2.5,
    borderColor: '#4A5162',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  photoPreviewImg: {
    width: '100%',
    height: '100%',
  },
  photoMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  photoTimeText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#636B7E',
  },
  detailTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#2E3440',
  },
  detailDesc: {
    fontSize: 12,
    color: '#4A5162',
    lineHeight: 19,
  },
  deletePhotoBtn: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: '#C94A4A',
    borderWidth: 3,
    borderColor: '#713333',
    borderBottomWidth: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  deletePhotoText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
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
});