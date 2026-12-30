import { useEffect, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  ImageBackground,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { themed } from "../../constants/theme";

interface Props {
  message?: string;
  /** true: sits on top of the current screen instead of replacing it */
  overlay?: boolean;
}

export default function LoadingScreen({ message = "Loading…", overlay = false }: Props) {
  const styles = useStyles();
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  // small -> big -> small, repeating while loading
  const logoScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.15] });
  const logoOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });
  // soft ring that grows and fades behind the logo
  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.8] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0] });

  return (
    <ImageBackground
      source={require("../../../assets/water-bg.png")}
      resizeMode="cover"
      style={[styles.wrap, overlay && styles.overlay]}
      imageStyle={styles.bgImage} // faint background
    >
      <View style={styles.veil} />

      <View style={styles.center}>
        <Animated.View
          style={[styles.ring, { opacity: ringOpacity, transform: [{ scale: ringScale }] }]}
        />
        <Animated.View
          style={[styles.logoCircle, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}
        >
          <Image
            source={require("../../../assets/NkanaLogo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </Animated.View>
      </View>

      <Text style={styles.text}>{message}</Text>
    </ImageBackground>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.bg,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
  },
  bgImage: { opacity: 0.3 },
  veil: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.veil,
  },
  center: { width: 160, height: 160, alignItems: "center", justifyContent: "center" },
  ring: {
    position: "absolute",
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 3,
    borderColor: COLORS.primaryInk,
  },
  logoCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.shadow,
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  logo: { width: 80, height: 80 },
  text: { marginTop: 18, color: COLORS.primaryDark, fontSize: 14, fontWeight: "700" },
}));