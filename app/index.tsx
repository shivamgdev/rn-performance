import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  TextInput,
  View,
  StyleSheet,
  Text,
  Pressable,
  Keyboard,
  ImageBackground,
  Platform,
  useWindowDimensions,
  Animated,
  Easing,
} from "react-native";
import { useQuery, NetworkStatus } from "@apollo/client";
import { CHARACTERS } from "@/graphql/queries";
import type { CharactersResponse, CharacterLite } from "@/types/api";
import { FlashList } from "@shopify/flash-list";
import { Stack, useRouter } from "expo-router";
import { useDebounce } from "@/hooks/useDebounce";
import Ionicons from "@expo/vector-icons/Ionicons";
import Colors from "@/theme/colors";
import { Fonts } from "@/assets/fonts";

const H_PADDING = 16;
const GAP = 16;

function usePulse() {
  const a = React.useRef(new Animated.Value(0.4)).current;
  React.useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(a, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(a, {
          toValue: 0.4,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [a]);
  return a;
}

function SkeletonCard({ width }: { width: number }) {
  const opacity = usePulse();
  return (
    <Animated.View
      style={[styles.skelCard, { width, opacity, marginBottom: GAP }]}
    />
  );
}

type StatusOption = "all" | "Alive" | "Dead" | "Unknown";
const UI_TO_API_STATUS: Record<Exclude<StatusOption, "all">, string> = {
  Alive: "alive",
  Dead: "dead",
  Unknown: "unknown",
};

function StatusDropdown({
  value,
  onChange,
}: {
  value: StatusOption;
  onChange: (v: StatusOption) => void;
}) {
  const [open, setOpen] = useState(false);
  const toggle = () => setOpen((s) => !s);
  const choose = (v: StatusOption) => {
    onChange(v);
    setOpen(false);
  };

  return (
    <View style={styles.filterWrap}>
      <Pressable
        style={styles.filterButton}
        onPress={toggle}
        accessibilityRole="button"
      >
        <Ionicons
          name="filter"
          size={16}
          style={{ color: Colors.gray700, marginRight: 6 }}
        />
        <Text style={styles.filterText}>
          {value === "all" ? "All statuses" : value}
        </Text>
        <Ionicons
          name={open ? "chevron-up" : "chevron-down"}
          size={16}
          style={{ color: Colors.gray700, marginLeft: 6 }}
        />
      </Pressable>

      {open && (
        <View style={styles.dropdown}>
          {(["all", "Alive", "Dead", "Unknown"] as StatusOption[]).map(
            (opt) => (
              <Pressable
                key={opt}
                style={[
                  styles.dropdownItem,
                  value === opt && styles.dropdownItemActive,
                ]}
                onPress={() => choose(opt)}
              >
                <Text style={styles.dropdownText}>
                  {opt === "all" ? "All statuses" : opt}
                </Text>
                {value === opt ? (
                  <Ionicons
                    name="checkmark"
                    size={16}
                    style={{ color: Colors.gray900 }}
                  />
                ) : null}
              </Pressable>
            )
          )}
        </View>
      )}
    </View>
  );
}

export default function CharactersScreen() {
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();

  const cardWidth = useMemo(
    () => (screenWidth - H_PADDING * 2 - GAP) / 2,
    [screenWidth]
  );

  const [name, setName] = useState("");
  const [status, setStatus] = useState<StatusOption>("all");
  const debouncedName = useDebounce(name, 300);

  const variables = useMemo(() => {
    const filter: Record<string, string> = {};
    const n = debouncedName.trim();
    if (n) filter.name = n;
    if (status !== "all") filter.status = UI_TO_API_STATUS[status];
    return Object.keys(filter).length ? { page: 1, filter } : { page: 1 };
  }, [debouncedName, status]);

  const { data, error, networkStatus, fetchMore, refetch } =
    useQuery<CharactersResponse>(CHARACTERS, {
      variables,
      notifyOnNetworkStatusChange: true,
    });

  const items = data?.characters?.results ?? [];
  const next = data?.characters?.info?.next;

  const loadingInitial = networkStatus === NetworkStatus.loading;
  const loadingMore = networkStatus === NetworkStatus.fetchMore;
  const refreshing = networkStatus === NetworkStatus.refetch;

  const onEndReached = useCallback(() => {
    if (!next || loadingMore) return;
    fetchMore({
      variables: {
        page: next,
        ...((variables as any).filter
          ? { filter: (variables as any).filter }
          : {}),
      },
    });
  }, [next, loadingMore, fetchMore, variables]);

  const onPressItem = useCallback(
    (id: string) => router.push(`/character/${id}`),
    [router]
  );
  const keyExtractor = useCallback((it: CharacterLite) => it.id, []);
  const clearSearch = useCallback(() => setName(""), []);

  const renderGridItem = useCallback(
    ({ item }: { item: CharacterLite }) => (
      <Pressable
        style={[styles.card, { width: cardWidth, marginBottom: 8 }]}
        onPress={() => onPressItem(item.id)}
        android_ripple={{ color: Colors.pressed }}
      >
        <ImageBackground
          source={{ uri: item.image }}
          style={styles.cardBg}
          imageStyle={styles.cardBgImage}
        >
          <View style={styles.overlay} />
          <View style={styles.chipRow}>
            <View
              style={[
                styles.chip,
                item.status === "Alive"
                  ? styles.chipAlive
                  : item.status === "Dead"
                  ? styles.chipDead
                  : styles.chipUnknown,
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  item.status === "Alive"
                    ? styles.chipTextAlive
                    : item.status === "Dead"
                    ? styles.chipTextDead
                    : styles.chipTextUnknown,
                ]}
              >
                {item.status ?? "Unknown"}
              </Text>
            </View>
          </View>
          <View style={styles.textBlock}>
            <Text style={styles.name} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {item.species}
            </Text>
          </View>
        </ImageBackground>
      </Pressable>
    ),
    [onPressItem, cardWidth]
  );

  if (error) {
    return (
      <>
        <Stack.Screen
          options={{ title: "Characters", headerTitleAlign: "center" }}
        />
        <View style={[styles.container, styles.center]}>
          <Text style={styles.errTitle}>Something went wrong</Text>
          <Text style={styles.errMsg}>{String(error.message)}</Text>
          <Pressable style={styles.retryBtn} onPress={() => refetch()}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{ title: "Characters", headerTitleAlign: "center" }}
      />

      <View style={styles.container}>
        <View style={styles.topBar}>
          <View style={[styles.searchWrap, { flex: 1 }]}>
            <Ionicons name="search" size={18} style={styles.searchIcon} />
            <TextInput
              placeholder="Search characters"
              value={name}
              onChangeText={setName}
              style={styles.search}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
            />
            {name.length > 0 && (
              <Pressable onPress={clearSearch} hitSlop={10}>
                <Ionicons
                  name="close-circle"
                  size={18}
                  style={styles.clearIcon}
                />
              </Pressable>
            )}
          </View>

          <StatusDropdown value={status} onChange={setStatus} />
        </View>

        {loadingInitial && items.length === 0 ? (
          <View style={{ paddingHorizontal: H_PADDING, paddingTop: 8 }}>
            <View style={styles.rowBetween}>
              <SkeletonCard width={cardWidth} />
              <SkeletonCard width={cardWidth} />
            </View>
            <View style={styles.rowBetween}>
              <SkeletonCard width={cardWidth} />
              <SkeletonCard width={cardWidth} />
            </View>
            <View style={styles.rowBetween}>
              <SkeletonCard width={cardWidth} />
              <SkeletonCard width={cardWidth} />
            </View>
          </View>
        ) : (
          <View
            style={{
              flex: 1,
              paddingHorizontal: 15,
            }}
          >
            <FlashList
              data={items}
              keyExtractor={keyExtractor}
              renderItem={renderGridItem}
              numColumns={2}
              estimatedItemSize={260}
              onEndReached={onEndReached}
              onEndReachedThreshold={0.6}
              refreshing={refreshing}
              onRefresh={() => refetch()}
              contentContainerStyle={{
                // paddingHorizontal: 10,
                paddingBottom: 10,
              }}
              columnWrapperStyle={{
                justifyContent: "center",
                gap: 20,
              }}
              keyboardDismissMode="on-drag"
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <View style={styles.emptyWrap}>
                  <Ionicons
                    name="search-outline"
                    size={36}
                    style={styles.emptyIcon}
                  />
                  <Text style={styles.emptyTitle}>No results</Text>
                  <Text style={styles.emptySub}>
                    Try another name or status
                  </Text>
                </View>
              }
              ListFooterComponent={
                loadingMore ? (
                  <ActivityIndicator style={{ margin: 12 }} />
                ) : null
              }
              onScrollBeginDrag={Keyboard.dismiss}
            />
          </View>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    marginTop: 12,
    marginBottom: 20,
  },

  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.gray50,
  },
  searchIcon: { marginRight: 8, color: Colors.gray500 },
  clearIcon: { marginLeft: 8, color: Colors.gray400 },
  search: { flex: 1, paddingVertical: 0, fontFamily: Fonts.Poppins.Regular },

  filterWrap: { position: "relative" },
  filterButton: {
    height: 44,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.gray50,
    alignItems: "center",
    flexDirection: "row",
  },
  filterText: { color: Colors.gray900, fontFamily: Fonts.Poppins.Medium },
  dropdown: {
    position: "absolute",
    top: 48,
    right: 0,
    backgroundColor: Colors.white,
    borderRadius: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.black,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
    minWidth: 160,
    zIndex: 20,
  },
  dropdownItem: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dropdownItemActive: { backgroundColor: Colors.gray100 },
  dropdownText: { color: Colors.gray900, fontFamily: Fonts.Poppins.Regular },

  card: {
    aspectRatio: 0.95,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: Colors.gray200,
    ...Platform.select({
      ios: {
        shadowColor: Colors.black,
        shadowOpacity: 0.12,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
      },
      android: { elevation: 3 },
    }),
  },
  cardBg: { flex: 1, position: "relative" },
  cardBgImage: { resizeMode: "cover" },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.overlay,
  },
  chipRow: { position: "absolute", top: 10, left: 10, flexDirection: "row" },
  chip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  chipAlive: { backgroundColor: Colors.successLight },
  chipDead: { backgroundColor: Colors.errorLight },
  chipUnknown: { backgroundColor: Colors.infoLight },
  chipText: { fontSize: 10, fontFamily: Fonts.Poppins.Bold },
  chipTextAlive: { color: Colors.success },
  chipTextDead: { color: Colors.error },
  chipTextUnknown: { color: Colors.info },

  textBlock: {
    position: "absolute",
    left: 10,
    right: 10,
    bottom: 10,
    maxWidth: "85%",
  },
  name: { color: Colors.white, fontSize: 16, fontFamily: Fonts.Poppins.Bold },
  meta: {
    color: Colors.gray300,
    marginTop: 2,
    fontSize: 12,
    fontFamily: Fonts.Poppins.SemiBold,
  },

  skelCard: {
    aspectRatio: 0.95,
    borderRadius: 16,
    backgroundColor: Colors.skeleton,
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between" },

  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyWrap: { alignItems: "center", marginTop: 40 },
  emptyIcon: { color: Colors.emptyIcon, marginBottom: 8 },
  emptyTitle: { fontSize: 16, fontFamily: Fonts.Poppins.Bold },
  emptySub: {
    color: Colors.emptySub,
    marginTop: 4,
    fontFamily: Fonts.Poppins.Medium,
  },

  errTitle: { fontFamily: Fonts.Poppins.Bold, marginBottom: 8 },
  errMsg: {
    color: Colors.errorMsg,
    textAlign: "center",
    marginHorizontal: 24,
    marginBottom: 12,
    fontFamily: Fonts.Poppins.Regular,
  },
  retryBtn: {
    backgroundColor: Colors.gray900,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  retryText: { color: Colors.white, fontFamily: Fonts.Poppins.Bold },
});
