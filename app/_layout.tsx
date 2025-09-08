import { Stack } from "expo-router";
import { client } from "@/apollo/client";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ApolloProvider } from "@apollo/client";
import { useFonts } from "expo-font";
import { Fonts } from "@/assets/fonts";

export default function Layout() {
  const [loaded] = useFonts({
    [Fonts.Poppins.Regular]: require("../src/assets/fonts/Poppins-Regular.ttf"),
    [Fonts.Poppins.Medium]: require("../src/assets/fonts/Poppins-Medium.ttf"),
    [Fonts.Poppins
      .SemiBold]: require("../src/assets/fonts/Poppins-SemiBold.ttf"),
    [Fonts.Poppins.Bold]: require("../src/assets/fonts/Poppins-Bold.ttf"),
    [Fonts.Poppins.Italic]: require("../src/assets/fonts/Poppins-Italic.ttf"),
  });

  if (!loaded) return null;
  return (
    <ApolloProvider client={client}>
      <SafeAreaProvider>
        <Stack screenOptions={{ headerShadowVisible: false }} />
      </SafeAreaProvider>
    </ApolloProvider>
  );
}
