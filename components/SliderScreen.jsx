import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Animated,
  Dimensions,
  PanResponder,
  StatusBar,
} from "react-native";
import * as Haptics from "expo-haptics";
import { ThemedText } from "./ThemedText";
import { ThemedView } from "./ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { router } from "expo-router";
import { setOnboardingCompleted } from "@/utils/storage";

const { width } = Dimensions.get("window");

const ProgressBar = ({ slides, currentSlide }) => {
  const mainColor = useThemeColor({}, "mainColor");

  return (
    <View style={styles.dotsContainer}>
      {slides.map((_, index) => (
        <View
          key={index}
          style={[
            styles.dot,
            currentSlide === index
              ? [styles.activeDot, { backgroundColor: mainColor }]
              : {},
          ]}
        />
      ))}
    </View>
  );
};

const SliderScreen = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const position = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const mainColor = useThemeColor({}, "mainColor");

  const slides = [
    {
      image: require("../assets/images/slide-1.png"),
      title: "Effortless bookings,\nanytime",
      paragraph: "The Ultimate Salon Booking Experience.",
    },
    {
      image: require("../assets/images/slide-2.png"),
      title: "Smart reminders,\nno missed appointments",
      paragraph: "From haircuts to facials, we've got you covered.",
    },
    {
      image: require("../assets/images/slide-3.png"),
      title: "Last-minute slots,\ninstant access",
      paragraph: "Games, news, and more while you wait.",
    },
    {
      image: require("../assets/images/slide-4.png"),
      title: "Simple scheduling,\nseamless visits",
      paragraph: "Get appointment reminders and updates in real-time.",
    },
    {
      image: require("../assets/images/slide-5.png"),
      title: "Loyalty perks,\nexclusive rewards",
      paragraph: "Get appointment reminders and updates in real-time.",
    },
  ];

  const slidesPosition = useRef(
    slides.map((_, i) => new Animated.Value(i * width))
  ).current;

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderMove: (_, gestureState) => {
      slidesPosition.forEach((anim, index) => {
        const newPosition = (index - currentSlide) * width + gestureState.dx;
        anim.setValue(newPosition);
      });
    },
    onPanResponderRelease: (_, gestureState) => {
      const swipeThreshold = width * 0.3;

      if (Math.abs(gestureState.dx) > swipeThreshold) {
        if (gestureState.dx > 0 && currentSlide > 0) {
          slideChange(currentSlide - 1);
        } else if (gestureState.dx < 0 && currentSlide < slides.length - 1) {
          slideChange(currentSlide + 1);
        } else {
          resetPosition();
        }
      } else {
        resetPosition();
      }
    },
  });

  const resetPosition = () => {
    slidesPosition.forEach((anim, index) => {
      Animated.spring(anim, {
        toValue: (index - currentSlide) * width,
        useNativeDriver: true,
        friction: 8,
        tension: 40,
      }).start();
    });
  };

  const slideChange = (newIndex) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCurrentSlide(newIndex);

    slidesPosition.forEach((anim, index) => {
      Animated.spring(anim, {
        toValue: (index - newIndex) * width,
        useNativeDriver: true,
        friction: 8,
        tension: 40,
      }).start();
    });
  };

  const handleNext = () => {
    if (currentSlide < slides.length - 1) {
      slideChange(currentSlide + 1);
    }
  };

  const handleSkip = async () => {
    await setOnboardingCompleted();
    router.replace("/signup");
  };

  return (
    <>
      <StatusBar barStyle="dark-content" />
      <ThemedView style={styles.container}>
        <ThemedView style={styles.slidesWrapper} {...panResponder.panHandlers}>
          {slides.map((slide, index) => (
            <Animated.View
              key={index}
              style={[
                styles.slideContainer,
                {
                  position: "absolute",
                  width: width,
                  transform: [
                    {
                      translateX: slidesPosition[index],
                    },
                  ],
                },
              ]}
            >
              <Image
                source={slide.image}
                style={styles.image}
                resizeMode="contain"
              />

              <ThemedView style={styles.textContainer}>
                <ThemedText style={styles.title} type="title">
                  {slide.title}
                </ThemedText>
              </ThemedView>
            </Animated.View>
          ))}
        </ThemedView>
        <ThemedView style={styles.navigationContainer}>
          <ProgressBar slides={slides} currentSlide={currentSlide} />
          <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
            <Text style={[styles.skipText, { color: mainColor }]}>Skip</Text>
          </TouchableOpacity>
        </ThemedView>
      </ThemedView>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,

    padding: 0,
    paddingBottom: 20,
  },
  slideContainer: {
    width: "100%",
    height: "100%",
  },
  image: {
    width: "100%",
    objectFit: "cover",
    height: "80%",
    borderRadius: 0,
  },
  title: {
    textAlign: "center",
    textTransform: "uppercase",
  },
  textContainer: {
    width: "100%",
    height: "20%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  dotsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "transparent",
    width: "100%",
    marginVertical: 30,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#ECEFEB",
    marginHorizontal: 5,
  },
  activeDot: {
    // backgroundColor is now handled by the themed color
  },
  navigationContainer: {
    width: "100%",
    alignSelf: "center",
    alignItems: "center",
    position: "relative",
    paddingHorizontal: 20,
  },
  slidesWrapper: {
    width: "100%",
    height: "85%",
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  skipButton: {
    marginTop: 0,
  },
  skipText: {
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default SliderScreen;
