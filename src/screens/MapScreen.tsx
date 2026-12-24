import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  View,
  Image,
  StatusBar,
  Dimensions,
  PanResponder,
  Animated,
  LayoutChangeEvent,
  Modal,
  ScrollView,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { AvatarId } from './LoginScreen';
import { getAvatarImageSource } from './RegisterScreen';
import PixelText from '../components/PixelText';
import {
  CAMPUS_BUILDINGS,
  type CampusBuilding,
} from '../data/campusBuildings';
import { BuildingHotspots } from '../components/BuildingHotspots';
import { BuildingDetailModal } from '../components/BuildingDetailModal';

interface MapScreenProps {
  username: string;
  avatarId?: AvatarId;
  avatarUri?: string;
  steps: number;
  capturedPhotosCount?: number;
  isPedometerAvailable?: boolean;
  onPhotoCaptured?: (uri: string) => void | Promise<void>;
  onOpenProfile: () => void;
  onOpenBackpack: () => void;
  onLogout: () => void;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const MAP_ASPECT_RATIO = 960 / 1800;

const BASE_WIDTH_FOR_COVER = Math.max(
  SCREEN_WIDTH * 1.4,
  SCREEN_HEIGHT * MAP_ASPECT_RATIO * 1.4
);
const MAP_STAGE_WIDTH = BASE_WIDTH_FOR_COVER;
const MAP_STAGE_HEIGHT = MAP_STAGE_WIDTH / MAP_ASPECT_RATIO;

const USER_MIN_SCALE = 1.0;
const MAX_SCALE = 2.5;
const DRAG_THRESHOLD = 8;

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

function getTouchDistance(
  touches: ArrayLike<{ pageX: number; pageY: number }>
) {
  const dx = touches[0].pageX - touches[1].pageX;
  const dy = touches[0].pageY - touches[1].pageY;
  return Math.hypot(dx, dy);
}

export default function MapScreen({
  username,
  avatarId,
  avatarUri,
  steps,
  capturedPhotosCount = 0,
  isPedometerAvailable = false,
  onPhotoCaptured,
  onOpenProfile,
  onOpenBackpack,
  onLogout,
}: MapScreenProps) {
  const [scaleAnim] = useState(() => new Animated.Value(1));
  const [panAnim] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));

  const currentScaleRef = useRef(1);
  const currentPanRef = useRef({ x: 0, y: 0 });
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef(1);
  const dragStartTouchRef = useRef<{ x: number; y: number } | null>(null);
  const dragStartPanRef = useRef({ x: 0, y: 0 });
  const didDragRef = useRef(false);

  const frameSizeRef = useRef({ width: SCREEN_WIDTH, height: SCREEN_HEIGHT });
  const [displayScale, setDisplayScale] = useState(1);
  const [isOffCenter, setIsOffCenter] = useState(false);

  // 建築歷史彈窗狀態
  const [selectedBuilding, setSelectedBuilding] =
    useState<CampusBuilding | null>(null);
  const [lastViewedBuilding, setLastViewedBuilding] =
    useState<CampusBuilding | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showFullGuide, setShowFullGuide] = useState(false);

  // 全螢幕真實相機狀態
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);
  const [photoCapturedCount, setPhotoCapturedCount] = useState(0);
  const [lastPhotoUri, setLastPhotoUri] = useState<string | null>(null);
  const [isTakingPhoto, setIsTakingPhoto] = useState(false);

  const guideStage = useMemo(() => {
    if (steps < 10) return 'walk';
    if (!lastViewedBuilding) return 'building';
    if (capturedPhotosCount <= 0) return 'photo';
    if (lastViewedBuilding.unlocked && lastViewedBuilding.historyStory.trim()) {
      return 'story';
    }
    return 'default';
  }, [capturedPhotosCount, lastViewedBuilding, steps]);

  const guideContent = {
    walk: {
      title: '第一步：走路累積步數',
      text: '先在校園走動並累積步數。達到 10 步後，可進入下一階段查看建築線索；目前地圖的迷霧資料預設為已清除。',
    },
    building: {
      title: '第二步：點擊建築查看線索',
      text: '點擊地圖上的建築，查看解鎖條件、摘要與可收集的線索。關閉建築視窗後，可繼續探索。',
    },
    photo: {
      title: '第三步：現場拍照紀錄',
      text: '點擊右下角相機圖示，在探索現場拍照。拍攝後可在背包的「相簿」查看或刪除。',
    },
    story: {
      title: '第四步：解鎖校史故事',
      text: '目前已查看的建築有可閱讀的校史故事。再次點擊建築，開啟「歷史與故事」查看完整內容。',
    },
    default: {
      title: '目前沒有可判定的下一步',
      text: '目前進度資料尚未提供對應提示。請先點擊一棟建築、拍攝照片，或稍後再開啟指南。',
    },
  }[guideStage];

  const getEffectiveMinScale = () => {
    const frameW = Math.max(1, frameSizeRef.current.width);
    const frameH = Math.max(1, frameSizeRef.current.height);
    const coverScaleX = frameW / MAP_STAGE_WIDTH;
    const coverScaleY = frameH / MAP_STAGE_HEIGHT;
    const coverMinScale = Math.max(coverScaleX, coverScaleY);
    return Math.min(MAX_SCALE, Math.max(USER_MIN_SCALE, coverMinScale));
  };

  const getPanBounds = (scale: number) => {
    const scaledWidth = MAP_STAGE_WIDTH * scale;
    const scaledHeight = MAP_STAGE_HEIGHT * scale;
    const frameW = frameSizeRef.current.width;
    const frameH = frameSizeRef.current.height;

    const maxPanX = Math.max(0, (scaledWidth - frameW) / 2);
    const maxPanY = Math.max(0, (scaledHeight - frameH) / 2);
    return { maxPanX, maxPanY };
  };

  const applyTransform = (nextScale: number, nextX: number, nextY: number) => {
    const minScale = getEffectiveMinScale();
    const clampedScale = clamp(nextScale, minScale, MAX_SCALE);
    const { maxPanX, maxPanY } = getPanBounds(clampedScale);
    const clampedX = clamp(nextX, -maxPanX, maxPanX);
    const clampedY = clamp(nextY, -maxPanY, maxPanY);

    currentScaleRef.current = clampedScale;
    currentPanRef.current = { x: clampedX, y: clampedY };

    scaleAnim.setValue(clampedScale);
    panAnim.setValue({ x: clampedX, y: clampedY });
    setDisplayScale(Number(clampedScale.toFixed(1)));

    const movedEnough = Math.hypot(clampedX, clampedY) > 12;
    setIsOffCenter(movedEnough);
  };

  const applyTransformRef = useRef(applyTransform);

  useEffect(() => {
    applyTransformRef.current = applyTransform;
  });

  const handleCenterOnPlayer = () => {
    const targetScale = currentScaleRef.current;
    currentPanRef.current = { x: 0, y: 0 };
    setIsOffCenter(false);

    Animated.parallel([
      Animated.spring(panAnim, {
        toValue: { x: 0, y: 0 },
        useNativeDriver: true,
        friction: 7,
        tension: 90,
      }),
      Animated.spring(scaleAnim, {
        toValue: targetScale,
        useNativeDriver: true,
        friction: 7,
        tension: 90,
      }),
    ]).start();
  };

  const handleFrameLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      frameSizeRef.current = { width, height };
      applyTransform(
        currentScaleRef.current,
        currentPanRef.current.x,
        currentPanRef.current.y
      );
    }
  };

  const panResponder = useMemo(
    () =>
      // eslint-disable-next-line react-hooks/refs -- PanResponder callbacks run on gestures, not during render.
      PanResponder.create({
        onStartShouldSetPanResponder: () => {
          didDragRef.current = false;
          return false;
        },
        onMoveShouldSetPanResponder: (evt, gestureState) => {
          if (evt.nativeEvent.touches.length >= 2) {
            return true;
          }
          return Math.hypot(gestureState.dx, gestureState.dy) > DRAG_THRESHOLD;
        },
        onPanResponderGrant: (evt) => {
          const touches = evt.nativeEvent.touches;
          if (touches.length >= 2) {
            pinchStartDistRef.current = getTouchDistance(touches);
            pinchStartScaleRef.current = currentScaleRef.current;
            dragStartTouchRef.current = null;
          } else if (touches.length === 1) {
            dragStartTouchRef.current = {
              x: touches[0].pageX,
              y: touches[0].pageY,
            };
            dragStartPanRef.current = { ...currentPanRef.current };
            pinchStartDistRef.current = null;
          }
        },
        onPanResponderMove: (evt, gestureState) => {
          if (Math.hypot(gestureState.dx, gestureState.dy) > DRAG_THRESHOLD) {
            didDragRef.current = true;
          }
          const touches = evt.nativeEvent.touches;

          if (touches.length >= 2) {
            const dist = getTouchDistance(touches);
            if (pinchStartDistRef.current === null) {
              pinchStartDistRef.current = dist;
              pinchStartScaleRef.current = currentScaleRef.current;
            }
            if (pinchStartDistRef.current > 0) {
              const ratio = dist / pinchStartDistRef.current;
              const nextScale = pinchStartScaleRef.current * ratio;
              applyTransformRef.current(
                nextScale,
                currentPanRef.current.x,
                currentPanRef.current.y
              );
            }
            return;
          }

          if (pinchStartDistRef.current !== null && touches.length === 1) {
            pinchStartDistRef.current = null;
            dragStartTouchRef.current = {
              x: touches[0].pageX,
              y: touches[0].pageY,
            };
            dragStartPanRef.current = { ...currentPanRef.current };
            return;
          }

          if (touches.length === 1 && dragStartTouchRef.current) {
            const dx = touches[0].pageX - dragStartTouchRef.current.x;
            const dy = touches[0].pageY - dragStartTouchRef.current.y;
            applyTransformRef.current(
              currentScaleRef.current,
              dragStartPanRef.current.x + dx,
              dragStartPanRef.current.y + dy
            );
          }
        },
        onPanResponderRelease: () => {
          pinchStartDistRef.current = null;
          dragStartTouchRef.current = null;
          setTimeout(() => {
            didDragRef.current = false;
          }, 0);
        },
        onPanResponderTerminate: () => {
          pinchStartDistRef.current = null;
          dragStartTouchRef.current = null;
          didDragRef.current = false;
        },
      }),
    []
  );

  const handleResetView = () => {
    applyTransform(1, 0, 0);
  };

  const handleOpenCamera = async () => {
    setIsCameraOpen(true);
    if (!permission?.granted) {
      await requestPermission();
    }
  };

  const handleTakePhoto = async () => {
    if (!cameraRef.current || isTakingPhoto || !permission?.granted) return;

    try {
      setIsTakingPhoto(true);
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
        skipProcessing: true,
      });
      if (photo?.uri) {
        setLastPhotoUri(photo.uri);
        setPhotoCapturedCount((prev) => prev + 1);
        await onPhotoCaptured?.(photo.uri);
      }
    } finally {
      setIsTakingPhoto(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* 全螢幕地圖舞台 */}
      <View
        style={styles.fullScreenMap}
        onLayout={handleFrameLayout}
        {...panResponder.panHandlers}
      >
        <Animated.View
          style={[
            styles.mapStage,
            {
              transform: [
                { translateX: panAnim.x },
                { translateY: panAnim.y },
                { scale: scaleAnim },
              ],
            },
          ]}
        >
          {/* 道路底圖層 */}
          <Image
            source={require('../../assets/map/roads.png')}
            style={styles.mapImage}
            resizeMode="stretch"
            pointerEvents="none"
          />

          {/* 建築圖層（透明 PNG，與道路同畫布比例） */}
          <Image
            source={require('../../assets/map/buildings.png')}
            style={styles.buildingOverlayImage}
            resizeMode="stretch"
            pointerEvents="none"
          />

          {/* 建築點擊熱區層（對位完成後可將 debugShowBoxes 改為 false） */}
          <BuildingHotspots
            buildings={CAMPUS_BUILDINGS}
            mapWidth={MAP_STAGE_WIDTH}
            mapHeight={MAP_STAGE_HEIGHT}
            selectedBuildingId={selectedBuilding?.id ?? null}
            debugShowBoxes={true}
            onSelectBuilding={(building) => {
              console.log('hit building:', building.id);
              if (!didDragRef.current) {
                setLastViewedBuilding(building);
                setSelectedBuilding(building);
              }
            }}
          />

          {/* 人物固定在地圖正中心（50%, 50%） */}
          <View style={styles.playerMarker} pointerEvents="none">
            <View style={styles.playerPinRing} />
            <Image
              source={require('../../assets/player.png')}
              style={styles.playerSprite}
              resizeMode="contain"
            />
          </View>
        </Animated.View>
      </View>

      {/* 建築歷史介紹彈窗 */}
      <BuildingDetailModal
        visible={selectedBuilding !== null}
        building={selectedBuilding}
        onClose={() => setSelectedBuilding(null)}
      />

      {/* 浮動 HUD 層 */}
      <View style={styles.hudOverlay} pointerEvents="box-none">
        {/* 左上區：玩家資訊條 ＋ 步數框 */}
        <View style={styles.topBar} pointerEvents="box-none">
          <View style={styles.topLeftStack} pointerEvents="box-none">
            <View style={styles.statusPill}>
              <PixelText style={styles.statusText} numberOfLines={1}>
                {username} · {displayScale.toFixed(1)}x
              </PixelText>
            </View>

            <View style={styles.stepPill}>
              <View
                style={[
                  styles.sensorDot,
                  isPedometerAvailable && styles.sensorDotActive,
                ]}
              />
              <PixelText style={styles.stepText}>
                步數 {steps.toLocaleString()}
              </PixelText>
            </View>
          </View>

          <View style={styles.topRightActions}>
            <TouchableOpacity style={styles.miniBtn} onPress={handleResetView}>
              <PixelText style={styles.miniBtnText}>重設</PixelText>
            </TouchableOpacity>
            <TouchableOpacity style={styles.miniBtn} onPress={onLogout}>
              <PixelText style={styles.miniBtnText}>登出</PixelText>
            </TouchableOpacity>
          </View>
        </View>

        {/* 底部列：左下頭像組 ＋ 右下（置中按鈕 + 相機按鈕 + 背包按鈕） */}
        <View style={styles.bottomRow} pointerEvents="box-none">
          <View style={styles.bottomLeftGroup} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.mainAvatarCircle}
              activeOpacity={0.85}
              onPress={onOpenProfile}
            >
              <Image
                source={
                  avatarUri ? { uri: avatarUri } : getAvatarImageSource(avatarId)
                }
                style={styles.mainAvatarImage}
                resizeMode="contain"
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.subAvatarCircle}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="開啟進度式操作指南"
              onPress={() => setShowGuideModal(true)}
            >
              <PixelText style={styles.subAvatarText}>+</PixelText>
            </TouchableOpacity>
          </View>

          <View style={styles.bottomRightGroup} pointerEvents="box-none">
            <TouchableOpacity
              style={[
                styles.locateBtn,
                isOffCenter && styles.locateBtnActive,
              ]}
              activeOpacity={0.85}
              onPress={handleCenterOnPlayer}
            >
              <PixelText
                style={[
                  styles.locateBtnText,
                  isOffCenter && styles.locateBtnTextActive,
                ]}
              >
                {isOffCenter ? '回到位置' : '已置中'}
              </PixelText>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.toolIconBtn}
              activeOpacity={0.82}
              onPress={handleOpenCamera}
            >
              <Image
                source={require('../../assets/相機測試.png')}
                style={styles.toolIconImage}
                resizeMode="contain"
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.toolIconBtn}
              activeOpacity={0.82}
              onPress={onOpenBackpack}
            >
              <Image
                source={require('../../assets/背包測試.png')}
                style={styles.toolIconImage}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <Modal
        visible={showGuideModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowGuideModal(false)}
      >
        <View style={styles.guideModalOverlay}>
          <View style={styles.guideModalCard}>
            <PixelText style={styles.guideModalTitle}>進度式操作指南</PixelText>
            <View style={styles.guideCurrentBox}>
              <PixelText style={styles.guideCurrentTitle}>
                {guideContent.title}
              </PixelText>
              <PixelText style={styles.guideCurrentText}>
                {guideContent.text}
              </PixelText>
            </View>

            <TouchableOpacity
              style={styles.guideToggleBtn}
              activeOpacity={0.85}
              onPress={() => setShowFullGuide((prev) => !prev)}
            >
              <PixelText style={styles.guideToggleText}>
                {showFullGuide ? '只看目前階段' : '查看完整操作說明'}
              </PixelText>
            </TouchableOpacity>

            {showFullGuide ? (
              <ScrollView
                style={styles.guideFullList}
                contentContainerStyle={styles.guideFullListContent}
              >
                {[
                  '1. 走路累積步數：使用步數 HUD，達到 10 步後進入建築探索。',
                  '2. 點擊建築：查看條件、摘要與線索；目前建築資料有 fogCleared 與 unlocked 狀態。',
                  '3. 現場拍照：從右下角相機拍攝，照片會出現在背包相簿。',
                  '4. 解鎖校史故事：已查看建築的 unlocked 與 historyStory 有內容時，可閱讀故事。',
                ].map((item) => (
                  <PixelText key={item} style={styles.guideFullItem}>
                    {item}
                  </PixelText>
                ))}
                <PixelText style={styles.guideFieldNote}>
                  判斷欄位：steps、lastViewedBuilding、
                  capturedPhotosCount、lastViewedBuilding.unlocked、
                  lastViewedBuilding.historyStory。沒有對應資料時會顯示友善預設提示。
                </PixelText>
              </ScrollView>
            ) : null}

            <TouchableOpacity
              style={styles.guideCloseBtn}
              activeOpacity={0.85}
              onPress={() => setShowGuideModal(false)}
            >
              <PixelText style={styles.guideCloseText}>關閉指南</PixelText>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 全螢幕真實相機 Modal */}
      <Modal
        visible={isCameraOpen}
        animationType="slide"
        onRequestClose={() => setIsCameraOpen(false)}
      >
        <View style={styles.fullCameraContainer}>
          <StatusBar barStyle="light-content" />

          {/* 全螢幕鏡頭取景區 */}
          <View style={styles.fullViewfinder}>
            {!permission?.granted ? (
              <View style={styles.permissionBox}>
                <PixelText style={styles.viewfinderHint}>
                  需要相機權限才能開啟全螢幕鏡頭
                </PixelText>
                <TouchableOpacity
                  style={styles.permissionBtn}
                  activeOpacity={0.85}
                  onPress={requestPermission}
                >
                  <PixelText style={styles.permissionBtnText}>
                    授權相機
                  </PixelText>
                </TouchableOpacity>
              </View>
            ) : (
              <CameraView
                ref={cameraRef}
                style={styles.cameraPreview}
                facing="back"
              />
            )}

            {/* 頂部浮動導覽列 */}
            <View style={styles.fullCameraTopBar}>
              <TouchableOpacity
                style={styles.cameraSecondaryBtn}
                activeOpacity={0.85}
                onPress={() => setIsCameraOpen(false)}
              >
                <PixelText style={styles.cameraSecondaryBtnText}>← 地圖</PixelText>
              </TouchableOpacity>

              <PixelText style={styles.fullCameraTitle}>探索相機</PixelText>

              <View style={styles.countBadge}>
                <PixelText style={styles.countBadgeText}>
                  {photoCapturedCount} 張
                </PixelText>
              </View>
            </View>
          </View>

          {/* 底部控制列 */}
          <View style={styles.fullCameraBottomBar}>
            <View style={styles.thumbSlot}>
              {lastPhotoUri ? (
                <Image
                  source={{ uri: lastPhotoUri }}
                  style={styles.lastPhotoThumb}
                  resizeMode="cover"
                />
              ) : (
                <PixelText style={styles.thumbPlaceholder}>無</PixelText>
              )}
            </View>

            <TouchableOpacity
              style={[
                styles.snapBtn,
                (!permission?.granted || isTakingPhoto) && styles.snapBtnDisabled,
              ]}
              activeOpacity={0.85}
              disabled={!permission?.granted || isTakingPhoto}
              onPress={handleTakePhoto}
            >
              <PixelText style={styles.snapBtnText}>
                {isTakingPhoto ? '拍攝中...' : '拍 照'}
              </PixelText>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cameraSecondaryBtn}
              activeOpacity={0.85}
              onPress={() => setIsCameraOpen(false)}
            >
              <PixelText style={styles.cameraSecondaryBtnText}>關 閉</PixelText>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#DFE3EA',
  },
  fullScreenMap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapStage: {
    width: MAP_STAGE_WIDTH,
    height: MAP_STAGE_HEIGHT,
  },
  mapImage: {
    width: '100%',
    height: '100%',
  },
  buildingOverlayImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
    zIndex: 10,
  },
  playerMarker: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 64,
    height: 76,
    marginLeft: -32,
    marginTop: -64,
    alignItems: 'center',
    justifyContent: 'flex-end',
    zIndex: 30,
  },
  playerPinRing: {
    position: 'absolute',
    bottom: 2,
    width: 32,
    height: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(217, 72, 72, 0.32)',
    borderWidth: 2,
    borderColor: '#D94848',
  },
  playerSprite: {
    width: 56,
    height: 56,
    marginBottom: 6,
  },
  hudOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'space-between',
    paddingTop: 48,
    paddingBottom: 28,
    paddingHorizontal: 16,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  topLeftStack: {
    maxWidth: '64%',
    gap: 8,
    alignItems: 'flex-start',
  },
  statusPill: {
    backgroundColor: 'rgba(236, 238, 242, 0.95)',
    borderWidth: 3,
    borderColor: '#2E3440',
    borderRadius: 0,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#2E3440',
  },
  stepPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#4A5162',
    borderBottomWidth: 5,
    borderRadius: 0,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  sensorDot: {
    width: 8,
    height: 8,
    backgroundColor: '#9AA3B2',
  },
  sensorDotActive: {
    backgroundColor: '#3B9E63',
  },
  stepText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#2E3440',
  },
  topRightActions: {
    flexDirection: 'row',
    gap: 8,
  },
  miniBtn: {
    backgroundColor: 'rgba(236, 238, 242, 0.94)',
    borderWidth: 2.5,
    borderColor: '#2E3440',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  miniBtnText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#2E3440',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  bottomLeftGroup: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  mainAvatarCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: '#FFF9EC',
    borderWidth: 4,
    borderColor: '#1E2229',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainAvatarImage: {
    width: '86%',
    height: '86%',
  },
  subAvatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderWidth: 3,
    borderColor: '#1E2229',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  subAvatarText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#2E3440',
  },
  guideModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(30, 34, 41, 0.55)',
    paddingHorizontal: 24,
  },
  guideModalCard: {
    width: '100%',
    maxHeight: '82%',
    backgroundColor: '#FFFFFF',
    borderWidth: 4,
    borderColor: '#2E3440',
    borderBottomWidth: 8,
    padding: 18,
    gap: 12,
  },
  guideModalTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#2E3440',
    textAlign: 'center',
  },
  guideCurrentBox: {
    backgroundColor: '#DFE3EA',
    borderWidth: 3,
    borderColor: '#7B8494',
    padding: 14,
    gap: 8,
  },
  guideCurrentTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#2E3440',
  },
  guideCurrentText: {
    fontSize: 12,
    lineHeight: 19,
    color: '#4A5162',
  },
  guideToggleBtn: {
    backgroundColor: '#F3C969',
    borderWidth: 3,
    borderColor: '#2E3440',
    paddingVertical: 10,
    alignItems: 'center',
  },
  guideToggleText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#2E3440',
  },
  guideFullList: {
    maxHeight: 250,
  },
  guideFullListContent: {
    gap: 10,
  },
  guideFullItem: {
    fontSize: 12,
    lineHeight: 19,
    color: '#4A5162',
  },
  guideFieldNote: {
    fontSize: 11,
    lineHeight: 18,
    color: '#636B7E',
    backgroundColor: '#ECEEF2',
    padding: 10,
  },
  guideCloseBtn: {
    backgroundColor: '#5C667A',
    borderWidth: 3,
    borderColor: '#2E3440',
    paddingVertical: 11,
    alignItems: 'center',
  },
  guideCloseText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  bottomRightGroup: {
    alignItems: 'flex-end',
    gap: 10,
  },
  locateBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 3,
    borderColor: '#2E3440',
    borderBottomWidth: 5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  locateBtnActive: {
    backgroundColor: '#FFF3D6',
    borderColor: '#1E2229',
  },
  locateBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#2E3440',
    letterSpacing: 1,
  },
  locateBtnTextActive: {
    color: '#B83B3B',
  },
  toolIconBtn: {
    width: 72,
    height: 72,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toolIconImage: {
    width: '100%',
    height: '100%',
  },
  fullCameraContainer: {
    flex: 1,
    backgroundColor: '#1E2229',
  },
  fullViewfinder: {
    flex: 1,
    backgroundColor: '#1E2229',
    position: 'relative',
  },
  cameraPreview: {
    width: '100%',
    height: '100%',
  },
  fullCameraTopBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 50,
    paddingBottom: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(30, 34, 41, 0.65)',
    borderBottomWidth: 2,
    borderBottomColor: '#4A5162',
  },
  fullCameraTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#F8F9FA',
    letterSpacing: 1.5,
  },
  countBadge: {
    backgroundColor: '#ECEEF2',
    borderWidth: 2,
    borderColor: '#2E3440',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#2E3440',
  },
  permissionBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    gap: 14,
  },
  viewfinderHint: {
    fontSize: 13,
    color: '#DFE3EA',
    textAlign: 'center',
  },
  permissionBtn: {
    backgroundColor: '#5C667A',
    borderWidth: 2.5,
    borderColor: '#F8F9FA',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  permissionBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#F8F9FA',
  },
  fullCameraBottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 14,
    paddingBottom: 30,
    paddingHorizontal: 16,
    backgroundColor: '#ECEEF2',
    borderTopWidth: 3,
    borderTopColor: '#2E3440',
  },
  thumbSlot: {
    width: 48,
    height: 48,
    backgroundColor: '#DFE3EA',
    borderWidth: 2.5,
    borderColor: '#2E3440',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  thumbPlaceholder: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#7B8494',
  },
  lastPhotoThumb: {
    width: '100%',
    height: '100%',
  },
  snapBtn: {
    flex: 1,
    backgroundColor: '#5C667A',
    borderWidth: 3,
    borderColor: '#2E3440',
    borderBottomWidth: 5,
    paddingVertical: 12,
    alignItems: 'center',
  },
  snapBtnDisabled: {
    opacity: 0.5,
  },
  snapBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#F8F9FA',
    letterSpacing: 3,
  },
  cameraSecondaryBtn: {
    backgroundColor: '#D4D9E2',
    borderWidth: 2.5,
    borderColor: '#4A5162',
    borderBottomWidth: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraSecondaryBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#2E3440',
    letterSpacing: 1,
  },
});
