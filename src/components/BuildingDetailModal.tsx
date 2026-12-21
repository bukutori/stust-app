import React from 'react';
import {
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

export const BuildingDetailModal: React.FC<BuildingDetailModalProps> = ({
  visible,
  building,
  onClose,
}) => {
  if (!building) {
    return null;
  }

  const isUnlocked = building.unlocked;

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
