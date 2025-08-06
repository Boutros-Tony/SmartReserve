import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Modal,
} from "react-native";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect } from "react";
import { BarChart, LineChart, PieChart } from "react-native-gifted-charts";
import { getAllBookings } from "@/utils/bookingService";
import { getAllUsers } from "@/utils/userService";
import moment from "moment";
import { useThemeColor } from "@/hooks/useThemeColor";

const screenWidth = Dimensions.get("window").width;

// Filter options - reordered with All Time first
const FILTER_OPTIONS = [
  { key: "allTime", label: "All Time" },
  { key: "last30days", label: "Last 30 Days" },
  { key: "last3months", label: "Last 3 Months" },
  { key: "last6months", label: "Last 6 Months" },
  { key: "thisYear", label: "This Year" },
  { key: "specificYear", label: "Specific Year" },
  { key: "specificMonth", label: "Specific Month" },
  { key: "specificDay", label: "Specific Day" },
];

// Generate years (current year and 4 years back)
const generateYears = () => {
  const currentYear = moment().year();
  const years = [];
  for (let i = 0; i < 5; i++) {
    years.push(currentYear - i);
  }
  return years;
};

// Generate months for a specific year
const generateMonths = (year) => {
  const months = [];
  const currentYear = moment().year();
  const currentMonth = moment().month();

  for (let i = 0; i < 12; i++) {
    // If it's current year, only show months up to current month
    if (year === currentYear && i > currentMonth) break;

    months.push({
      value: i,
      label: moment().month(i).format("MMMM"),
      fullLabel: `${moment().month(i).format("MMMM")} ${year}`,
    });
  }
  return months;
};

// Generate days for month selection
const generateDaysInMonth = (year, month) => {
  const startOfMonth = moment().year(year).month(month).startOf("month");
  const daysInMonth = startOfMonth.daysInMonth();
  const days = [];

  for (let i = 1; i <= daysInMonth; i++) {
    const date = startOfMonth.clone().date(i);
    days.push({
      value: i,
      date: date.format("YYYY-MM-DD"),
      label: date.format("dddd, MMM D"),
      fullLabel: date.format("dddd, MMMM D, YYYY"),
    });
  }
  return days;
};

// Generate color variations based on main color
const generateServiceColors = (mainColor, count) => {
  const colors = [];
  const baseOpacities = [1, 0.8, 0.6, 0.4, 0.9, 0.7, 0.5, 0.3];

  for (let i = 0; i < count; i++) {
    const opacity = baseOpacities[i % baseOpacities.length];
    // Convert hex to rgba
    const hex = mainColor.replace("#", "");
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    colors.push(`rgba(${r}, ${g}, ${b}, ${opacity})`);
  }
  return colors;
};

