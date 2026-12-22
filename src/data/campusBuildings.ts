export type UnlockConditionType = 'steps' | 'collect' | 'photo';

export interface UnlockCondition {
  type: UnlockConditionType;
  label: string;
  target: number;
  current?: number;
}

export interface CampusBuilding {
  id: string;
  name: string;
  shortName: string;
  category: 'teaching' | 'library' | 'dorm' | 'landmark' | 'sports';
  summary: string;
  historyStory: string;
  rewardLabel?: string;
  /** 相對地圖寬高的中心點比例（0 ~ 1） */
  xRatio: number;
  yRatio: number;
  /** 熱區寬高比例（0 ~ 1），方便跟著底圖縮放 */
  widthRatio: number;
  heightRatio: number;
  /** 斜向建築微調角度（度），供 BuildingHotspots 跟著旋轉 */
  rotationDeg?: number;
  /** 預留給後續迷霧與解鎖機制；迷霧全開第一版先設為 true */
  fogCleared: boolean;
  unlocked: boolean;
  /** 預留給第二階段的三種解鎖條件 */
  conditions?: UnlockCondition[];
}

const makeEmptyBuilding = (
  partial: Pick<
    CampusBuilding,
    | 'id'
    | 'name'
    | 'shortName'
    | 'category'
    | 'xRatio'
    | 'yRatio'
    | 'widthRatio'
    | 'heightRatio'
  > & { rotationDeg?: number }
): CampusBuilding => ({
  ...partial,
  summary: '',
  historyStory: '',
  rewardLabel: '',
  fogCleared: true,
  unlocked: true,
  conditions: [],
});

