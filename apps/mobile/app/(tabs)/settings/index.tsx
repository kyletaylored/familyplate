import { useEffect, useState } from "react";
import { ScrollView, View, Text, Pressable } from "react-native";
import { useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { apiClient, ApiList, SECURE_STORE_KEYS } from "@/lib/api/client";

// Payload's shape for the family-members collection — not the same as
// @familyplate/shared's FamilyMember (that type describes the old app's
// Drizzle-shaped rows; the new backend's field names/types differ in
// places, e.g. numeric id, isKid as a real boolean). A broader pass to
// reconcile @familyplate/shared's types with the new backend is a
// follow-up, not done as part of this screen's update.
interface FamilyMember {
  id: number;
  name: string;
  isKid: boolean;
  avatarColor?: string | null;
}

export default function SettingsScreen() {
  const router = useRouter();
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);

  useEffect(() => {
    (async () => {
      setServerUrl(await SecureStore.getItemAsync(SECURE_STORE_KEYS.SERVER_URL));
      const res = await apiClient.get<ApiList<FamilyMember>>("/api/family-members");
      setMembers(res.items ?? []);
    })();
  }, []);

  async function disconnect() {
    await SecureStore.deleteItemAsync(SECURE_STORE_KEYS.SERVER_URL);
    await SecureStore.deleteItemAsync(SECURE_STORE_KEYS.TOKEN);
    router.replace("/connect");
  }

  return (
    <ScrollView>
      <View className="gap-6 p-4">
        <View className="gap-2">
          <Text className="font-semibold">Connected server</Text>
          <Text className="text-gray-500">{serverUrl}</Text>
          <Pressable onPress={disconnect} className="items-center rounded-md border border-gray-300 py-2">
            <Text>Disconnect</Text>
          </Pressable>
        </View>

        <View className="gap-2">
          <Text className="font-semibold">Family members</Text>
          {members.map((member) => (
            <View key={member.id} className="flex-row items-center gap-2">
              <View
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: member.avatarColor }}
              />
              <Text>{member.name}</Text>
              {member.isKid && <Text className="text-xs text-gray-500">(kid)</Text>}
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}
