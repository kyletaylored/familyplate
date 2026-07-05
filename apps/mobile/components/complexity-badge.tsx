import { memo } from "react";
import { View, Text } from "react-native";
import { complexityLevel, COMPLEXITY_LABELS } from "@familyplate/shared";

const LEVEL_CLASSES: Record<string, string> = {
  low: "bg-green-100",
  medium: "bg-amber-100",
  high: "bg-red-100",
};
const LEVEL_TEXT_CLASSES: Record<string, string> = {
  low: "text-green-800",
  medium: "text-amber-800",
  high: "text-red-800",
};

function ComplexityBadgeBase({ complexity }: { complexity: number }) {
  const level = complexityLevel(complexity);
  const label = COMPLEXITY_LABELS[complexity] ?? `Level ${complexity}`;

  return (
    <View
      className={`rounded-full px-2 py-0.5 ${LEVEL_CLASSES[level]}`}
      accessibilityLabel={`Complexity: ${label}`}
    >
      <Text className={`text-xs font-medium ${LEVEL_TEXT_CLASSES[level]}`}>{label}</Text>
    </View>
  );
}

export const ComplexityBadge = memo(ComplexityBadgeBase);
