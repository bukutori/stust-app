import React, { useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { CampusBuilding } from '../data/campusBuildings';

interface BuildingDetailModalProps {
  visible: boolean;
  building: CampusBuilding | null;
  onClose: () => void;
}

const CATEGORY_LABEL: Record<CampusBuilding['category'], string> = {
  teaching: '教學區',
  library: '圖書資訊',
  dorm: '住宿空間',
  landmark: '校園地標',
  sports: '運動場域',
};

const STORY_IMAGE_URIS: Record<string, string> = {
  'bldg-wind-court':
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQuYCyHGHmsQfSVR0KJClFJ6CyykcK8uFK3a_1CBX_QxfuTSguo9kDL6Sk&s=10',
  'bldg-e': 'https://lis.stust.edu.tw/Sysid/lis/images/info.jpg',
  'bldg-d':
    'https://megapx-assets.dcard.tw/images/511f7058-93b6-44ec-b89c-9da50af4aa5f/1280.jpeg',
  'bldg-a':
    'https://megapx-assets.dcard.tw/images/53116976-fc9f-484e-adb8-fc35f9500a26/1280.jpeg',
  'bldg-c':
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQab13BWWErVHeHyGa3-jyUtDg2TrqMdAB8_16prpDlt-sScQF13sWaQlSQ&s=10',
  'bldg-k': 'https://www.stust.edu.tw/tc/images/unit/acad_k.jpg',
  'bldg-b': 'https://miro.medium.com/v2/resize:fit:1400/0*WHuDdkYilYcjNxfn.jpg',
  'bldg-i': 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTcusP0Ui4b3Yi29x26ZzdJEZfEV47d9NFSmJhXRfr62qg5juA44XHjWic&s=10',
  'bldg-j': 'https://live.staticflickr.com/3020/2813026989_a5bbe6149f_b.jpg',
  'bldg-s': 'https://www.stust.edu.tw/tc/images/unit/acad_s.jpg',
  'bldg-z': 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQH6i3ym_jthfbz-n41X3V9gbjJN4zKw7bcrQMGfFPxrA&s',
  'bldg-l': 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRM69cozEqz8p5kIgkWAq2ZPxq_zE74XbhxRsWhc08ay_QOJyreY7SfU4Q&s=10',
  'bldg-q': 'https://car-mech.stust.edu.tw/Sysid/car/DSC08585.JPG',
  'bldg-r': 'https://car-mech.stust.edu.tw/Sysid/car/R1.jpg',
  'bldg-v': 'https://attach.mobile01.com/attach/201411/mobile01-a95b095745ab3e3c4d0a4bfd35229eb8.jpg',
  'bldg-m': 'https://genedu.stust.edu.tw/Sysid/genedu/images/%E7%AB%99%E5%85%A7%E7%94%A8%E5%9C%96/%E4%BA%BA%E6%96%87%E8%97%9D%E8%A1%93%E5%A4%A7%E6%A8%93.jpg',
  'bldg-u': 'https://epc.stust.edu.tw/Sysid/epc/%E8%A1%9B%E7%94%9F%E4%BF%9D%E5%81%A5%E7%B5%84/files/heal/AED/image011.png',
  'bldg-g': 'https://megapx-assets.dcard.tw/images/97bcbea0-6422-4af4-98c8-a42e286ea898/1280.jpeg',
  'bldg-h6': 'https://portal.stust.edu.tw/giving/images/img-p4.jpg',
  'bldg-h1': 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRc07UKQutTgzRfxENIjVV6ENtCdh9rGDdv97fMUQllPw&s',
  'bldg-h2': 'https://dorm-osa.stust.edu.tw/Sysid/dorm/IMG_3912.JPG',
  'bldg-f': 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQESfH7ZzJNLQffa8uUPxeLXSFUX1tYbY7MBZRlnkZr6R3qfWf868n0Dk0&s=10',
  'bldg-y': 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSIVwMznfwN5lh-PV52eggosIy5gSPMH2edzFYbtQ3FtiTHN8-v_6HTBNko&s=10',
  'bldg-n': 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ1r2ywdc6E5EsyqH2mMEx1rFPMFDAM9YZAphFZofoqJMSYO34sppkpj0Q2&s=10',
  'bldg-t': 'https://megapx-assets.dcard.tw/images/f3c3982b-9602-4031-ad20-ae1fb9ccdff3/1280.jpeg',
  'bldg-w': 'https://file.popworld.cc/file/guide_image/109901_60a5c8b259f05.jpg'
};

export const BuildingDetailModal: React.FC<BuildingDetailModalProps> = ({
  visible,
  building,
  onClose,
}) => {
  const [loadedStoryImage, setLoadedStoryImage] = useState<{
    uri: string;
    aspectRatio: number;
  } | null>(null);

  if (!building) {
    return null;
  }

  const isUnlocked = building.unlocked;
  const storyImageUri = STORY_IMAGE_URIS[building.id] ?? null;
  const storyImageAspectRatio =
    loadedStoryImage?.uri === storyImageUri
      ? loadedStoryImage.aspectRatio
      : 1.5;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.headerTextGroup}>
              <Text style={styles.categoryTag}>
                {CATEGORY_LABEL[building.category]}
              </Text>
              <Text style={styles.title}>{building.name}</Text>
            </View>
            <Pressable
              hitSlop={8}
              onPress={onClose}
              style={styles.closeButton}
            >
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.summary}>{building.summary}</Text>

            <View style={styles.section}>
              {storyImageUri && (
                <Image
                  source={{ uri: storyImageUri }}
                  style={[styles.storyImage, { aspectRatio: storyImageAspectRatio }]}
                  resizeMode="contain"
                  accessibilityLabel={`${building.name}圖片`}
                  onLoad={({ nativeEvent: { source } }) => {
                    if (source.width > 0 && source.height > 0) {
                      setLoadedStoryImage({
                        uri: storyImageUri,
                        aspectRatio: source.width / source.height,
                      });
                    }
                  }}
                />
              )}
              <Text style={styles.sectionTitle}>歷史與故事</Text>
              <Text style={styles.storyText}>
                {isUnlocked
                  ? building.historyStory
                  : '此區域尚在探索中，達成解鎖條件後即可閱讀完整歷史故事。'}
              </Text>
            </View>

            {building.rewardLabel && (
              <View style={styles.rewardBox}>
                <Text style={styles.rewardLabel}>探索獎勵</Text>
                <Text style={styles.rewardValue}>{building.rewardLabel}</Text>
              </View>
            )}

            {building.conditions && building.conditions.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>解鎖條件（預留）</Text>
                {building.conditions.map((cond, index) => (
                  <View key={`${cond.type}-${index}`} style={styles.conditionRow}>
                    <Text style={styles.conditionText}>{cond.label}</Text>
                    <Text style={styles.conditionProgress}>
                      {cond.current ?? 0} / {cond.target}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>

          <Pressable onPress={onClose} style={styles.actionButton}>
            <Text style={styles.actionButtonText}>返回地圖</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '80%',
    backgroundColor: '#FFFDF7',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#2D3748',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#EDF2F7',
    borderBottomWidth: 1.5,
    borderBottomColor: '#CBD5E0',
  },
  headerTextGroup: {
    flex: 1,
    paddingRight: 12,
  },
  categoryTag: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2B6CB0',
    marginBottom: 4,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: '#1A202C',
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2D3748',
  },
  body: {
    flexGrow: 0,
  },
  bodyContent: {
    padding: 18,
    gap: 14,
  },
  summary: {
    fontSize: 14,
    lineHeight: 21,
    color: '#4A5568',
    fontWeight: '600',
  },
  section: {
    gap: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#2D3748',
  },
  storyImage: {
    width: '100%',
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
  },
  storyText: {
    fontSize: 15,
    lineHeight: 23,
    color: '#1A202C',
  },
  rewardBox: {
    backgroundColor: '#F0FFF4',
    borderWidth: 1,
    borderColor: '#9AE6B4',
    borderRadius: 10,
    padding: 12,
    gap: 2,
  },
  rewardLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#276749',
  },
  rewardValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#22543D',
  },
  conditionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F7FAFC',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  conditionText: {
    fontSize: 13,
    color: '#2D3748',
  },
  conditionProgress: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4A5568',
  },
  actionButton: {
    margin: 16,
    marginTop: 4,
    backgroundColor: '#2B6CB0',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
