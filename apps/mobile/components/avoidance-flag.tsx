import { memo } from "react";
import { View, Text } from "react-native";
import type { AvoidanceFlag } from "@familyplate/shared";

function AvoidanceFlagListBase({ flags }: { flags: AvoidanceFlag[] }) {
  if (flags.length === 0) return null;

  return (
    <View className="flex-row flex-wrap gap-1">
      {flags.map((flag, index) => (
        <View
          key={`${flag.memberId}-${flag.avoidanceValue}-${index}`}
          className={`rounded-full px-2 py-0.5 ${flag.severity === "avoid" ? "bg-red-100" : "bg-amber-100"}`}
          accessibilityLabel={`${flag.memberName} ${flag.severity}s ${flag.avoidanceValue}`}
        >
          <Text
            className={`text-[10px] ${flag.severity === "avoid" ? "text-red-800" : "text-amber-800"}`}
          >
            {flag.memberName}: {flag.avoidanceValue}
          </Text>
        </View>
      ))}
    </View>
  );
}

export const AvoidanceFlagList = memo(AvoidanceFlagListBase);
