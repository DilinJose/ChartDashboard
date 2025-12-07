import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Cell,
    Tooltip,
} from "recharts";
import { useSelector } from "react-redux";
import type { RootState } from "../app/store";
import type { GraphDataItem } from "../redux/slice/graphDataSlice";
import { useState } from "react";
import IdleModal from "./modal/idleModal";

const ACTIVE_COLOR = "#6d8acaff";
const IDLE_COLOR = "#e5e7eb";

interface TimelineSlot {
    index: number;
    time: string;
    startTime: string;
    endTime: string;
    value: number;
    isIdle: boolean;
    data?: GraphDataItem;
}

function buildTimelineSlots(data: GraphDataItem[]): TimelineSlot[] {
    const start = new Date("2024-12-06T09:00:00.000Z");
    const end = new Date("2024-12-06T18:00:00.000Z");

    const map = new Map<number, GraphDataItem>(
        data.map((item) => [new Date(item.startTime).getTime(), item])
    );

    const slots: TimelineSlot[] = [];

    for (let i = 0, t = start.getTime(); t < end.getTime(); t += 5 * 60 * 1000, i++) {
        const timeLabel = new Date(t).toISOString().slice(11, 16);

        const existingItem = map.get(t);
        if (existingItem) {
            slots.push({
                index: i,
                time: timeLabel,
                startTime: new Date(t).toISOString(),
                endTime: new Date(t + 5 * 60 * 1000).toISOString(),
                value: 1,
                isIdle: false,
                data: existingItem,
            });
        } else {
            slots.push({
                index: i,
                time: timeLabel,
                startTime: new Date(t).toISOString(),
                endTime: new Date(t + 5 * 60 * 1000).toISOString(),
                value: 1,
                isIdle: true,
            });
        }
    }

    return slots;
}

const TimelineChart = () => {
    const graphData = useSelector((state: RootState) => state.graphData.data);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalFrom, setModalFrom] = useState("");
    const [modalTo, setModalTo] = useState("");
    const timelineSlots = buildTimelineSlots(graphData);

    interface CustomTooltipProps {
        active?: boolean;
        payload?: Array<{
            payload?: TimelineSlot;
        }>;
        timelineSlots?: TimelineSlot[];
    }

    const CustomTooltip = ({ active, payload, timelineSlots }: CustomTooltipProps) => {
        if (!active || !payload?.length || !timelineSlots?.length) return null;

        const item = payload[0]?.payload;
        if (!item || item.index === undefined) return null;

        const range = getContinuousRange(timelineSlots, item.index);
        if (!range) return null;

        const { start, end } = range;

        const slotCount = end - start + 1;
        const duration = formatDurationFromSlots(slotCount);

        return (
            <div
                style={{
                    backgroundColor: "#2b2b2bff",
                    border: "1px solid #1a1a1aff",
                    padding: "5px",
                    borderRadius: "6px",
                    width: "100%",
                    color: "white",
                    textAlign: "center",
                }}
            >
                <p>
                    {duration} {item.isIdle ? "Idle" : "Online"}
                </p>
            </div>
        );
    };


    function getContinuousRange(slots: TimelineSlot[], hoveredIndex: number): { start: number; end: number } | null {
        if (
            hoveredIndex === undefined ||
            hoveredIndex === null ||
            !slots[hoveredIndex]
        ) {
            return null;
        }

        const isIdle = slots[hoveredIndex].isIdle;

        let start = hoveredIndex;
        let end = hoveredIndex;

        // ⬅️ Expand left
        while (start > 0 && slots[start - 1]?.isIdle === isIdle) {
            start--;
        }

        // ➡️ Expand right
        while (
            end < slots.length - 1 &&
            slots[end + 1]?.isIdle === isIdle
        ) {
            end++;
        }

        return { start, end };
    }

    function formatDurationFromSlots(slotCount: number): string {
        const totalSeconds = slotCount * 5 * 60;

        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        return `${String(hours).padStart(2, "0")}h:${String(minutes).padStart(
            2,
            "0"
        )}m:${String(seconds).padStart(2, "0")}s`;
    }

    const handleBarClick = (slot: TimelineSlot): void => {
        console.log('slot', slot);
        if (!slot.isIdle) return;

        // Use only the clicked bar's time range
        setModalFrom(slot.startTime);
        setModalTo(slot.endTime);
        setIsModalOpen(true);
    };

    return (
        <div className="w-full bg-white rounded-lg" >

            <ResponsiveContainer width="100%" height={100} style={{ border: "2px dashed #d1d5db" }}>
                <BarChart
                    data={timelineSlots}
                    margin={{ top: 0, right: 80, left: 80, bottom: 5 }}
                    barCategoryGap={0}
                    barGap={0}
                >
                    <XAxis
                        dataKey="time"
                        interval={11}
                        tickFormatter={(value) => {
                            const [time] = value.split(" ");
                            const minutes = time.split(":")[1];
                            return minutes === "00" ? value : "";
                        }}
                        height={60}
                        tick={{ fontSize: 12 }}
                        // axisLine={false}
                        tickLine={true}
                    />
                    <YAxis hide domain={[0, 1]} />
                    {/* <Tooltip content={<CustomTooltip />} cursor={false} /> */}
                    <Tooltip
                        cursor={false}
                        content={<CustomTooltip timelineSlots={timelineSlots} />}
                    />
                    <Bar dataKey="value" >
                        {timelineSlots.map((slot, index) => (
                            <Cell
                                key={`cell-${index}`}
                                fill={slot.isIdle ? IDLE_COLOR : ACTIVE_COLOR}
                                stroke="#6b7280"
                                strokeDasharray="4 2"
                                strokeWidth={1}
                                className={slot.isIdle ? "cursor-pointer" : "cursor-default"}
                                onClick={() => handleBarClick(slot)}
                            />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
            <IdleModal
                open={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                fromTime={modalFrom}
                toTime={modalTo}
            />
        </div>
    );
};

export default TimelineChart;

