import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { CharacterLite } from "@/types/api";

type Props = {
  item: CharacterLite;
  onPress: (id: string) => void;
};

const CharacterRow = React.memo(({ item, onPress }: Props) => {
  return (
    <Pressable onPress={() => onPress(item.id)} style={styles.row}>
      <Image
        source={{ uri: item.image }}
        style={styles.avatar}
        resizeMode="cover"
      />
      <View style={styles.meta}>
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {item.species} • {item.status}
        </Text>
      </View>
    </Pressable>
  );
});

export default CharacterRow;

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  avatar: { width: 64, height: 64, borderRadius: 8, backgroundColor: "#ddd" },
  meta: { marginLeft: 12, flex: 1 },
  name: { fontSize: 16, fontWeight: "600" },
  sub: { marginTop: 2, color: "#666" },
});
