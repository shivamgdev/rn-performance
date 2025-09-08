import React, { useMemo, useCallback, useRef, useEffect } from "react";
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  View,
  Animated,
  Easing,
  Pressable,
  ScrollView,
} from "react-native";
import { useLocalSearchParams, Stack, Link } from "expo-router";
import { useQuery } from "@apollo/client";
import { CHARACTER, CHARACTERS } from "@/graphql/queries";
import type {
  CharacterDetail,
  CharactersResponse,
  CharacterLite,
} from "@/types/api";
import { FlashList } from "@shopify/flash-list";
import Colors from "@/theme/colors";
import { Fonts } from "@/assets/fonts";

function usePulse() {
  const a = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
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

const SkeletonBox = ({
  height,
  width,
  borderRadius = 8,
}: {
  height: number;
  width?: number | string;
  borderRadius?: number;
}) => {
  const opacity = usePulse();
  return (
    <Animated.View
      style={{
        height,
        width,
        borderRadius,
        backgroundColor: Colors.skeleton,
        opacity,
        marginBottom: 12,
      }}
    />
  );
};

function StatusPill({ status }: { status?: string }) {
  const bg =
    status === "Alive"
      ? Colors.successLight
      : status === "Dead"
      ? Colors.errorLight
      : Colors.infoLight;
  const fg =
    status === "Alive"
      ? Colors.success
      : status === "Dead"
      ? Colors.error
      : Colors.info;
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[styles.pillText, { color: fg }]}>
        {status ?? "Unknown"}
      </Text>
    </View>
  );
}

const SuggestionCard = React.memo(function SuggestionCard({
  item,
}: {
  item: CharacterLite;
}) {
  return (
    <Link
      href={{ pathname: "/character/[id]", params: { id: item.id } }}
      asChild
    >
      <Pressable style={styles.suggCard}>
        <Image source={{ uri: item.image }} style={styles.suggImg} />
        <Text style={styles.suggName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.suggMeta} numberOfLines={1}>
          {item.species}
        </Text>
      </Pressable>
    </Link>
  );
});

