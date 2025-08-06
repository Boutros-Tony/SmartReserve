import { Tabs } from "expo-router";
import React, { useRef, useEffect } from "react";
import { View, Animated, Dimensions, TouchableOpacity } from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";
import Svg, { Rect, Path } from "react-native-svg";

// Custom Icons Components
const HomeIcon = ({ focused, color, size }) => {
  const mediumColor = useThemeColor({}, "mediumColor");
  const mainColor = useThemeColor({}, "mainColor");
  return (
    <View
      style={{
        width: size + 4,
        height: size + 4,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Svg width={size + 4} height={size + 4} viewBox="-1 -1 24 23" fill="none">
        <Path
          d="M21.7633 18.3448V10.3535C21.7633 9.15378 21.2841 8.00249 20.4128 7.17785C19.3913 6.21119 17.9742 4.90712 16.8301 3.99377C14.666 2.26609 13.5859 0.854492 11.0001 0.854492C8.41418 0.854492 7.33409 2.26609 5.16997 3.99377C4.0259 4.90712 2.60877 6.21119 1.58735 7.17785C0.716 8.00249 0.236816 9.15378 0.236816 10.3535V18.3448C0.236816 19.8309 1.44153 20.6373 2.92763 20.6373H6.76391C7.3162 20.6373 7.76391 20.1896 7.76391 19.6373V15.3002V14.3393C7.76391 12.5285 9.2319 11.0605 11.0428 11.0605C12.8536 11.0605 14.3216 12.5285 14.3216 14.3393V15.3002V19.6373C14.3216 20.1896 14.7693 20.6373 15.3216 20.6373H19.0725C20.5586 20.6373 21.7633 19.8309 21.7633 18.3448Z"
          fill={focused ? "black" : "transparent"}
          stroke={focused ? "black" : mediumColor}
          strokeWidth={2.25}
        />
      </Svg>
    </View>
  );
};

const BookingsIcon = ({ focused, color, size }) => {
  const mainColor = useThemeColor({}, "mainColor");
  const mediumColor = useThemeColor({}, "mediumColor");
  return (
    <View
      style={{
        width: size + 4,
        height: size + 4,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Svg width={size + 4} height={size + 4} viewBox="0 0 21 24" fill="none">
        <Rect
          x="1.13867"
          y="3.53809"
          width="18.4615"
          height="18.4615"
          rx="5.12821"
          stroke={focused ? "black" : mediumColor}
          strokeWidth="2.25"
          fill={focused ? "transparent" : "transparent"}
        />
        <Path
          d="M14.985 2L14.985 5.07692"
          stroke={focused ? "black" : mediumColor}
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M5.75403 2L5.75403 5.07692"
          stroke={focused ? "black" : mediumColor}
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M4.72852 10.9755H5.75416"
          stroke={focused ? "black" : mediumColor}
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M9.85645 10.9755H10.8821"
          stroke={focused ? "black" : mediumColor}
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M14.9849 10.9755H16.0105"
          stroke={focused ? "black" : mediumColor}
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M4.72852 15.078H5.75416"
          stroke={focused ? "black" : mediumColor}
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M9.85645 15.078H10.8821"
          stroke={focused ? "black" : mediumColor}
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M14.9849 15.078H16.0105"
          stroke={focused ? "black" : mediumColor}
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
};

const NotificationsIcon = ({ focused, color, size }) => {
  const mediumColor = useThemeColor({}, "mediumColor");
  return (
    <View
      style={{
        width: size + 4,
        height: size + 4,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Svg width={size + 4} height={size + 4} viewBox="-1 -1 19 26" fill="none">
        <Path
          d="M8.7998 2L8.79985 0.875H8.7998V2ZM15.8613 13.626L16.9863 13.626V13.626H15.8613ZM13.3945 16.5117L13.549 17.6261L13.549 17.6261L13.3945 16.5117ZM8.7998 16.9072V18.0322H8.79982L8.7998 16.9072ZM4.2041 16.5117L4.04958 17.6261H4.04958L4.2041 16.5117ZM1.73828 13.626H0.613281V13.626L1.73828 13.626ZM15.5252 12.2462L14.5271 12.7652L15.5252 12.2462ZM8.7998 2L8.79976 3.125C11.2116 3.1251 13.167 5.08042 13.167 7.49219H14.292H15.417C15.417 3.83769 12.4542 0.875149 8.79985 0.875L8.7998 2ZM14.292 7.49219H13.167V9.20575H14.292H15.417V7.49219H14.292ZM15.5252 12.2462L14.5271 12.7652C14.6605 13.0217 14.7363 13.3134 14.7363 13.626H15.8613H16.9863C16.9863 12.9434 16.8194 12.2966 16.5233 11.7271L15.5252 12.2462ZM15.8613 13.626L14.7363 13.626C14.7363 14.5365 14.091 15.2794 13.24 15.3974L13.3945 16.5117L13.549 17.6261C15.5632 17.3468 16.9863 15.6079 16.9863 13.626L15.8613 13.626ZM13.3945 16.5117L13.24 15.3974C11.8268 15.5933 10.1133 15.7822 8.79979 15.7822L8.7998 16.9072L8.79982 18.0322C10.2764 18.0322 12.1174 17.8246 13.549 17.6261L13.3945 16.5117ZM8.7998 16.9072V15.7822C7.48607 15.7822 5.77198 15.5934 4.35862 15.3974L4.2041 16.5117L4.04958 17.6261C5.48144 17.8246 7.32308 18.0322 8.7998 18.0322V16.9072ZM4.2041 16.5117L4.35862 15.3974C3.50821 15.2795 2.86329 14.5371 2.86328 13.626L1.73828 13.626L0.613281 13.626C0.613302 15.6074 2.03491 17.3467 4.04958 17.6261L4.2041 16.5117ZM1.73828 13.626H2.86328C2.86328 13.3133 2.93911 13.0217 3.07241 12.7652L2.07422 12.2463L1.07603 11.7275C0.780053 12.2968 0.613281 12.9436 0.613281 13.626H1.73828ZM3.30762 9.20545H4.43262V7.49219H3.30762H2.18262V9.20545H3.30762ZM3.30762 7.49219H4.43262C4.43262 5.0803 6.38792 3.125 8.7998 3.125V2V0.875C5.14527 0.875 2.18262 3.83766 2.18262 7.49219H3.30762ZM2.07422 12.2463L3.07241 12.7652C3.1868 12.5452 3.31369 12.3254 3.45871 12.0707C3.59838 11.8254 3.75235 11.5519 3.89181 11.2668C4.1692 10.6997 4.43262 10.0033 4.43262 9.20545H3.30762H2.18262C2.18262 9.50806 2.0831 9.84384 1.87069 10.2781C1.76524 10.4936 1.64259 10.713 1.50341 10.9574C1.36959 11.1925 1.21542 11.4593 1.07603 11.7275L2.07422 12.2463ZM14.292 9.20575H13.167C13.167 10.0034 13.4303 10.6998 13.7077 11.2668C13.8471 11.5519 14.001 11.8254 14.1407 12.0707C14.2857 12.3254 14.4126 12.5451 14.5271 12.7652L15.5252 12.2462L16.5233 11.7271C16.3839 11.4591 16.2298 11.1923 16.096 10.9574C15.9568 10.713 15.8342 10.4937 15.7288 10.2782C15.5165 9.84407 15.417 9.50833 15.417 9.20575H14.292Z"
          fill={focused ? "black" : mediumColor}
          stroke={focused ? "black" : mediumColor}
          strokeWidth="0.25"
        />
        <Path
          d="M10.7612 20.9482C10.3395 21.5825 9.61847 22.0004 8.79976 22.0004C7.98106 22.0004 7.25998 21.5825 6.8383 20.9482"
          fill={focused ? mediumColor : "black"}
          strokeLinecap="round"
          stroke={focused ? "black" : mediumColor}
          strokeWidth="2.25"
        />
      </Svg>
    </View>
  );
};

const MenuIcon = ({ focused, color, size }) => {
  const mainColor = useThemeColor({}, "mainColor");
  const mediumColor = useThemeColor({}, "mediumColor");
  return (
    <View
      style={{
        width: size + 4,
        height: size + 4,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Svg width={size + 4} height={size + 4} viewBox="0 0 26 18" fill="none">
        <Path
          d="M24 2L2 2"
          stroke={focused ? "black" : mediumColor}
          strokeWidth={2.25}
          strokeLinecap="round"
        />
        <Path
          d="M24 9L2 9"
          stroke={focused ? "black" : mediumColor}
          strokeWidth={2.25}
          strokeLinecap="round"
        />
        <Path
          d="M24 16H2"
          stroke={focused ? "black" : mediumColor}
          strokeWidth={2.25}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
};

// Custom Tab Bar with Animated Dot
const CustomTabBar = (props) => {
  const dotPosition = useRef(new Animated.Value(0)).current;
  const screenWidth = Dimensions.get("window").width;
  const tabWidth = screenWidth / 4; // 4 tabs
  const dotWidth = 6;
  const mainColor = useThemeColor({}, "mainColor");
  const mediumColor = useThemeColor({}, "mediumColor");

  useEffect(() => {
    const animateDot = (tabIndex) => {
      Animated.spring(dotPosition, {
        toValue: tabIndex * tabWidth + tabWidth / 2 - dotWidth / 2,
        useNativeDriver: false,
        tension: 100,
        friction: 8,
      }).start();
    };

    animateDot(props.state.index);
  }, [props.state.index, tabWidth]);

  return (
    <View>
      {/* Default tab bar */}
      <View
        style={[
          props.style,
          { flexDirection: "row", height: 80, backgroundColor: "white" },
        ]}
      >
        {props.state.routes.map((route, index) => {
          const { options } = props.descriptors[route.key];

          const isFocused = props.state.index === index;

          const onPress = () => {
            const event = props.navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              props.navigation.navigate(route.name);
            }
          };

          return (
            <TouchableOpacity
              key={route.key}
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                paddingVertical: 12,
                height: 60,
              }}
              onPress={onPress}
            >
              <View
                style={{
                  width: 28,
                  height: 28,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {options.tabBarIcon &&
                  options.tabBarIcon({
                    focused: isFocused,
                    color: isFocused ? "#000" : "#8E8E93",
                    size: 24,
                  })}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Animated Dot */}
      <Animated.View
        style={{
          position: "absolute",
          bottom: 25,
          left: dotPosition,
          width: 6,
          height: 6,
          backgroundColor: mainColor,
          borderRadius: 3,
        }}
      />
    </View>
  );
};

export default function TabLayout() {
  const mainColor = useThemeColor({}, "primary");

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        tabBarStyle: {
          backgroundColor: "white",
          borderTopWidth: 1,
          borderTopColor: "#E5E5E7",

          paddingBottom: 10,
          paddingTop: 8,
        },
        headerShown: false,
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <HomeIcon focused={focused} color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <BookingsIcon focused={focused} color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <NotificationsIcon focused={focused} color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="menu"
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <MenuIcon focused={focused} color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
