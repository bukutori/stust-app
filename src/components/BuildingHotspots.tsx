import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { CampusBuilding } from '../data/campusBuildings';

interface BuildingHotspotsProps {
  buildings: CampusBuilding[];
  mapWidth: number;
  mapHeight: number;
  selectedBuildingId?: string | null;
  /** 對位草圖時可開起半透明框與短名，正式看圖時設為 false */
  debugShowBoxes?: boolean;
  onSelectBuilding: (building: CampusBuilding) => void;
}

export const BuildingHotspots: React.FC<BuildingHotspotsProps> = ({
  buildings,
  mapWidth,
  mapHeight,
  selectedBuildingId,
  debugShowBoxes = true,
  onSelectBuilding,
}) => {
  if (mapWidth <= 0 || mapHeight <= 0) {
    return null;
  }

  return (
    <View style={styles.layer} pointerEvents="box-none">
      {buildings.map((building) => {
        const width = building.widthRatio * mapWidth;
        const height = building.heightRatio * mapHeight;
        const left = building.xRatio * mapWidth - width / 2;
        const top = building.yRatio * mapHeight - height / 2;
        const isSelected = building.id === selectedBuildingId;

        return (
          <Pressable
            key={building.id}
            hitSlop={8}
            onPress={() => {
              console.log('[HOTSPOT PRESS]', building.id);
              onSelectBuilding(building);
            }}
            style={({ pressed }) => [
              styles.hotspot,
              { left, top, width, height },
              {
                transform: [
                  { rotate: `${building.rotationDeg ?? 0}deg` },
                ],
              },
              debugShowBoxes && styles.debugBox,
              isSelected && styles.selectedBox,
              pressed && styles.pressedBox,
            ]}
          >
            {debugShowBoxes && (
              <View style={styles.labelBadge}>
                <Text style={styles.labelText} numberOfLines={1}>
                  {building.shortName}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    zIndex: 20,
  },
  hotspot: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
  },
  debugBox: {
    backgroundColor: 'rgba(255, 215, 0, 0.22)',
    borderWidth: 1.5,
    borderColor: '#D69E2E',
  },
  selectedBox: {
    backgroundColor: 'rgba(49, 130, 206, 0.28)',
    borderWidth: 2,
    borderColor: '#2B6CB0',
  },
  pressedBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  labelBadge: {
    backgroundColor: 'rgba(26, 32, 44, 0.85)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  labelText: {
    color: '#F7FAFC',
    fontSize: 11,
    fontWeight: '700',
  },
});
