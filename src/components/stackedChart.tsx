import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { graphAData } from '../utils/data';
import { colors } from '../utils/colors';
import TimelineChart from './TimelineChart';
import { formatTime } from '../utils/dateTime';

function transformDataForChart(data) {
  return data.map((item) => {
    const time = item.startTime.slice(11, 16);

    const total = item.productive + item.neutral + item.unproductive || 1;

    return {
      time,
      startTime: item.startTime,
      endTime: item.endTime,
      apps: item.apps,
      productive: (item.productive / total) * 100,
      neutral: (item.neutral / total) * 100,
      unproductive: (item.unproductive / total) * 100,
    };
  });
}

function fillMissing5MinSlots(data) {
  const map = new Map(
    data.map((item) => [new Date(item.startTime).getTime(), item])
  );

  const start = new Date(data[0].startTime);
  const end = new Date(data[data.length - 1].endTime); // Use endTime for accuracy

  const filled = [];
  for (let t = start.getTime(); t <= end.getTime(); t += 5 * 60 * 1000) {
    if (map.has(t)) {
      filled.push(map.get(t));
    } else {
      filled.push({
        startTime: new Date(t).toISOString(),
        productive: 0,
        neutral: 0,
        unproductive: 0,
        apps: { productive: [], neutral: [], unproductive: [] },
      });
    }
  }
  return filled;
}



const StackedChart = () => {
  const normalizedData = fillMissing5MinSlots(graphAData);
  const chartData = transformDataForChart(normalizedData);

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload || !payload.length) return null;

    const hoveredBar = payload[0];
    const type = hoveredBar.dataKey;
    const data = hoveredBar.payload;
    const appsList = data.apps?.[type] || [];

    const totalSeconds = appsList.reduce((acc, app) => {
      const duration =
        (new Date(app.endTime) - new Date(app.startTime)) / 1000;
      return acc + duration;
    }, 0);

    const totalMinutes = Math.floor(totalSeconds / 60);
    const totalRemainingSeconds = Math.floor(totalSeconds % 60);

    return (
      <div style={{ height: "auto", width: "300px", backgroundColor: "#e6e6e6", border: "1px solid white", opacity: "0.9", borderRadius: "10px", padding: "20px" }} className="bg-red-400 p-5 rounded-lg shadow-2xl border-2 border-gray-700 min-w-[240px] backdrop-blur-sm">
        <p className="font-bold text-white text-sm mb-1">{label}</p>
        <div style={{ color: 'black', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 'bold', fontSize: '20px' }}>
          <p >
            {type.charAt(0).toUpperCase() + type.slice(1)}
          </p>
          <p >
            {hoveredBar.value.toFixed(1)}%
          </p>
        </div>
        <div className="space-y-1">
          {appsList.length === 0 ? (
            <p className="text-xs text-red-100 italic">No apps recorded</p>
          ) : (
            appsList.map((app) => {
              const duration = (new Date(app.endTime) - new Date(app.startTime)) / 1000;
              const minutes = Math.floor(duration / 60);
              const seconds = Math.floor(duration % 60);

              return (
                <div key={app.id} style={{ color: 'black', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '16px' }}>
                  <span className="truncate max-w-[180px]">{app.name}</span>
                  <span className="text-red-100">
                    {minutes}m {seconds}s
                  </span>
                </div>
              );
            })
          )}
        </div>
        <div
          style={{
            color: "black",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontWeight: "bold",
            fontSize: "16px",
            marginTop: "10px",
            paddingTop: "6px",
          }}
        >
          <span>Total</span>
          <span>
            {totalMinutes}m {totalRemainingSeconds}s
          </span>
        </div>
        <p style={{ color: 'black', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: "bold", fontSize: '16px' }}>
          {formatTime(data.startTime)} → {formatTime(data.endTime)}
        </p>
      </div>
    );
  };



  return (
    <div className="w-full bg-white rounded-lg border shadow-sm">
      <div className="p-6 pb-2">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Tracked Hours</h2>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart
            data={chartData}
            margin={{ top: 20, right: 40, left: 20, bottom: 0 }}
            barCategoryGap={0}
            barGap={0}
          >
            <XAxis
              dataKey="time"
              tickFormatter={() => ""}
              height={0}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tickFormatter={(v) => `${v}%`}
              tick={{ fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "rgba(0,0,0,0.05)" }}
              content={<CustomTooltip />}
              shared={false}
              wrapperStyle={{ outline: "none" }}
            />

            <Legend
              align="right"
              verticalAlign="top"
              wrapperStyle={{ top: 0, right: 0 }}
              iconType="square"
            />

            <Bar dataKey="productive" stackId="a" fill={colors.productive} name="Productive" />
            <Bar dataKey="neutral" stackId="a" fill={colors.neutral} name="Neutral" />
            <Bar dataKey="unproductive" stackId="a" fill={colors.unproductive} name="Unproductive" />
          </BarChart>
        </ResponsiveContainer>

        <div className="-mt-8 -mx-4 px-10">
          <TimelineChart data={normalizedData} />
        </div>
      </div>
    </div>
  );
};

export default StackedChart;