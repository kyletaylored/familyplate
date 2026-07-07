import { memo } from "react";
import { Pressable, View, Text, Image } from "react-native";
import type { Recipe, AvoidanceFlag } from "@familyplate/shared";
import { ComplexityBadge } from "./complexity-badge";
import { AvoidanceFlagList } from "./avoidance-flag";

export interface RecipeCardProps {
  recipe: Recipe;
  avoidanceFlags?: AvoidanceFlag[];
  size: "compact" | "card" | "featured";
  onPress?: () => void;
}

function RecipeCardBase({ recipe, avoidanceFlags, size, onPress }: RecipeCardProps) {
  const flags = avoidanceFlags ?? recipe.avoidanceFlags ?? [];

  if (size === "compact") {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={recipe.name}
        className="min-h-[64px] justify-center rounded-md bg-gray-50 p-2"
      >
        <Text className="text-xs font-medium" numberOfLines={1}>
          {recipe.name}
        </Text>
        <Text className="text-[10px] text-gray-500" numberOfLines={1}>
          {recipe.cuisine}
        </Text>
      </Pressable>
    );
  }

  if (size === "featured") {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={recipe.name}>
        <View className="min-h-[220px] items-center gap-2 rounded-xl bg-gray-50 p-4">
          {recipe.imageUrl ? (
            <Image
              source={{ uri: recipe.imageUrl }}
              className="h-[120px] w-full rounded-lg"
              accessibilityIgnoresInvertColors
            />
          ) : (
            <View className="h-[120px] w-full items-center justify-center rounded-lg bg-gray-200">
              <Text className="text-3xl">🌿</Text>
            </View>
          )}
          <Text className="text-center text-lg font-bold">{recipe.name}</Text>
          {recipe.complexity !== null && <ComplexityBadge complexity={recipe.complexity} />}
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={recipe.name}>
      <View className="gap-1 rounded-lg bg-gray-50 p-3">
        {recipe.imageUrl && (
          <Image
            source={{ uri: recipe.imageUrl }}
            className="h-[100px] w-full rounded-lg"
            accessibilityIgnoresInvertColors
          />
        )}
        <Text className="font-semibold">{recipe.name}</Text>
        {recipe.description && (
          <Text className="text-sm text-gray-500" numberOfLines={2}>
            {recipe.description}
          </Text>
        )}
        <View className="flex-row flex-wrap items-center gap-2">
          {recipe.complexity !== null && <ComplexityBadge complexity={recipe.complexity} />}
          {recipe.cuisine && <Text className="text-xs text-gray-500">{recipe.cuisine}</Text>}
          {recipe.avgRating != null && <Text className="text-xs">★ {recipe.avgRating.toFixed(1)}</Text>}
        </View>
        <AvoidanceFlagList flags={flags} />
      </View>
    </Pressable>
  );
}

export const RecipeCard = memo(RecipeCardBase);