export const CAMPUS_BUILDINGS: CampusBuilding[] = [
  // 左側區塊
  makeEmptyBuilding({ id: 'bldg-i', name: 'I 棟', shortName: 'I', category: 'teaching', xRatio: 0.162, yRatio: 0.304, widthRatio: 0.087, heightRatio: 0.068 }),
  makeEmptyBuilding({ id: 'bldg-j', name: 'J 棟', shortName: 'J', category: 'teaching', xRatio: 0.165, yRatio: 0.36, widthRatio: 0.09, heightRatio: 0.04 }),
  makeEmptyBuilding({ id: 'bldg-s', name: 'S 棟', shortName: 'S', category: 'teaching', xRatio: 0.168, yRatio: 0.425, widthRatio: 0.075, heightRatio: 0.089 }),
  makeEmptyBuilding({ id: 'bldg-a', name: 'A 棟', shortName: 'A', category: 'teaching', xRatio: 0.28, yRatio: 0.335, widthRatio: 0.09, heightRatio: 0.03 }),
  makeEmptyBuilding({ id: 'bldg-b', name: 'B 棟', shortName: 'B', category: 'teaching', xRatio: 0.28, yRatio: 0.365, widthRatio: 0.09, heightRatio: 0.03 }),
  makeEmptyBuilding({ id: 'bldg-c', name: 'C 棟', shortName: 'C', category: 'teaching', xRatio: 0.28, yRatio: 0.393, widthRatio: 0.09, heightRatio: 0.03 }),
  makeEmptyBuilding({ id: 'bldg-d', name: 'D 棟', shortName: 'D', category: 'teaching', xRatio: 0.28, yRatio: 0.423, widthRatio: 0.09, heightRatio: 0.03 }),
  makeEmptyBuilding({ id: 'bldg-z', name: 'Z 棟', shortName: 'Z', category: 'teaching', xRatio: 0.305, yRatio: 0.462, widthRatio: 0.04, heightRatio: 0.03 }),

  // 中央偏左／中軸
  makeEmptyBuilding({ id: 'bldg-k', name: 'K 棟', shortName: 'K', category: 'library', xRatio: 0.395, yRatio: 0.345, widthRatio: 0.095, heightRatio: 0.07 }),
  makeEmptyBuilding({ id: 'bldg-l', name: 'L 棟', shortName: 'L', category: 'teaching', xRatio: 0.4, yRatio: 0.4, widthRatio: 0.095, heightRatio: 0.068 }),
  makeEmptyBuilding({ id: 'bldg-e', name: 'E 棟', shortName: 'E', category: 'teaching', xRatio: 0.405, yRatio: 0.505, widthRatio: 0.1, heightRatio: 0.063 }),
  makeEmptyBuilding({ id: 'bldg-m', name: 'M 棟', shortName: 'M', category: 'teaching', xRatio: 0.41, yRatio: 0.565, widthRatio: 0.09, heightRatio: 0.038, rotationDeg: -15 }),
  makeEmptyBuilding({ id: 'bldg-u', name: 'U 棟', shortName: 'U', category: 'teaching', xRatio: 0.468, yRatio: 0.6, widthRatio: 0.07, heightRatio: 0.058, rotationDeg: -15 }),
  makeEmptyBuilding({ id: 'bldg-g', name: 'G 棟', shortName: 'G', category: 'landmark', xRatio: 0.615, yRatio: 0.62, widthRatio: 0.175, heightRatio: 0.036, rotationDeg: -19 }),

  // 北側／東北側
  makeEmptyBuilding({ id: 'bldg-q', name: 'Q 棟', shortName: 'Q', category: 'teaching', xRatio: 0.49, yRatio: 0.28, widthRatio: 0.1, heightRatio: 0.03, rotationDeg: -4 }),
  makeEmptyBuilding({ id: 'bldg-r', name: 'R 棟', shortName: 'R', category: 'teaching', xRatio: 0.565, yRatio: 0.315, widthRatio: 0.054, heightRatio: 0.03 }),
  makeEmptyBuilding({ id: 'bldg-v', name: 'V 棟', shortName: 'V', category: 'teaching', xRatio: 0.64, yRatio: 0.31, widthRatio: 0.08, heightRatio: 0.03, rotationDeg: -28 }),
  makeEmptyBuilding({ id: 'bldg-n', name: 'N 棟', shortName: 'N', category: 'teaching', xRatio: 0.645, yRatio: 0.405, widthRatio: 0.09, heightRatio: 0.05, rotationDeg: -16 }),
  makeEmptyBuilding({ id: 'bldg-y', name: 'Y 棟', shortName: 'Y', category: 'teaching', xRatio: 0.675, yRatio: 0.448, widthRatio: 0.11, heightRatio: 0.04, rotationDeg: -16 }),
  makeEmptyBuilding({ id: 'bldg-t', name: 'T 棟', shortName: 'T', category: 'teaching', xRatio: 0.785, yRatio: 0.385, widthRatio: 0.100, heightRatio: 0.060, rotationDeg: -18 }),
  makeEmptyBuilding({ id: 'bldg-w', name: 'W 棟', shortName: 'W', category: 'teaching', xRatio: 0.888, yRatio: 0.355, widthRatio: 0.095, heightRatio: 0.052, rotationDeg: -20 }),

  // 右下／運動與出入口區
  makeEmptyBuilding({ id: 'bldg-f', name: 'F 棟', shortName: 'F', category: 'teaching', xRatio: 0.695, yRatio: 0.525, widthRatio: 0.055, heightRatio: 0.065, rotationDeg: -19 }),
  makeEmptyBuilding({ id: 'bldg-h2', name: 'H2 棟', shortName: 'H2', category: 'sports', xRatio: 0.73, yRatio: 0.575, widthRatio: 0.048, heightRatio: 0.036, rotationDeg: -19 }),
  makeEmptyBuilding({ id: 'bldg-wind-court', name: '風雨球場', shortName: '球場', category: 'sports', xRatio: 0.768, yRatio: 0.53, widthRatio: 0.07, heightRatio: 0.11, rotationDeg: -20 }),
  makeEmptyBuilding({ id: 'bldg-h6', name: 'H6 棟', shortName: 'H6', category: 'sports', xRatio: 0.49, yRatio: 0.74, widthRatio: 0.06, heightRatio: 0.14, rotationDeg: -8 }),
  makeEmptyBuilding({ id: 'bldg-h1', name: 'H1 棟', shortName: 'H1', category: 'sports', xRatio: 0.81, yRatio: 0.671, widthRatio: 0.055, heightRatio: 0.085, rotationDeg: -17 }),
];

export const getBuildingById = (id: string): CampusBuilding | undefined =>
  CAMPUS_BUILDINGS.find((building) => building.id === id);
