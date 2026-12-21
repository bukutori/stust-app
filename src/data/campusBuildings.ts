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
  /** 預留給後續迷霧與解鎖機制；迷霧全開第一版先設為 true */
  fogCleared: boolean;
  unlocked: boolean;
  /** 預留給第二階段的三種解鎖條件（步數／撿文物人物／拍照上傳） */
  conditions?: UnlockCondition[];
}

/**
 * 第一版：迷霧全開、每棟建築可直接點擊看歷史資料。
 * xRatio / yRatio 對照你匯出的 roads.png、buildings.png 畫布比例微調即可。
 */
export const CAMPUS_BUILDINGS: CampusBuilding[] = [
  {
    id: 'stust-main-gate',
    name: '南台正門廣場',
    shortName: '正門',
    category: 'landmark',
    summary: '校園探索起點，連接主要幹道與迎新動線。',
    historyStory:
      '南台科技大學自創校以來逐步擴展校園腹地，正門區域見證了歷屆師生通勤、社團迎新與大型校慶活動的變遷。',
    rewardLabel: '徽章：初入南台',
    xRatio: 0.52,
    yRatio: 0.78,
    widthRatio: 0.22,
    heightRatio: 0.11,
    fogCleared: true,
    unlocked: true,
    conditions: [
      { type: 'steps', label: '累積步行 500 步', target: 500, current: 0 },
    ],
  },
  {
    id: 'stust-library',
    name: '圖書館與資訊核心區',
    shortName: '圖書館',
    category: 'library',
    summary: '校內重要閱讀與數位學習空間。',
    historyStory:
      '隨著資訊化與跨領域教學發展，圖書館不僅承載紙本館藏，也成為專題討論、自修備考與數位資源檢索的重要據點。',
    rewardLabel: '文物：舊書籤殘片',
    xRatio: 0.44,
    yRatio: 0.44,
    widthRatio: 0.14,
    heightRatio: 0.11,
    fogCleared: true,
    unlocked: true,
    conditions: [
      { type: 'collect', label: '撿取 2 個指定文物／人物', target: 2, current: 0 },
    ],
  },
  {
    id: 'stust-engineering',
    name: '工學院／資工教學區',
    shortName: '工學院',
    category: 'teaching',
    summary: '實驗室與專題製作密集的教學區塊。',
    historyStory:
      '此區聚集了實作教室與專題基地，許多學生在這裡完成程式除錯、硬體測試與期末發表，是校園中最常亮燈的角落之一。',
    rewardLabel: '徽章：除錯勇者',
    xRatio: 0.67,
    yRatio: 0.46,
    widthRatio: 0.16,
    heightRatio: 0.12,
    fogCleared: true,
    unlocked: true,
    conditions: [
      { type: 'photo', label: '於現場拍照上傳', target: 1, current: 0 },
    ],
  },
];

export const getBuildingById = (id: string): CampusBuilding | undefined =>
  CAMPUS_BUILDINGS.find((building) => building.id === id);
