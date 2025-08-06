import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  View,
  StyleSheet,
  Image,
  TouchableOpacity,
  Animated,
  Dimensions,
  PanResponder,
  StatusBar,
  Platform,
  ActivityIndicator,
} from "react-native";
import { Video } from "expo-av";
import * as Haptics from "expo-haptics";
import { ThemedText } from "./ThemedText";

import { ThemedButton } from "./ThemedButton";

import { router } from "expo-router";

import { getSliderImages } from "@/utils/sliderService";
import moment from "moment";

const { width, height } = Dimensions.get("window");

// Get status bar height for different platforms
const getStatusBarHeight = () => {
  if (Platform.OS === "ios") {
    // For iOS, we'll use a standard safe area top
    return 50; // Approximate safe area top
  } else {
    // For Android, use StatusBar height
    return StatusBar.currentHeight || 24;
  }
};

const HomeSlider = ({ booking = null }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [sliderImages, setSliderImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const position = useRef(new Animated.Value(0)).current;
  const statusBarHeight = getStatusBarHeight();

  const slidesPosition = useRef([]).current;

  // Memoize slides to prevent unnecessary re-renders
  const memoizedSlides = useMemo(() => sliderImages, [sliderImages]);

  useEffect(() => {
    loadSliderImages();
  }, []);

  const loadSliderImages = async () => {
    try {
      const result = await getSliderImages();
      if (result.success && result.data.length > 0) {
        // Add backward compatibility for existing slides
        const compatibleSlides = result.data.map((slide) => ({
          ...slide,
          type: slide.type || "image", // Default to image for existing slides
          mediaPath: slide.mediaPath || slide.imagePath, // Support old imagePath
        }));
        setSliderImages(compatibleSlides);
        // Initialize positions for loaded slides
        initializePositions(compatibleSlides.length);
      } else {
        // No slides available, show empty state
        setSliderImages([]);
        initializePositions(0);
      }
    } catch (error) {
      console.error("Error loading slider images:", error);
      setSliderImages([]);
      initializePositions(0);
    } finally {
      setLoading(false);
    }
  };

  const initializePositions = (slideCount) => {
    slidesPosition.length = 0;
    for (let i = 0; i < slideCount; i++) {
      slidesPosition.push(new Animated.Value(i * width));
    }
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => sliderImages.length > 1,
    onMoveShouldSetPanResponder: () => sliderImages.length > 1,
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
        } else if (
          gestureState.dx < 0 &&
          currentSlide < sliderImages.length - 1
        ) {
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

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <StatusBar
          barStyle="dark-content"
          translucent={true}
          backgroundColor="transparent"
        />
        <ActivityIndicator size="large" color="#96897B" />
      </View>
    );
  }

  // If no slides, show default background
  if (sliderImages.length === 0) {
    return (
      <View style={styles.container}>
        <StatusBar
          barStyle="light-content"
          translucent={true}
          backgroundColor="transparent"
        />
        <View style={styles.defaultBackground} />
        <View style={styles.overlay} />

        {/* Fixed Logo */}
        <View style={[styles.logoContainer, { top: statusBarHeight + 30 }]}>
          <Image
            source={require("../assets/images/logo-white.png")}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>

        {/* Fixed Content Based on Booking Status */}
        <View style={styles.contentContainer}>
          {booking ? (
            <View style={styles.bookingContainer}>
              <View style={styles.bookingContent}>
                <View>
                  <ThemedText style={styles.schedulLabel}>
                    Upcoming Schedule
                  </ThemedText>
                  <ThemedText style={styles.bookingDate}>
                    {moment(booking.bookingDate).format("dddd, D MMMM")}
                  </ThemedText>
                  <ThemedText style={styles.bookingTime}>
                    {moment(booking.bookingTime, "HH:mm").format("HH:mm")} -{" "}
                    {booking.service?.label}
                  </ThemedText>
                </View>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => {
                    router.push({
                      pathname: `/(tabs)/bookings/${booking.bookingId}`,
                      params: {
                        booking: JSON.stringify(booking),
                      },
                    });
                  }}
                >
                  <ThemedText style={styles.editButtonText}>View</ThemedText>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <ThemedButton
              title="Book Now"
              onPress={() => router.push("/(tabs)/bookings/select-service")}
            />
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        translucent={true}
        backgroundColor="transparent"
      />

      {/* Slider Content */}
      <View style={styles.slidesWrapper} {...panResponder.panHandlers}>
        {sliderImages.map((slide, index) => {
          // Only render current slide and adjacent slides (lazy loading)
          const shouldRender = Math.abs(index - currentSlide) <= 1;

          return (
            <Animated.View
              key={slide.id || index}
              style={[
                styles.slideContainer,
                {
                  position: "absolute",
                  width: width,
                  height: "100%",
                  transform: [
                    {
                      translateX:
                        slidesPosition[index] ||
                        new Animated.Value(index * width),
                    },
                  ],
                },
              ]}
            >
              {shouldRender && (
                <>
                  {slide.type === "video" ? (
                    <Video
                      source={{ uri: slide.video }}
                      style={styles.image}
                      resizeMode="cover"
                      shouldPlay={index === currentSlide} // Only play the current slide
                      isLooping={true}
                      isMuted={true}
                      useNativeControls={false}
                      onPlaybackStatusUpdate={(status) => {
                        // Handle video status if needed
                        if (status.error) {
                          console.error("Video playback error:", status.error);
                        }
                      }}
                    />
                  ) : (
                    <Image
                      source={{ uri: slide.image }}
                      style={styles.image}
                      resizeMode="cover"
                    />
                  )}
                  {/* Dark overlay for better text readability */}
                  <View style={styles.overlay} />
                </>
              )}
            </Animated.View>
          );
        })}
      </View>

      {/* Fixed Logo - positioned below status bar */}
      <View style={[styles.logoContainer, { top: statusBarHeight + 30 }]}>
        <Image
          source={require("../assets/images/logo-white.png")}
          style={styles.logoImage}
          resizeMode="contain"
        />
      </View>

      {/* Fixed Content Based on Booking Status */}
      <View style={styles.contentContainer}>
        {booking ? (
          <View style={styles.bookingContainer}>
            <View style={styles.bookingBar}></View>
            <View style={styles.bookingContent}>
              <View>
                <ThemedText style={styles.schedulLabel}>
                  Upcoming Schedule
                </ThemedText>
                <ThemedText style={styles.bookingDate}>
                  {moment(booking.bookingDate).format("dddd, D MMMM")}
                </ThemedText>
                <ThemedText style={styles.bookingTime}>
                  {moment(booking.bookingTime, "HH:mm").format("HH:mm")} -{" "}
                  {booking.service?.label}
                </ThemedText>
              </View>
              <TouchableOpacity
                style={styles.editButton}
                onPress={() => {
                  router.push({
                    pathname: `/(tabs)/bookings/${booking.bookingId}`,
                    params: {
                      booking: JSON.stringify(booking),
                    },
                  });
                }}
              >
                <ThemedText style={styles.editButtonText}>Edit</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <ThemedButton
            title="Book Now"
            onPress={() => router.push("/(tabs)/bookings/select-service")}
          />
        )}
      </View>

      {/* Progress Dots */}
      {sliderImages.length > 1 && (
        <View style={styles.dotsContainer}>
          {sliderImages.map((_, index) => (
            <View
              key={index}
              style={[styles.dot, currentSlide === index && styles.activeDot]}
            />
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: "100%", // Full screen height
    position: "relative",
  },
  loadingContainer: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  defaultBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#1F2937",
  },
  slidesWrapper: {
    width: "100%",
    height: "100%",
    overflow: "hidden",
  },
  slideContainer: {
    width: "100%",
    height: "100%",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.3)",
  },
  logoContainer: {
    position: "absolute",
    // top will be set dynamically based on status bar height
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 10,
  },
  logoImage: {
    width: 200,
    height: 80,
  },
  contentContainer: {
    position: "absolute",
    bottom: 90,
    left: 20,
    right: 20,
    zIndex: 10,
  },
  // Booking content styles
  bookingContainer: {
    flexDirection: "row",
    display: "flex",
    backgroundColor: "rgba(255, 255, 255, 0.75)",
    borderRadius: 16,
    padding: 0,
    alignItems: "flex-start",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    paddingVertical: 20,
    paddingHorizontal: 10,
    overflow: "hidden",
  },
  bookingContent: {
    paddingLeft: 10,
    marginLeft: 0,
    width: "100%",

    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  schedulLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "black",
    textTransform: "uppercase",
    letterSpacing: 1.2,
    marginBottom: 3,
  },
  bookingDate: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1F2937",
    marginBottom: 6,
    lineHeight: 28,
  },
  bookingTime: {
    fontSize: 16,
    fontWeight: "600",
    color: "#6B7280",
    marginBottom: 20,
  },
  editButton: {
    backgroundColor: "transparent",
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderRadius: 25,
    alignSelf: "center",
    marginRight: 10,
  },
  editButtonText: {
    color: "black",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  // Progress dots
  dotsContainer: {
    position: "absolute",
    bottom: 40,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255, 255, 255, 0.5)",
    marginHorizontal: 4,
  },
  activeDot: {
    backgroundColor: "#FFFFFF",
    width: 20,
  },
  bookingBar: {
    width: 5,
    borderRadius: 10,
    height: "100%",
    backgroundColor: "black",
  },
});

export default HomeSlider;
