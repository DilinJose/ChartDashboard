import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { graphAData } from '../utils/data';

const colors = {
  tracked: "#3b82f6",
  idle: "#d1d5db"
};

// Transform data for chart
function transformDataForChart(data) {
  return data.map((item) => {
    const time = item.startTime.slice(11, 16);
    const total = item.productive + item.neutral + item.unproductive || 0;

    return {
      time,
      startTime: item.startTime,
      endTime: item.endTime || new Date(new Date(item.startTime).getTime() + 5 * 60 * 1000).toISOString(),
      total,
      status: total > 0 ? 'tracked' : 'idle',
      height: 1,
      apps: item.apps || { productive: [], neutral: [], unproductive: [] },
    };
  });
}

// Custom tooltip
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;

  const data = payload[0].payload;
  const status = data.status;
  const color = colors[status];
  const isTracked = status === 'tracked';
  const timeAmount = isTracked ? data.total : 5;

  const appsList = isTracked
    ? [...(data.apps.productive || []), ...(data.apps.neutral || []), ...(data.apps.unproductive || [])]
    : [];

  return (
    <div className="bg-white p-4 border border-gray-300 rounded-lg shadow-lg min-w-[220px]">
      <p className="font-semibold mb-1 text-sm">{label}</p>

      <p className="text-xs text-gray-500 mb-2">
        {new Date(data.startTime).toLocaleTimeString()} →{" "}
        {new Date(data.endTime).toLocaleTimeString()}
      </p>

      <p
        className="text-sm font-semibold mb-2"
        style={{ color }}
      >
        {status.toUpperCase()} — {timeAmount} min
      </p>

      {isTracked ? (
        appsList.length === 0 ? (
          <p className="text-xs text-gray-400">No apps</p>
        ) : (
          appsList.map((app) => {
            const duration =
              (new Date(app.endTime) - new Date(app.startTime)) / 1000;
            const minutes = Math.floor(duration / 60);
            const seconds = Math.floor(duration % 60);

            return (
              <p key={app.id} className="text-xs text-gray-700 ml-1">
                • {app.name}: {minutes}m {seconds}s
              </p>
            );
          })
        )
      ) : (
        <p className="text-xs text-gray-400">No activity</p>
      )}
    </div>
  );
};

// Fill missing 5-min slots from 07:00 to 23:00
function fillMissing5MinSlots(data, startHour = 7, endHour = 23) {
  if (!data.length) return [];

  const dateStr = data[0].startTime.slice(0, 10);
  const start = new Date(`${dateStr}T${String(startHour).padStart(2, '0')}:00:00.000Z`);
  const end = new Date(`${dateStr}T${String(endHour).padStart(2, '0')}:00:00.000Z`);

  const map = new Map(
    data.map((item) => [new Date(item.startTime).getTime(), item])
  );

  const filled = [];

  for (let t = start.getTime(); t < end.getTime(); t += 5 * 60 * 1000) {
    const item = map.get(t) || {
      startTime: new Date(t).toISOString(),
      productive: 0,
      unproductive: 0,
      neutral: 0,
      apps: { productive: [], unproductive: [], neutral: [] },
    };
    filled.push(item);
  }

  return filled;
}

// Custom Legend
const CustomLegend = () => {
  return (
    <div className="flex flex-row flex-nowrap gap-6 items-center">
      <div className="flex items-center gap-2">
        <span
          style={{
            width: 12,
            height: 12,
            borderRadius: "4px",
            backgroundColor: colors.tracked,
            display: "inline-block",
          }}
        />
        <span className="text-sm text-gray-700 whitespace-nowrap">
          Tracked
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span
          style={{
            width: 12,
            height: 12,
            borderRadius: "4px",
            backgroundColor: colors.idle,
            display: "inline-block",
          }}
        />
        <span className="text-sm text-gray-700 whitespace-nowrap">
          Idle
        </span>
      </div>
    </div>
  );
};

const HorizontalStackedBar = () => {
  const normalizedData = fillMissing5MinSlots(graphAData, 7, 23);
  const chartData = transformDataForChart(normalizedData);

  const tickFormatter = (value) => {
    if (!value.endsWith(":00")) return "";

    const hour = parseInt(value.split(":")[0], 10);
    const ampm = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;

    return `${String(displayHour).padStart(2, "0")}${ampm}`;
  };

  return (
    <div className="w-full h-screen bg-gray-50 p-8 border border-black">
      <div className="max-w-6xl mx-auto bg-white rounded-lg shadow-lg p-6 ">
        <div className="flex w-full items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            Activity Timeline
          </h2>
        </div>

        <ResponsiveContainer width="100%" height={120}>
          <BarChart
            data={chartData}
            margin={{ top: 20, right: 30, left: 20, bottom: 40 }}
            barGap={0}
            barCategoryGap={0}
          >
            <XAxis
              dataKey="time"
              interval={0}
              tickFormatter={tickFormatter}
              height={40}
              tick={{ fontSize: 11 }}
              tickLine={false}
            />
            <YAxis hide={true} domain={[0, 1]} />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ fill: "transparent" }}
              shared={false}
              wrapperStyle={{ outline: "none" }}
              contentStyle={{ backgroundColor: "transparent", border: "none" }}
            />
            <Legend
              content={<CustomLegend />}
              verticalAlign="top"
              align="right"
              wrapperStyle={{
                top: -30,
                right: 0,
                paddingTop: "0px",
              }}
            />
            <Bar
              dataKey="height"
              fill={(entry) => colors[entry.status]}
              animationDuration={1000}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
export default HorizontalStackedBar;