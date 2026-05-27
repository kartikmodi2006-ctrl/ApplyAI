import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Dimensions,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

const { width } = Dimensions.get("window");

const SLIDES = [
  {
    icon: "bar-chart-2" as const,
    iconColor: "#E8FF47",
    title: "Know exactly\nhow you match.",
    sub: "Paste any job description and your resume. Get an ATS score, match grade, salary estimate, and the exact keywords you're missing — in seconds.",
    features: ["Match score & letter grade", "ATS compatibility check", "Salary range estimate"],
  },
  {
    icon: "edit-3" as const,
    iconColor: "#A78BFA",
    title: "Rewrite, prep,\nand generate.",
    sub: "AI rewrites your resume bullets for each job, generates a tailored cover letter, preps you for interviews with personalized Q&As, and optimizes your LinkedIn.",
    features: ["Resume bullet rewriter", "Cover letter generator", "Interview Q&A prep", "LinkedIn optimizer"],
  },
  {
    icon: "briefcase" as const,
    iconColor: "#4ADE80",
    title: "Track every\napplication.",
    sub: "Never lose track of where you stand. Move jobs from Bookmarked to Applied to Offer, add notes, and get follow-up email drafts for every stage.",
    features: ["Full pipeline tracker", "Status updates & notes", "Follow-up email generator"],
  },
];

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  async function handleNext() {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (page < SLIDES.length - 1) {
      const next = page + 1;
      setPage(next);
      scrollRef.current?.scrollTo({ x: next * width, animated: true });
    } else {
      await AsyncStorage.setItem("@applyai_onboarded", "1");
      router.replace("/");
    }
  }

  function handleSkip() {
    AsyncStorage.setItem("@applyai_onboarded", "1");
    router.replace("/");
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: topPad, paddingBottom: botPad }]}>
      {/* Skip */}
      <View style={styles.topBar}>
        <Text style={[styles.logo, { color: colors.primary }]}>▲ APPLYAI</Text>
        {page < SLIDES.length - 1 && (
          <TouchableOpacity onPress={handleSkip}>
            <Text style={[styles.skip, { color: colors.mutedForeground }]}>Skip</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Slides */}
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        style={styles.flex}
      >
        {SLIDES.map((slide, i) => (
          <View key={i} style={[styles.slide, { width }]}>
            <View style={[styles.iconWrap, { backgroundColor: `${slide.iconColor}18`, borderColor: `${slide.iconColor}30` }]}>
              <Feather name={slide.icon} size={40} color={slide.iconColor} />
            </View>
            <Text style={[styles.slideTitle, { color: colors.foreground }]}>{slide.title}</Text>
            <Text style={[styles.slideSub, { color: colors.mutedForeground }]}>{slide.sub}</Text>
            <View style={styles.features}>
              {slide.features.map(f => (
                <View key={f} style={styles.featureRow}>
                  <View style={[styles.featureDot, { backgroundColor: slide.iconColor }]} />
                  <Text style={[styles.featureText, { color: colors.foreground }]}>{f}</Text>
                </View>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Dots */}
      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor: i === page ? colors.primary : colors.border,
                width: i === page ? 20 : 6,
              },
            ]}
          />
        ))}
      </View>

      {/* CTA */}
      <TouchableOpacity
        style={[styles.btn, { backgroundColor: colors.primary, borderRadius: colors.radius, marginHorizontal: 20 }]}
        onPress={handleNext}
        activeOpacity={0.85}
      >
        <Text style={[styles.btnText, { color: colors.primaryForeground }]}>
          {page < SLIDES.length - 1 ? "Continue" : "Get Started"}
        </Text>
        <Feather name="arrow-right" size={17} color={colors.primaryForeground} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 24, paddingVertical: 12 },
  logo: { fontSize: 13, letterSpacing: 3, fontFamily: "Inter_700Bold" },
  skip: { fontSize: 14, fontFamily: "Inter_400Regular" },
  slide: { paddingHorizontal: 28, paddingTop: 24, alignItems: "center" },
  iconWrap: { width: 100, height: 100, borderRadius: 28, borderWidth: 1.5, alignItems: "center", justifyContent: "center", marginBottom: 32 },
  slideTitle: { fontSize: 34, fontFamily: "Inter_700Bold", lineHeight: 42, textAlign: "center", marginBottom: 16 },
  slideSub: { fontSize: 15, lineHeight: 24, fontFamily: "Inter_400Regular", textAlign: "center", marginBottom: 32 },
  features: { width: "100%", gap: 12 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  featureDot: { width: 7, height: 7, borderRadius: 4, flexShrink: 0 },
  featureText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  dots: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, paddingVertical: 24 },
  dot: { height: 6, borderRadius: 3 },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 16, marginBottom: 16 },
  btnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
});
