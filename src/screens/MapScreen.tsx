import React, { useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
  StatusBar,
  Dimensions,
  PanResponder,
  Animated,
  LayoutChangeEvent,
} from 'react-native';
import { AvatarId } from './LoginScreen';
import { getAvatarImageSource } from './RegisterScreen';

interface MapScreenProps {
  username: string;
  avatarId?: AvatarId;
  onOpenProfile: () => void;
  onLogout: () => void;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// 地圖原始比例 960 x 1800（寬 : 高 = 8 : 15）
const MAP_ASPECT_RATIO = 960 / 1800;

// 以「寬度至少蓋滿螢幕、高度也至少蓋滿螢幕」為基準放大，保留 960x1800 直向比例
const BASE_WIDTH_FOR_COVER = Math.max(
  SCREEN_WIDTH * 1.4,
  SCREEN_HEIGHT * MAP_ASPECT_RATIO * 1.4
);
const MAP_STAGE_WIDTH = BASE_WIDTH_FOR_COVER;
const MAP_STAGE_HEIGHT = MAP_STAGE_WIDTH / MAP_ASPECT_RATIO;

// 縮放上限；下限會動態確保「寬高都 >= 全螢幕」
const USER_MIN_SCALE = 1.0;
const MAX_SCALE = 2.5;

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
  onOpenProfile,
  onLogout,
}: MapScreenProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const panAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  const currentScaleRef = useRef(1);
  const currentPanRef = useRef({ x: 0, y: 0 });
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef(1);
  const dragStartTouchRef = useRef<{ x: number; y: number } | null>(null);
  const dragStartPanRef = useRef({ x: 0, y: 0 });

  const frameSizeRef = useRef({ width: SCREEN_WIDTH, height: SCREEN_HEIGHT });
  const [displayScale, setDisplayScale] = useState(1);
  const [isOffCenter, setIsOffCenter] = useState(false);

  // 算出「寬高都完全蓋住全螢幕」的最小縮放倍率，避免縮小露底色
  const getEffectiveMinScale = () => {
    const frameW = Math.max(1, frameSizeRef.current.width);
    const frameH = Math.max(1, frameSizeRef.current.height);
    const coverScaleX = frameW / MAP_STAGE_WIDTH;
    const coverScaleY = frameH / MAP_STAGE_HEIGHT;
    const coverMinScale = Math.max(coverScaleX, coverScaleY);
    return Math.min(MAX_SCALE, Math.max(USER_MIN_SCALE, coverMinScale));
  };

  // 依照長形地圖（960x1800）縮放後的實際寬高計算可拖曳邊界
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

  // 平滑將視角拉回人物所在位置（地圖中心），並保留目前縮放倍率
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

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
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
      onPanResponderMove: (evt) => {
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
            applyTransform(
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
          applyTransform(
            currentScaleRef.current,
            dragStartPanRef.current.x + dx,
            dragStartPanRef.current.y + dy
          );
        }
      },
      onPanResponderRelease: () => {
        pinchStartDistRef.current = null;
        dragStartTouchRef.current = null;
      },
      onPanResponderTerminate: () => {
        pinchStartDistRef.current = null;
        dragStartTouchRef.current = null;
      },
    })
  ).current;

  const handleResetView = () => {
    applyTransform(1, 0, 0);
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
          <Image
            source={require('../../assets/stust-map-2.png')}
            style={styles.mapImage}
            resizeMode="stretch"
          />

          {/* 人物固定在地圖正中心（50%, 50%），免 GPS */}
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

      {/* 浮動 HUD 層：box-none 讓沒按到按鈕的地方仍可操作地圖 */}
      <View style={styles.hudOverlay} pointerEvents="box-none">
        {/* 左上：玩家／任務提示條 */}
        <View style={styles.topBar} pointerEvents="box-none">
          <View style={styles.statusPill}>
            <Text style={styles.statusText} numberOfLines={1}>
              {username} · {displayScale.toFixed(1)}x
            </Text>
          </View>

          <View style={styles.topRightActions}>
            <TouchableOpacity style={styles.miniBtn} onPress={handleResetView}>
              <Text style={styles.miniBtnText}>重設</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.miniBtn} onPress={onLogout}>
              <Text style={styles.miniBtnText}>登出</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 底部列：左下角色圈圈 ＋ 右下「回到位置」按鈕 */}
        <View style={styles.bottomRow} pointerEvents="box-none">
          <View style={styles.bottomLeftGroup} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.mainAvatarCircle}
              activeOpacity={0.85}
              onPress={onOpenProfile}
            >
              <Image
                source={getAvatarImageSource(avatarId)}
                style={styles.mainAvatarImage}
                resizeMode="contain"
              />
            </TouchableOpacity>

            <View style={styles.subAvatarCircle}>
              <Text style={styles.subAvatarText}>+</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.locateBtn,
              isOffCenter && styles.locateBtnActive,
            ]}
            activeOpacity={0.85}
            onPress={handleCenterOnPlayer}
          >
            <Text
              style={[
                styles.locateBtnText,
                isOffCenter && styles.locateBtnTextActive,
              ]}
            >
              {isOffCenter ? '回到位置' : '已置中'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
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
    alignItems: 'center',
  },
  statusPill: {
    maxWidth: '62%',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 3,
    borderColor: '#2E3440',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  statusText: {
    fontSize: 12,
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
  locateBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 3,
    borderColor: '#2E3440',
    borderBottomWidth: 5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 4,
  },
  locateBtnActive: {
    backgroundColor: '#FFF3D6',
    borderColor: '#1E2229',
  },
  locateBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#2E3440',
    letterSpacing: 1,
  },
  locateBtnTextActive: {
    color: '#B83B3B',
  },
});