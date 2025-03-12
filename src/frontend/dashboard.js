//importing and registering necessary components
import React, { useState, useEffect } from "react";
import { Line } from "react-chartjs-2";
import axios from "axios";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import Select from "react-select";
import annotationPlugin from "chartjs-plugin-annotation";
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  annotationPlugin
);

const No2LineChart = () => {
  const [data, setData] = useState([]); // State to receive the retrived data
  const [timeRange, setTimeRange] = useState("24h"); //state to tract the user input of selector

  const options = [
    { value: "24h", label: "Last 24 hours" },
    { value: "48h", label: "Last 48 hours" },
    { value: "7d", label: "Last 7 days" },
    { value: "30d", label: "Last 30 days" },
  ]; // options for selector component

  // AQI Calculation function
  const calculateAQI = (concentration) => {
    // Define breakpoints for NO₂ AQI
    const breakpoints = [
      { high: 53, low: 0, Ihigh: 50, Ilow: 0 },
      { high: 100, low: 54, Ihigh: 100, Ilow: 51 },
      { high: 360, low: 101, Ihigh: 150, Ilow: 101 },
      { high: 649, low: 361, Ihigh: 200, Ilow: 151 },
      { high: 1249, low: 650, Ihigh: 300, Ilow: 201 },
      { high: Infinity, low: 1250, Ihigh: 500, Ilow: 301 },
    ];

    for (let i = 0; i < breakpoints.length; i++) {
      const { high, low, Ihigh, Ilow } = breakpoints[i];
      if (concentration >= low && concentration <= high) {
        // Calculate AQI based on linear formula
        return Math.round(
          ((concentration - low) / (high - low)) * (Ihigh - Ilow) + Ilow
        );
      }
    }
    return 0; // Default to 0 if no breakpoints match
  };

  // Function to get AQI color based on the value
  const getAQIColor = (aqi) => {
    if (aqi <= 50) return "green";
    if (aqi <= 100) return "yellow";
    if (aqi <= 150) return "orange";
    if (aqi <= 200) return "red";
    if (aqi <= 300) return "purple";
    return "maroon";
  };

  // Fetch data and calculate AQI
  useEffect(() => {
    const fetchData = () => {
      axios
        .get(`http://localhost:3001/api/no2data?range=${timeRange}`)
        .then((response) => {
          const updatedData = response.data.map((entry) => {
            const aqi = calculateAQI(entry.value);
            return { ...entry, aqi, color: getAQIColor(aqi) };
          });
          setData(updatedData);
        })
        .catch((error) => {
          console.error("Error fetching NO₂ data:", error);
        });
    };

    // Retirve data initially
    fetchData();

    // Set interval to Retireve data every hour
    const intervalId = setInterval(fetchData, 3600000);
    // Cleanup interval when component unmounts or when the time range changes
    return () => clearInterval(intervalId);
  }, [timeRange]);

  //to display the highest no2 value among all
  const highestValue = data.reduce(
    (max, entry) => (entry.value > max.value ? entry : max),
    { value: -Infinity }
  );
  // to display thw lowest no2 value among all
  const lowestValue = data.reduce(
    (min, entry) => (entry.value < min.value ? entry : min),
    { value: Infinity }
  );
  // Prepare chart data
  const chartData = {
    labels: data.map((entry) => entry.time), // X-axis: time in hours
    datasets: [
      {
        label: "NO₂ Concentration (µg/m³)",
        data: data.map((entry) => entry.value), // Y-axis: NO₂ concentration values
        borderColor: "rgba(75, 192, 192, 1)",
        backgroundColor: "rgba(75, 192, 192, 0.2)",
        fill: true,
        tension: 0.4,
      },
    ],
  };
  //formatting the chart
  const chartOptions = {
    plugins: {
      annotation: {
        annotations: {
          safeLevel: {
            type: "line",
            yMin: 25,
            yMax: 25,
            borderColor: "green",
            borderWidth: 2,
            borderDash: [6, 6],
            label: {
              display: true,
              content: "Safe Level (25 µg/m³)",
              position: "end",
              backgroundColor: "green",
              color: "white",
            },
          },
          moderateLevel: {
            type: "line",
            yMin: 35,
            yMax: 35,
            borderColor: "orange",
            borderWidth: 2,
            borderDash: [6, 6],
            label: {
              display: true,
              content: "Moderate Risk (50 µg/m³)",
              position: "end",
              backgroundColor: "orange",
              color: "white",
            },
          },
          dangerLevel: {
            type: "line",
            yMin: 60,
            yMax: 60,
            borderColor: "red",
            borderWidth: 2,
            borderDash: [6, 6],
            label: {
              display: true,
              content: "Danger Level (100 µg/m³)",
              position: "end",
              backgroundColor: "red",
              color: "white",
            },
          },
        },
      },
    },
    scales: {
      x: {
        title: {
          display: true,
          text: "Time",
          font: {
            size: 14,
            weight: "bold",
          },
        },
      },
      y: {
        title: {
          display: true,
          text: "NO₂ Concentration (µg/m³)",
          font: {
            size: 14,
            weight: "bold",
          },
        },
        beginAtZero: true,
      },
    },
  };

  return (
    <div>
      <h2
        style={{
          fontSize: "2rem",
          color: "#4CAF50",
          textAlign: "center",
          marginBottom: "20px",
        }}
      >
        NO₂ Concentration Analysis - Wirral (Liverpool)
      </h2>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          marginBottom: "20px",
          marginLeft: "50px",
        }}
      >
        <h3 style={{ marginRight: "20px" }}>Choose the time range</h3>

        <Select
          options={options}
          value={options.find((option) => option.value === timeRange)}
          onChange={(selectedOption) => setTimeRange(selectedOption.value)}
          styles={{
            control: (base) => ({
              ...base,
              maxWidth: "700px",
            }),
          }}
        />
      </div>
      <Line data={chartData} options={chartOptions} />
      <h3 style={{ marginLeft: 50 }}>Highest and Lowest NO₂ Values</h3>
      <table
        style={{ width: "50%", borderCollapse: "collapse", marginLeft: 50 }}
      >
        <thead>
          <tr>
            <th style={{ border: "1px solid #ddd", padding: "8px" }}>Time</th>
            <th style={{ border: "1px solid #ddd", padding: "8px" }}>
              NO₂ Value (µg/m³)
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ border: "1px solid #ddd", padding: "8px" }}>
              {highestValue.time}
            </td>
            <td style={{ border: "1px solid #ddd", padding: "8px" }}>
              {highestValue.value} - Highest
            </td>
          </tr>
          <tr>
            <td style={{ border: "1px solid #ddd", padding: "8px" }}>
              {lowestValue.time}
            </td>
            <td style={{ border: "1px solid #ddd", padding: "8px" }}>
              {lowestValue.value} - Lowest
            </td>
          </tr>
        </tbody>
      </table>

      <div
        style={{
          backgroundColor: getAQIColor(data[data.length - 1]?.aqi || 0),
          color: "white",
          padding: "10px",
          textAlign: "center",
          borderRadius: "5px",
        }}
      >
        Current AQI for NO2: {data[data.length - 1]?.aqi || 0}
      </div>
    </div>
  );
};

export default No2LineChart;