export default function CharacterDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(20)).current;
  const heroScale = useRef(new Animated.Value(0.98)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slide, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(heroScale, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, slide, heroScale]);

  const { data, error, refetch, loading } = useQuery<CharacterDetail>(
    CHARACTER,
    {
      variables: { id },
      returnPartialData: true,
    }
  );

  const c = data?.character;
  const species = c?.species;

  const { data: suggData, loading: suggLoading } = useQuery<CharactersResponse>(
    CHARACTERS,
    {
      skip: !species,
      variables: species ? { page: 1, filter: { species } } : { page: 1 },
      notifyOnNetworkStatusChange: true,
      returnPartialData: true,
    }
  );

  const suggestions = useMemo(() => {
    const all = suggData?.characters?.results ?? [];
    return all.filter((x) => x.id !== c?.id).slice(0, 12);
  }, [suggData, c?.id]);

  return (
    <>
      <Stack.Screen
        options={{
          title: c?.name ?? "Character",
          headerTransparent: true,
          headerTintColor: Colors.white,
        }}
      />

      <View style={styles.container}>
        {/* HERO */}
        <Animated.View
          style={[styles.heroWrap, { transform: [{ scale: heroScale }] }]}
        >
          {loading ? (
            <SkeletonBox height={320} width="100%" borderRadius={0} />
          ) : c?.image ? (
            <Image source={{ uri: c.image }} style={styles.hero} />
          ) : (
            <View
              style={[styles.hero, { backgroundColor: Colors.backGroundGray }]}
            />
          )}
          {!loading && <View style={styles.heroOverlay} />}
          {!loading && (
            <View style={styles.heroTextWrap}>
              <Text style={styles.heroName} numberOfLines={2}>
                {c?.name ?? ""}
              </Text>
              <StatusPill status={c?.status} />
            </View>
          )}
        </Animated.View>
        <ScrollView>
          <Animated.View
            style={[
              styles.content,
              { opacity: fade, transform: [{ translateY: slide }] },
            ]}
          >
            {error ? (
              <View style={styles.center}>
                <Text style={styles.errorTitle}>Something went wrong</Text>
                <Text style={styles.errorMsg}>{String(error.message)}</Text>
                <Pressable style={styles.retryBtn} onPress={() => refetch()}>
                  <Text style={styles.retryText}>Try again</Text>
                </Pressable>
              </View>
            ) : loading ? (
              <View style={{ paddingHorizontal: 16 }}>
                <SkeletonBox height={80} width="100%" borderRadius={12} />
                <SkeletonBox height={80} width="100%" borderRadius={12} />
                <SkeletonBox height={80} width="100%" borderRadius={12} />
              </View>
            ) : (
              <>
                <View style={styles.cardsRow}>
                  <View style={styles.card}>
                    <Text style={styles.cardLabel}>Species</Text>
                    <Text style={styles.cardValue}>{c?.species || "—"}</Text>
                  </View>
                  <View style={styles.card}>
                    <Text style={styles.cardLabel}>Gender</Text>
                    <Text style={styles.cardValue}>{c?.gender || "—"}</Text>
                  </View>
                </View>

                <View style={styles.cardWide}>
                  <Text style={styles.cardLabel}>Origin</Text>
                  <Text style={styles.cardValue}>{c?.origin?.name || "—"}</Text>
                </View>

                <View style={styles.cardWide}>
                  <Text style={styles.cardLabel}>Last known location</Text>
                  <Text style={styles.cardValue}>
                    {c?.location?.name || "—"}
                  </Text>
                </View>
                <Text style={styles.sectionTitle}>
                  You might also like {c?.species ? `(${c.species})` : ""}
                </Text>
                {suggLoading && suggestions.length === 0 ? (
                  <ActivityIndicator style={{ marginVertical: 12 }} />
                ) : suggestions.length === 0 ? (
                  <Text style={styles.emptyText}>
                    No similar characters found.
                  </Text>
                ) : (
                  <FlashList
                    data={suggestions}
                    keyExtractor={(it) => it.id}
                    renderItem={({ item }) => <SuggestionCard item={item} />}
                    horizontal
                    estimatedItemSize={128}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{
                      paddingHorizontal: 16,
                      paddingBottom: 24,
                    }}
                  />
                )}
              </>
            )}
          </Animated.View>
        </ScrollView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  heroWrap: { width: "100%", height: 320, position: "relative" },
  hero: { width: "100%", height: "100%" },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.overlayHero,
  },
  heroTextWrap: { position: "absolute", left: 16, right: 16, bottom: 18 },
  heroName: {
    color: Colors.white,
    fontSize: 28,
    fontFamily: Fonts.Poppins.Bold,
  },

  content: { flex: 1, paddingTop: 16 },

  pill: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: 8,
  },
  pillText: { fontSize: 12, fontFamily: Fonts.Poppins.Bold },

  cardsRow: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  card: {
    flex: 1,
    backgroundColor: Colors.cardBg,
    borderRadius: 14,
    padding: 14,
  },
  cardWide: {
    marginHorizontal: 16,
    backgroundColor: Colors.cardBg,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },

  cardLabel: {
    color: Colors.gray700,
    fontSize: 12,
    marginBottom: 6,
    fontFamily: Fonts.Poppins.Medium,
  },
  cardValue: {
    fontSize: 16,
    color: Colors.gray800,
    fontFamily: Fonts.Poppins.SemiBold,
  },

  sectionTitle: {
    marginTop: 12,
    marginBottom: 10,
    paddingHorizontal: 16,
    fontSize: 16,
    fontFamily: Fonts.Poppins.Bold,
  },
  emptyText: {
    paddingHorizontal: 16,
    color: Colors.gray600,
    fontFamily: Fonts.Poppins.Medium,
  },

  suggCard: {
    width: 130,
    marginRight: 12,
    borderRadius: 12,
    backgroundColor: Colors.white,
    shadowColor: Colors.black,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    marginBottom: 24,
  },
  suggImg: {
    width: "100%",
    height: 120,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    backgroundColor: Colors.gray200,
  },
  suggName: {
    paddingHorizontal: 8,
    paddingTop: 8,
    fontFamily: Fonts.Poppins.Bold,
  },
  suggMeta: {
    paddingHorizontal: 8,
    paddingBottom: 10,
    color: Colors.gray600,
    fontSize: 12,
    fontFamily: Fonts.Poppins.Medium,
  },

  center: { alignItems: "center", justifyContent: "center", padding: 24 },
  errorTitle: { fontFamily: Fonts.Poppins.Bold, marginBottom: 6 },
  errorMsg: {
    color: Colors.errorMsg,
    textAlign: "center",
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
