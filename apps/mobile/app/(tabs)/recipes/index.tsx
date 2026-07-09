import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "expo-router";
import { FlashList } from "@shopify/flash-list";
import { View, Text, TextInput, Pressable, Switch } from "react-native";
import { CUISINES } from "@familyplate/shared";
import { RecipeCard } from "@/components/recipe-card";
import { apiClient, ApiList } from "@/lib/api/client";
import { cacheRecipes, getCachedRecipes } from "@/lib/cache/local-cache";

// Payload's recipe shape — see the note in (tabs)/settings/index.tsx about
// why this isn't imported from @familyplate/shared for now.
interface Recipe {
  id: number;
  name: string;
  description: string | null;
  cuisine: string | null;
  complexity: number | null;
  kidFriendly: boolean;
  imageUrl: string | null;
}

export default function RecipesScreen() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [cuisine, setCuisine] = useState<string | null>(null);
  const [kidFriendlyOnly, setKidFriendlyOnly] = useState(false);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadRecipes = useCallback(async () => {
    // Payload's REST query syntax is where[field][operator]=value, not the
    // old app's flat ?search=&cuisine=&kid_friendly= — multiple where[]
    // params are implicitly ANDed together.
    const params = new URLSearchParams({ limit: "50" });
    if (search) params.set("where[name][contains]", search);
    if (cuisine) params.set("where[cuisine][equals]", cuisine);
    if (kidFriendlyOnly) params.set("where[kidFriendly][equals]", "true");

    try {
      const res = await apiClient.get<ApiList<Recipe>>(`/api/recipes?${params.toString()}`);
      setRecipes(res.items);
      await cacheRecipes(res.items as never);
    } catch {
      // The offline cache (lib/cache/local-cache.ts) still stores the old
      // @familyplate/shared Recipe shape — reconciling the cache layer with
      // the new backend's shape is follow-up work, not done here.
      setRecipes((await getCachedRecipes()) as never);
    }
  }, [search, cuisine, kidFriendlyOnly]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(loadRecipes, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [loadRecipes]);

  return (
    <View className="flex-1 bg-white">
      <View className="gap-2 p-3">
        <TextInput
          className="rounded-md border border-gray-300 px-3 py-2"
          placeholder="Search recipes..."
          value={search}
          onChangeText={setSearch}
          accessibilityLabel="Search recipes"
        />
        <View className="flex-row flex-wrap gap-2">
          {CUISINES.slice(0, 8).map((c) => (
            <Pressable key={c} onPress={() => setCuisine(cuisine === c ? null : c)}>
              <View className={`rounded-full px-3 py-1 ${cuisine === c ? "bg-primary" : "bg-gray-100"}`}>
                <Text className={`text-xs ${cuisine === c ? "text-white" : "text-gray-700"}`}>{c}</Text>
              </View>
            </Pressable>
          ))}
        </View>
        <View className="flex-row items-center gap-2">
          <Switch value={kidFriendlyOnly} onValueChange={setKidFriendlyOnly} />
          <Text className="text-sm">Kid-friendly only</Text>
        </View>
      </View>

      <FlashList
        data={recipes}
        keyExtractor={(item) => String(item.id)}
        estimatedItemSize={96}
        contentContainerStyle={{ padding: 12 }}
        renderItem={({ item }) => (
          <View className="mb-2">
            {/* TODO: RecipeCard's prop type is still @familyplate/shared's
                Recipe (string id, avgRating/avoidanceFlags computed
                server-side) — this backend doesn't compute those on the
                list endpoint yet. Cast is a stopgap; reconciling the shared
                type (or adding a Payload afterRead hook to compute them) is
                follow-up work, not done as part of this pass. */}
            <RecipeCard recipe={item as never} size="card" onPress={() => router.push(`/recipes/${item.id}`)} />
          </View>
        )}
      />
    </View>
  );
}
