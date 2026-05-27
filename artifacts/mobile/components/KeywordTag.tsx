import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface KeywordTagProps {
  label: string;
  variant: "missing" | "present";
}

export function KeywordTag({ label, variant }: KeywordTagProps) {
  const colors = useColors();
  const isMissing = variant === "missing";

  return (
    <View
      style={[
        styles.tag,
        {
          backgroundColor: isMissing
            ? "rgba(248,113,113,0.08)"
            : "rgba(74,222,128,0.08)",
          borderColor: isMissing
            ? "rgba(248,113,113,0.3)"
            : "rgba(74,222,128,0.25)",
        },
      ]}
    >
      <Text
        style={[
          styles.label,
          { color: isMissing ? colors.destructive : colors.success },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    marginRight: 6,
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.3,
  },
});