export default function Analytics() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState("allTime"); // Changed default to allTime
  const [selectedYear, setSelectedYear] = useState(moment().year());
  const [selectedMonth, setSelectedMonth] = useState(moment().month());
  const [selectedDay, setSelectedDay] = useState(moment().date());
  const [selectedDate, setSelectedDate] = useState(
    moment().format("YYYY-MM-DD")
  );
  const [showYearModal, setShowYearModal] = useState(false);
  const [showMonthModal, setShowMonthModal] = useState(false);
  const [showDayModal, setShowDayModal] = useState(false);
  const [allBookings, setAllBookings] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [stats, setStats] = useState({
    totalBookings: 0,
    totalRevenue: 0,
    totalCustomers: 0,
    averageBookingValue: 0,
    bookingsPerDay: [],
    serviceDistribution: [],
    revenueData: {
      labels: [],
      datasets: [{ data: [] }],
    },
    peakTimeData: {
      labels: [],
      datasets: [{ data: [] }],
    },
    staffPerformanceData: {
      labels: [],
      datasets: [{ data: [] }],
    },
    dayOfWeekData: {
      labels: [],
      datasets: [{ data: [] }],
    },
  });

  const mainColor = useThemeColor({}, "mainColor");

  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    if (allBookings.length > 0) {
      calculateStats();
    }
  }, [
    selectedFilter,
    selectedYear,
    selectedMonth,
    selectedDay,
    selectedDate,
    allBookings,
    allUsers,
  ]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [bookingsResult, usersResult] = await Promise.all([
        getAllBookings(),
        getAllUsers(),
      ]);

      if (bookingsResult.success && usersResult.success) {
        setAllBookings(bookingsResult.data);
        setAllUsers(usersResult.data);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredBookings = () => {
    const now = moment();
    let startDate, endDate;

    switch (selectedFilter) {
      case "last30days":
        startDate = now.clone().subtract(30, "days");
        break;
      case "last3months":
        startDate = now.clone().subtract(3, "months");
        break;
      case "last6months":
        startDate = now.clone().subtract(6, "months");
        break;
      case "thisYear":
        startDate = now.clone().startOf("year");
        break;
      case "specificYear":
        startDate = moment().year(selectedYear).startOf("year");
        endDate = moment().year(selectedYear).endOf("year");
        break;
      case "specificMonth":
        startDate = moment()
          .year(selectedYear)
          .month(selectedMonth)
          .startOf("month");
        endDate = moment()
          .year(selectedYear)
          .month(selectedMonth)
          .endOf("month");
        break;
      case "specificDay":
        startDate = moment(selectedDate).startOf("day");
        endDate = moment(selectedDate).endOf("day");
        break;
      case "allTime":
        return allBookings;
      default:
        return allBookings;
    }

    return allBookings.filter((booking) => {
      const bookingDate = moment(booking.bookingDate);
      if (endDate) {
        return bookingDate.isBetween(startDate, endDate, "day", "[]");
      }
      return (
        bookingDate.isAfter(startDate) || bookingDate.isSame(startDate, "day")
      );
    });
  };

  const calculateStats = () => {
    const bookings = getFilteredBookings();
    const users = allUsers;

    // Calculate total revenue and average booking value
    const revenue = bookings.reduce(
      (sum, booking) => sum + (booking.service?.price || 0),
      0
    );

    // Group bookings by service
    const serviceGroups = bookings.reduce((acc, booking) => {
      const serviceName = booking.service?.label || "Unknown";
      acc[serviceName] = (acc[serviceName] || 0) + 1;
      return acc;
    }, {});

    // Get date range for daily bookings based on filter - Enhanced UX
    const getDailyBookingsData = () => {
      let points = [];

      switch (selectedFilter) {
        case "specificDay":
          // For specific day, show hourly breakdown
          const hourlyData = Array.from({ length: 24 }, (_, i) => {
            const hour = i.toString().padStart(2, "0");
            const hourKey = `${hour}:00`;
            return {
              date: `${selectedDate} ${hourKey}`,
              count: bookings.filter((b) => {
                if (b.bookingDate === selectedDate && b.bookingTime) {
                  const bookingHour = moment(b.bookingTime, "HH:mm").format(
                    "HH"
                  );
                  return bookingHour === hour;
                }
                return false;
              }).length,
              label: hourKey,
            };
          });
          return hourlyData;

        case "specificMonth":
          // For specific month, show weekly breakdown instead of daily
          const startOfMonth = moment()
            .year(selectedYear)
            .month(selectedMonth)
            .startOf("month");
          const endOfMonth = moment()
            .year(selectedYear)
            .month(selectedMonth)
            .endOf("month");
          const weeks = [];
          let currentWeek = startOfMonth.clone().startOf("week");

          while (
            currentWeek.isBefore(endOfMonth) ||
            currentWeek.isSame(endOfMonth, "week")
          ) {
            const weekStart = currentWeek.clone();
            const weekEnd = currentWeek.clone().endOf("week");
            const weekLabel = `${weekStart.format("MMM D")} - ${weekEnd.format(
              "D"
            )}`;

            weeks.push({
              date: weekStart.format("YYYY-MM-DD"),
              count: bookings.filter((b) => {
                const bookingDate = moment(b.bookingDate);
                return bookingDate.isBetween(weekStart, weekEnd, "day", "[]");
              }).length,
              label: weekLabel,
            });

            currentWeek.add(1, "week");
          }
          return weeks;

        case "specificYear":
          // For specific year, show quarterly breakdown
          const quarters = [
            {
              label: "Q1",
              start: moment().year(selectedYear).month(0).startOf("month"),
              end: moment().year(selectedYear).month(2).endOf("month"),
            },
            {
              label: "Q2",
              start: moment().year(selectedYear).month(3).startOf("month"),
              end: moment().year(selectedYear).month(5).endOf("month"),
            },
            {
              label: "Q3",
              start: moment().year(selectedYear).month(6).startOf("month"),
              end: moment().year(selectedYear).month(8).endOf("month"),
            },
            {
              label: "Q4",
              start: moment().year(selectedYear).month(9).startOf("month"),
              end: moment().year(selectedYear).month(11).endOf("month"),
            },
          ];

          return quarters.map((quarter) => ({
            date: quarter.start.format("YYYY-MM-DD"),
            count: bookings.filter((b) => {
              const bookingDate = moment(b.bookingDate);
              return bookingDate.isBetween(
                quarter.start,
                quarter.end,
                "day",
                "[]"
              );
            }).length,
            label: quarter.label,
          }));

        default:
          // For other filters, show reasonable time chunks
          let days, step;

          switch (selectedFilter) {
            case "last30days":
              days = 30;
              step = 1;
              break;
            case "last3months":
              days = 90;
              step = 3; // Every 3 days
              break;
            case "last6months":
              days = 180;
              step = 6; // Every 6 days
              break;
            case "thisYear":
              days = moment().dayOfYear();
              step = Math.max(1, Math.floor(days / 20)); // Max 20 points
              break;
            case "allTime":
              days = Math.max(
                30,
                moment().diff(moment(bookings[0]?.bookingDate), "days") || 30
              );
              step = Math.max(1, Math.floor(days / 25)); // Max 25 points
              break;
            default:
              days = 30;
              step = 1;
          }

          for (let i = 0; i < days; i += step) {
            const date = moment().subtract(i, "days").format("YYYY-MM-DD");
            points.push({
              date,
              count: bookings.filter((b) => b.bookingDate === date).length,
            });
          }
          return points.reverse();
      }
    };

    // Get revenue data based on filter - Enhanced for better UX
    const getRevenueData = () => {
      let groupBy, labels;

      switch (selectedFilter) {
        case "specificDay":
          // For specific day, show hourly revenue
          groupBy = "hour";
          labels = [];
          for (let i = 9; i <= 21; i++) {
            // Business hours 9 AM to 9 PM
            labels.push(`${i.toString().padStart(2, "0")}:00`);
          }
          break;

        case "specificMonth":
          // For specific month, show weekly revenue
          groupBy = "week";
          labels = [];
          const startOfMonth = moment()
            .year(selectedYear)
            .month(selectedMonth)
            .startOf("month");
          const endOfMonth = moment()
            .year(selectedYear)
            .month(selectedMonth)
            .endOf("month");
          let currentWeek = startOfMonth.clone().startOf("week");

          while (
            currentWeek.isBefore(endOfMonth) ||
            currentWeek.isSame(endOfMonth, "week")
          ) {
            const weekStart = currentWeek.clone();
            const weekEnd = currentWeek.clone().endOf("week");
            labels.push(`${weekStart.format("MMM D")}-${weekEnd.format("D")}`);
            currentWeek.add(1, "week");
          }
          break;

        case "specificYear":
          // For specific year, show quarterly revenue
          groupBy = "quarter";
          labels = ["Q1", "Q2", "Q3", "Q4"];
          break;

        case "last30days":
        case "last3months":
          groupBy = "week";
          labels = [];
          for (let i = 0; i < (selectedFilter === "last30days" ? 4 : 12); i++) {
            labels.push(moment().subtract(i, "weeks").format("MMM DD"));
          }
          labels = labels.reverse();
          break;

        case "last6months":
        case "thisYear":
        case "allTime":
          groupBy = "month";
          labels = [];
          const monthsToShow = selectedFilter === "last6months" ? 6 : 12;
          for (let i = 0; i < monthsToShow; i++) {
            labels.push(moment().subtract(i, "months").format("MMM"));
          }
          labels = labels.reverse();
          break;
      }

      const revenueByPeriod = {};

      bookings.forEach((booking) => {
        let key;
        const bookingMoment = moment(booking.bookingDate);

        if (groupBy === "hour" && booking.bookingTime) {
          key = moment(booking.bookingTime, "HH:mm").format("HH:00");
        } else if (groupBy === "week") {
          if (selectedFilter === "specificMonth") {
            const weekStart = bookingMoment.clone().startOf("week");
            const weekEnd = bookingMoment.clone().endOf("week");
            key = `${weekStart.format("MMM D")}-${weekEnd.format("D")}`;
          } else {
            key = bookingMoment.format("MMM DD");
          }
        } else if (groupBy === "quarter") {
          const month = bookingMoment.month();
          if (month < 3) key = "Q1";
          else if (month < 6) key = "Q2";
          else if (month < 9) key = "Q3";
          else key = "Q4";
        } else {
          key = bookingMoment.format("MMM");
        }

        revenueByPeriod[key] =
          (revenueByPeriod[key] || 0) + (booking.service?.price || 0);
      });

      return {
        labels,
        datasets: [
          {
            data: labels.map((label) => revenueByPeriod[label] || 0),
          },
        ],
      };
    };

    // Peak time data - bookings by hour
    const hourlyBookings = bookings.reduce((acc, booking) => {
      if (booking.bookingTime) {
        const hour = moment(booking.bookingTime, "HH:mm").format("HH");
        const hourKey = `${hour}:00`;
        acc[hourKey] = (acc[hourKey] || 0) + 1;
      }
      return acc;
    }, {});

    // Create complete 24-hour data (9 AM to 9 PM for business hours)
    const businessHours = Array.from({ length: 13 }, (_, i) => {
      const hour = (i + 9).toString().padStart(2, "0");
      return `${hour}:00`;
    });

    const peakTimeLabels = businessHours;
    const peakTimeData = businessHours.map((hour) => hourlyBookings[hour] || 0);

    // Staff Performance Data - bookings per staff member
    const staffBookings = bookings.reduce((acc, booking) => {
      if (booking.staff?.name) {
        const staffName = booking.staff.name;
        acc[staffName] = (acc[staffName] || 0) + 1;
      }
      return acc;
    }, {});

    const staffLabels = Object.keys(staffBookings);
    const staffData = Object.values(staffBookings);

    // Day of Week Distribution
    const dayOfWeekBookings = bookings.reduce((acc, booking) => {
      if (booking.bookingDate) {
        const dayName = moment(booking.bookingDate).format("ddd"); // Mon, Tue, etc.
        acc[dayName] = (acc[dayName] || 0) + 1;
      }
      return acc;
    }, {});

    // Ensure all days are represented
    const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const dayOfWeekLabels = weekDays;
    const dayOfWeekData = weekDays.map((day) => dayOfWeekBookings[day] || 0);

    // Service Distribution for Bar Chart - Using main color variations
    const serviceEntries = Object.entries(serviceGroups);
    const serviceColors = generateServiceColors(
      mainColor,
      serviceEntries.length
    );

    const serviceDistribution = serviceEntries.map(([name, value], index) => ({
      value: value,
      label: name.length > 10 ? name.substring(0, 10) + "..." : name,
      frontColor: serviceColors[index],
      name: name,
      count: value,
    }));

    setStats({
      totalBookings: bookings.length,
      totalRevenue: revenue,
      totalCustomers: users.length,
      averageBookingValue: bookings.length > 0 ? revenue / bookings.length : 0,
      bookingsPerDay: getDailyBookingsData(),
      serviceDistribution: serviceDistribution,
      revenueData: getRevenueData(),
      peakTimeData: {
        labels: peakTimeLabels,
        datasets: [
          {
            data: peakTimeData,
          },
        ],
      },
      staffPerformanceData: {
        labels: staffLabels,
        datasets: [
          {
            data: staffData,
          },
        ],
      },
      dayOfWeekData: {
        labels: dayOfWeekLabels,
        datasets: [
          {
            data: dayOfWeekData,
          },
        ],
      },
    });
  };

  const getFilterLabel = () => {
    switch (selectedFilter) {
      case "specificYear":
        return `Year ${selectedYear}`;
      case "specificMonth":
        return `${moment()
          .month(selectedMonth)
          .format("MMMM")} ${selectedYear}`;
      case "specificDay":
        return moment(selectedDate).format("MMMM D, YYYY");
      default:
        return FILTER_OPTIONS.find((f) => f.key === selectedFilter)?.label;
    }
  };

  const handleFilterChange = (filterKey) => {
    setSelectedFilter(filterKey);
    if (filterKey === "specificYear") {
      setShowYearModal(true);
    } else if (filterKey === "specificMonth") {
      setShowMonthModal(true);
    } else if (filterKey === "specificDay") {
      setShowDayModal(true);
    }
  };

  const clearFilters = () => {
    setSelectedFilter("allTime");
    setSelectedYear(moment().year());
    setSelectedMonth(moment().month());
    setSelectedDay(moment().date());
    setSelectedDate(moment().format("YYYY-MM-DD"));
  };

  const handleDaySelect = (day) => {
    setSelectedDay(day.value);
    setSelectedDate(day.date);
    setShowDayModal(false);
  };

  const getRandomColor = () => {
    const colors = [
      "#FF6384",
      "#36A2EB",
      "#FFCE56",
      "#4BC0C0",
      "#9966FF",
      "#FF9F40",
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={mainColor} />
        </ThemedView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        Platform.OS === "android" && { paddingTop: StatusBar.currentHeight },
      ]}
    >
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={mainColor} />
          </TouchableOpacity>
          <ThemedText style={styles.title}>Analytics</ThemedText>
          <TouchableOpacity onPress={clearFilters} style={styles.clearButton}>
            <Ionicons name="refresh" size={20} color={mainColor} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          {/* Filter Options */}
          <View style={styles.filterContainer}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filterScrollView}
            >
              {FILTER_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.filterButton,
                    selectedFilter === option.key && {
                      backgroundColor: mainColor,
                    },
                  ]}
                  onPress={() => handleFilterChange(option.key)}
                >
                  <ThemedText
                    style={[
                      styles.filterButtonText,
                      selectedFilter === option.key && { color: "white" },
                    ]}
                  >
                    {option.key === "specificYear" &&
                    selectedFilter === "specificYear"
                      ? `${selectedYear}`
                      : option.key === "specificMonth" &&
                        selectedFilter === "specificMonth"
                      ? `${moment()
                          .month(selectedMonth)
                          .format("MMM")} ${selectedYear}`
                      : option.key === "specificDay" &&
                        selectedFilter === "specificDay"
                      ? moment(selectedDate).format("MMM D")
                      : option.label}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Summary Cards */}
          <View style={styles.summaryContainer}>
            <View style={styles.summaryCard}>
              <ThemedText style={styles.summaryLabel}>
                Total Bookings
              </ThemedText>
              <ThemedText style={[styles.summaryValue, { color: mainColor }]}>
                {stats.totalBookings}
              </ThemedText>
            </View>
            <View style={styles.summaryCard}>
              <ThemedText style={styles.summaryLabel}>Total Revenue</ThemedText>
              <ThemedText style={[styles.summaryValue, { color: mainColor }]}>
                ${stats.totalRevenue}
              </ThemedText>
            </View>
            <View style={styles.summaryCard}>
              <ThemedText style={styles.summaryLabel}>
                Total Customers
              </ThemedText>
              <ThemedText style={[styles.summaryValue, { color: mainColor }]}>
                {stats.totalCustomers}
              </ThemedText>
            </View>
            <View style={styles.summaryCard}>
              <ThemedText style={styles.summaryLabel}>
                Avg. Booking Value
              </ThemedText>
              <ThemedText style={[styles.summaryValue, { color: mainColor }]}>
                ${stats.averageBookingValue.toFixed(2)}
              </ThemedText>
            </View>
          </View>

          {/* Daily Bookings Chart */}
          <View style={styles.chartContainer}>
            <ThemedText style={styles.chartTitle}>
              {selectedFilter === "specificDay"
                ? "Hourly Bookings"
                : selectedFilter === "specificMonth"
                ? "Weekly Bookings"
                : selectedFilter === "specificYear"
                ? "Quarterly Bookings"
                : "Bookings"}{" "}
              - {getFilterLabel()}
            </ThemedText>
            <View style={styles.chartWrapper}>
              <BarChart
                data={stats.bookingsPerDay.map((day, index) => ({
                  value: day.count,
                  label:
                    day.label ||
                    (selectedFilter === "specificDay"
                      ? moment(day.date).format("HH:mm")
                      : selectedFilter === "specificMonth"
                      ? moment(day.date).format("MMM D")
                      : moment(day.date).format("DD/MM")),
                  frontColor: `rgba(150, 137, 123, 1)`,
                }))}
                width={screenWidth - 120}
                height={200}
                barWidth={selectedFilter === "specificDay" ? 15 : 30}
                spacing={selectedFilter === "specificDay" ? 8 : 15}
                backgroundColor="#FFFFFF"
                color="#96897B"
                hideRules
                xAxisLabelTextStyle={{
                  color: "#000",
                  fontSize: selectedFilter === "specificDay" ? 9 : 12,
                }}
                yAxisTextStyle={{ color: "#000", fontSize: 12 }}
                showValuesOnTopOfBars
                barBorderRadius={4}
                noOfSections={4}
              />
            </View>
          </View>

          {/* Revenue Chart */}
          <View style={styles.chartContainer}>
            <ThemedText style={styles.chartTitle}>
              {selectedFilter === "specificDay"
                ? "Hourly Revenue"
                : selectedFilter === "specificMonth"
                ? "Weekly Revenue"
                : selectedFilter === "specificYear"
                ? "Quarterly Revenue"
                : "Revenue"}{" "}
              - {getFilterLabel()}
            </ThemedText>
            <View style={styles.chartWrapper}>
              <LineChart
                data={stats.revenueData.labels.map((label, index) => ({
                  value: stats.revenueData.datasets[0].data[index] || 0,
                  label: label,
                }))}
                width={screenWidth - 120}
                height={200}
                color="#96897B"
                thickness={3}
                backgroundColor="#FFFFFF"
                curved
                hideRules
                areaChart
                startFillColor="rgba(150, 137, 123, 0.3)"
                endFillColor="rgba(150, 137, 123, 0.05)"
                startOpacity={0.8}
                endOpacity={0.1}
                xAxisLabelTextStyle={{ color: "#000", fontSize: 12 }}
                yAxisTextStyle={{ color: "#000", fontSize: 12 }}
                dataPointsColor="#96897B"
                dataPointsRadius={5}
                noOfSections={4}
              />
            </View>
          </View>

          {/* Service Distribution - Bar Chart with main color variations */}
          <View style={styles.chartContainer}>
            <ThemedText style={styles.chartTitle}>
              Service Distribution - {getFilterLabel()}
            </ThemedText>
            <View style={styles.chartWrapper}>
              <BarChart
                data={stats.serviceDistribution}
                width={screenWidth - 120}
                height={200}
                barWidth={25}
                spacing={12}
                backgroundColor="#FFFFFF"
                hideRules
                isAnimated
                animationDuration={800}
                xAxisLabelTextStyle={{ color: "#000", fontSize: 10 }}
                yAxisTextStyle={{ color: "#000", fontSize: 12 }}
                showValuesOnTopOfBars
                barBorderRadius={6}
                noOfSections={4}
              />
            </View>
          </View>

          {/* Peak Time Bookings */}
          <View style={styles.chartContainer}>
            <ThemedText style={styles.chartTitle}>
              Peak Time Bookings - {getFilterLabel()}
            </ThemedText>
            <View style={styles.chartWrapper}>
              <BarChart
                data={stats.peakTimeData.labels.map((label, index) => ({
                  value: stats.peakTimeData.datasets[0].data[index] || 0,
                  label: label,
                  frontColor: `rgba(150, 137, 123, 1)`,
                  gradientColor: `rgba(150, 137, 123, 0.6)`,
                }))}
                width={screenWidth - 120}
                height={200}
                barWidth={20}
                spacing={6}
                backgroundColor="#FFFFFF"
                color="#96897B"
                hideRules
                isAnimated
                animationDuration={1000}
                xAxisLabelTextStyle={{ color: "#000", fontSize: 10 }}
                yAxisTextStyle={{ color: "#000", fontSize: 12 }}
                showValuesOnTopOfBars
                barBorderRadius={4}
                noOfSections={4}
              />
            </View>
          </View>

          {/* Staff Performance */}
          <View style={styles.chartContainer}>
            <ThemedText style={styles.chartTitle}>
              Staff Performance (Bookings) - {getFilterLabel()}
            </ThemedText>
            <View style={styles.chartWrapper}>
              <BarChart
                data={stats.staffPerformanceData.labels.map((label, index) => ({
                  value:
                    stats.staffPerformanceData.datasets[0].data[index] || 0,
                  label:
                    label.length > 8 ? label.substring(0, 8) + "..." : label,
                  frontColor: `rgba(150, 137, 123, 1)`,
                }))}
                width={screenWidth - 120}
                height={200}
                barWidth={25}
                spacing={12}
                backgroundColor="#FFFFFF"
                color="#96897B"
                hideRules
                horizontal={false}
                isAnimated
                animationDuration={800}
                xAxisLabelTextStyle={{ color: "#000", fontSize: 9 }}
                yAxisTextStyle={{ color: "#000", fontSize: 12 }}
                showValuesOnTopOfBars
                barBorderRadius={6}
                noOfSections={4}
              />
            </View>
          </View>

          {/* Day of Week Distribution */}
          <View style={styles.chartContainer}>
            <ThemedText style={styles.chartTitle}>
              Bookings by Day of Week - {getFilterLabel()}
            </ThemedText>
            <View style={styles.chartWrapper}>
              <LineChart
                data={stats.dayOfWeekData.labels.map((label, index) => ({
                  value: stats.dayOfWeekData.datasets[0].data[index] || 0,
                  label: label,
                }))}
                width={screenWidth - 120}
                height={200}
                color="#96897B"
                thickness={4}
                backgroundColor="#FFFFFF"
                hideRules
                isAnimated
                animationDuration={1200}
                xAxisLabelTextStyle={{ color: "#000", fontSize: 12 }}
                yAxisTextStyle={{ color: "#000", fontSize: 12 }}
                dataPointsColor="#96897B"
                dataPointsRadius={6}
                dataPointsWidth={3}
                noOfSections={4}
                showVerticalLines={false}
                textShiftY={-5}
                textShiftX={-5}
                textColor1="#96897B"
                textFontSize={12}
              />
            </View>
          </View>
        </ScrollView>

        {/* Year Selection Modal */}
        <Modal
          visible={showYearModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowYearModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <ThemedText style={styles.modalTitle}>Select Year</ThemedText>
              <ScrollView style={styles.modalScrollView}>
                {generateYears().map((year) => (
                  <TouchableOpacity
                    key={year}
                    style={[
                      styles.modalOption,
                      selectedYear === year && { backgroundColor: mainColor },
                    ]}
                    onPress={() => {
                      setSelectedYear(year);
                      setShowYearModal(false);
                    }}
                  >
                    <ThemedText
                      style={[
                        styles.modalOptionText,
                        selectedYear === year && { color: "white" },
                      ]}
                    >
                      {year}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowYearModal(false)}
              >
                <ThemedText style={styles.modalCloseText}>Cancel</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Month Selection Modal */}
        <Modal
          visible={showMonthModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowMonthModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <ThemedText style={styles.modalTitle}>Select Month</ThemedText>
              <ScrollView style={styles.modalScrollView}>
                {generateMonths(selectedYear).map((month) => (
                  <TouchableOpacity
                    key={month.value}
                    style={[
                      styles.modalOption,
                      selectedMonth === month.value && {
                        backgroundColor: mainColor,
                      },
                    ]}
                    onPress={() => {
                      setSelectedMonth(month.value);
                      setShowMonthModal(false);
                    }}
                  >
                    <ThemedText
                      style={[
                        styles.modalOptionText,
                        selectedMonth === month.value && { color: "white" },
                      ]}
                    >
                      {month.fullLabel}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowMonthModal(false)}
              >
                <ThemedText style={styles.modalCloseText}>Cancel</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Day Selection Modal */}
        <Modal
          visible={showDayModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowDayModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <ThemedText style={styles.modalTitle}>Select Day</ThemedText>
              <ScrollView style={styles.modalScrollView}>
                {generateDaysInMonth(selectedYear, selectedMonth).map((day) => (
                  <TouchableOpacity
                    key={day.value}
                    style={[
                      styles.modalOption,
                      selectedDate === day.date && {
                        backgroundColor: mainColor,
                      },
                    ]}
                    onPress={() => handleDaySelect(day)}
                  >
                    <ThemedText
                      style={[
                        styles.modalOptionText,
                        selectedDate === day.date && { color: "white" },
                      ]}
                    >
                      {day.fullLabel}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowDayModal(false)}
              >
                <ThemedText style={styles.modalCloseText}>Cancel</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
  },
  clearButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  filterContainer: {
    marginBottom: 20,
  },
  filterScrollView: {
    flexGrow: 0,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F8F9FA",
    borderWidth: 1,
    borderColor: "#E9ECEF",
    marginRight: 10,
    minWidth: 80,
    alignItems: "center",
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6B7280",
  },
  summaryContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  summaryCard: {
    width: "48%",
    backgroundColor: "#F8F9FA",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E9ECEF",
  },
  summaryLabel: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: "700",
    marginBottom: 4,
  },
  chartContainer: {
    marginBottom: 24,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E9ECEF",
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 16,
    color: "#1F2937",
  },
  chartWrapper: {
    justifyContent: "center",
    alignItems: "center",
  },
  pieChartWrapper: {
    justifyContext: "center",
    alignItems: "center",
  },
  legendContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 15,
    paddingHorizontal: 10,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 8,
    marginVertical: 5,
    minWidth: "30%",
    maxWidth: "45%",
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  legendText: {
    fontSize: 12,
    color: "#7F7F7F",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 20,
    width: "80%",
    maxHeight: "70%",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 20,
  },
  modalScrollView: {
    maxHeight: 300,
  },
  modalOption: {
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    backgroundColor: "#F8F9FA",
    borderWidth: 1,
    borderColor: "#E9ECEF",
  },
  modalOptionText: {
    fontSize: 16,
    textAlign: "center",
    fontWeight: "500",
  },
  modalCloseButton: {
    marginTop: 15,
    padding: 15,
    backgroundColor: "#F8F9FA",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E9ECEF",
  },
  modalCloseText: {
    fontSize: 16,
    textAlign: "center",
    fontWeight: "500",
    color: "#6B7280",
  },
});
