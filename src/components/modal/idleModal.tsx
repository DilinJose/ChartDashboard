
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Ban } from "lucide-react";
import { useDispatch } from "react-redux";
import { addIdleTime } from "../../redux/slice/graphDataSlice";

interface IdleModalProps {
    open: boolean;
    onClose: () => void;
    fromTime: string;
    toTime: string;
}

const IdleModal = ({ open, onClose, fromTime, toTime }: IdleModalProps) => {
    const dispatch = useDispatch();
    const [rangeMin, setRangeMin] = useState(0);     // allowed window start (minutes) - limit from incoming fromTime
    const [rangeMax, setRangeMax] = useState(1440);  // allowed window end - limit from incoming toTime
    const [fromMinutes, setFromMinutes] = useState(0); // editable from time
    const [toMinutes, setToMinutes] = useState(1440);  // editable to time
    const [desc, setDesc] = useState("");
    const [productivity, setProductivity] = useState("");
    const [activeSlider, setActiveSlider] = useState<"from" | "to" | null>(null);

    // Convert ISO string to seconds since midnight (UTC)
    const isoStringToSeconds = (isoString: string): number => {
        if (!isoString) return 0;
        const date = new Date(isoString);
        return date.getUTCHours() * 3600 + date.getUTCMinutes() * 60 + date.getUTCSeconds();
    };

    // Convert seconds to minutes (for internal storage)
    const secondsToMinutes = (seconds: number): number => {
        return Math.floor(seconds / 60);
    };

    // Convert minutes to seconds
    const minutesToSeconds = (mins: number): number => {
        return mins * 60;
    };

    // Convert time string (HH:MM:SS or HH:MM) to seconds
    const timeToSeconds = (time: string): number => {
        if (!time) return 0;
        const parts = time.split(":").map(Number);
        const h = parts[0] || 0;
        const m = parts[1] || 0;
        const s = parts[2] || 0;
        return h * 3600 + m * 60 + s;
    };

    // Convert seconds to time string (HH:MM:SS)
    const secondsToTime = (totalSeconds: number): string => {
        const h = Math.floor(totalSeconds / 3600) % 24;
        const m = Math.floor((totalSeconds % 3600) / 60);
        const s = totalSeconds % 60;
        return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    };

    // Convert minutes to time string (HH:MM:SS) - for display
    const minutesToTime = (mins: number): string => {
        const totalSeconds = minutesToSeconds(mins);
        return secondsToTime(totalSeconds);
    };

    // Convert minutes to ISO string (preserving the date from original fromTime)
    const minutesToISOString = (mins: number, baseDate: string): string => {
        const base = new Date(baseDate);
        const hours = Math.floor(mins / 60);
        const minutes = mins % 60;
        const seconds = 0;
        
        // Create new date with updated time
        const newDate = new Date(Date.UTC(
            base.getUTCFullYear(),
            base.getUTCMonth(),
            base.getUTCDate(),
            hours,
            minutes,
            seconds
        ));
        
        return newDate.toISOString();
    };

    // Initialize when modal opens
    useEffect(() => {
        if (open && fromTime && toTime) {
            // Parse ISO strings directly to get seconds, then convert to minutes
            const minSeconds = isoStringToSeconds(fromTime);
            const maxSeconds = isoStringToSeconds(toTime);
            const min = secondsToMinutes(minSeconds);
            const max = secondsToMinutes(maxSeconds);

            // Set the limits (rangeMin and rangeMax) from incoming fromTime and toTime
            setRangeMin(min);
            setRangeMax(max);
            
            // Initialize editable values to the same as limits (can be adjusted within range)
            setFromMinutes(min);
            setToMinutes(max);
        }
    }, [open, fromTime, toTime]);

    // Constrain from/to values - ensure fromMinutes stays within [rangeMin, toMinutes)
    const handleFromChange = (val: number) => {
        // Clamp value to valid range
        const clampedVal = Math.max(rangeMin, Math.min(val, rangeMax));
        // Ensure fromMinutes doesn't exceed toMinutes
        const constrainedVal = Math.min(clampedVal, toMinutes);
        setFromMinutes(constrainedVal);
    };

    // Constrain to/to values - ensure toMinutes stays within (fromMinutes, rangeMax]
    const handleToChange = (val: number) => {
        // Clamp value to valid range
        const clampedVal = Math.max(rangeMin, Math.min(val, rangeMax));
        // Ensure toMinutes doesn't go below fromMinutes
        const constrainedVal = Math.max(clampedVal, fromMinutes);
        setToMinutes(constrainedVal);
    };

    // Handle direct time input changes with validation
    const handleFromTimeInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const totalSeconds = timeToSeconds(e.target.value);
        const mins = secondsToMinutes(totalSeconds);
        // Clamp to valid range and ensure it doesn't exceed toMinutes
        const clampedMins = Math.max(rangeMin, Math.min(mins, rangeMax));
        const constrainedMins = Math.min(clampedMins, toMinutes);
        setFromMinutes(constrainedMins);
    };

    const handleToTimeInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const totalSeconds = timeToSeconds(e.target.value);
        const mins = secondsToMinutes(totalSeconds);
        // Clamp to valid range and ensure it doesn't go below fromMinutes
        const clampedMins = Math.max(rangeMin, Math.min(mins, rangeMax));
        const constrainedMins = Math.max(clampedMins, fromMinutes);
        setToMinutes(constrainedMins);
    };

    if (!open) return null;

    const trackWidth = rangeMax - rangeMin || 1; // Avoid division by zero
    const leftPercent = ((fromMinutes - rangeMin) / trackWidth) * 100;
    const rightPercent = ((rangeMax - toMinutes) / trackWidth) * 100;

    // CSS injected to support slider thumb pseudo selectors (can't set these via inline style)
    const sliderCss = `
.idle-modal-overlay { backdrop-filter: blur(6px); }
.idle-modal { position: relative; }
.idle-modal .range-input {
  position: absolute;
  top: 50%;
  left: 0;
  width: 100%;
  height: 40px;
  background: transparent;
  transform: translateY(-50%);
  z-index: 5;
  -webkit-appearance: none;
  appearance: none;
  pointer-events: auto;
}
.idle-modal .range-input.left { z-index: ${activeSlider === "from" ? 8 : activeSlider === "to" ? 5 : 7}; }
.idle-modal .range-input.right { z-index: ${activeSlider === "to" ? 8 : activeSlider === "from" ? 5 : 6}; }
.idle-modal .range-input::-webkit-slider-thumb{
  -webkit-appearance: none;
  appearance: none;
  height: 28px;
  width: 28px;
  border-radius: 50%;
  background: #ea580c;
  border: 4px solid #fff;
  box-shadow: 0 4px 12px rgba(0,0,0,0.3);
  cursor: pointer;
  margin-top: -10px;
}
.idle-modal .range-input.right::-webkit-slider-thumb { background: #c2410c; }
.idle-modal .range-input::-moz-range-thumb {
  height: 28px;
  width: 28px;
  border-radius: 50%;
  background: #ea580c;
  border: 4px solid #fff;
  box-shadow: 0 4px 12px rgba(0,0,0,0.3);
  cursor: pointer;
}
.idle-modal .range-input.right::-moz-range-thumb { background: #c2410c; }
`;

    return createPortal(
        <div style={overlayStyle} className="idle-modal-overlay">
            {/* inject slider CSS so pseudo selectors work */}
            <style>{sliderCss}</style>

            <div style={modalStyle} className="idle-modal">
                {/* Close */}
                <div style={{ textAlign: "right" }}>
                    <X onClick={onClose} style={{ cursor: "pointer" }} size={28} />
                </div>

                {/* Header */}
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div style={{
                        width: "50px",
                        height: "50px",
                        backgroundColor: "#fff8f0",
                        border: "2px solid #fb923c",
                        borderRadius: "8px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center"
                    }}>
                        <Ban color="#c2410c" size={28} />
                    </div>
                    <h2 style={{ fontSize: "24px", fontWeight: "600", margin: 0 }}>Offline Time</h2>
                </div>

                {/* Time Inputs */}
                <div style={{ width: "100%",padding: "12px", display: "flex", alignItems: "center",justifyContent: "center", gap: "16px", fontSize: "18px" }}>
                    <input
                        type="time"
                        step="1"
                        value={minutesToTime(fromMinutes)}
                        onChange={handleFromTimeInput}
                        style={timeInputStyle}
                    />
                    <span style={{ fontSize: "24px", color: "#666" }}>—</span>
                    <input
                        type="time"
                        step="1"
                        value={minutesToTime(toMinutes)}
                        onChange={handleToTimeInput}
                        style={timeInputStyle}
                    />
                </div>

                {/* Dual Range Slider */}
                <div style={{ position: "relative", height: 50, margin: "20px 10px" }}>
                    {/* Background track (full day grayed) */}
                    <div style={{
                        position: "absolute",
                        top: "50%",
                        left: 0,
                        right: 0,
                        height: 8,
                        background: "#e5e7eb",
                        borderRadius: 4,
                        transform: "translateY(-50%)"
                    }} />

                    {/* Allowed window highlight */}
                    <div style={{
                        position: "absolute",
                        top: "50%",
                        left: 0,
                        right: 0,
                        height: 8,
                        background: "#fff7ed",
                        border: "2px solid #fb923c",
                        borderRadius: 4,
                        transform: "translateY(-50%)"
                    }} />

                    {/* Selected range */}
                    <div style={{
                        position: "absolute",
                        top: "50%",
                        left: `${leftPercent}%`,
                        width: `${100 - leftPercent - rightPercent}%`,
                        height: 8,
                        background: "#fb923c",
                        borderRadius: 4,
                        transform: "translateY(-50%)",
                        transition: "all 0.2s"
                    }} />

                    {/* FROM Thumb - can move within full range, handler prevents crossing toMinutes */}
                    <input
                        type="range"
                        min={rangeMin}
                        max={rangeMax}
                        step={1}
                        value={fromMinutes}
                        onMouseDown={() => setActiveSlider("from")}
                        onMouseUp={() => setActiveSlider(null)}
                        onTouchStart={() => setActiveSlider("from")}
                        onTouchEnd={() => setActiveSlider(null)}
                        onChange={(e) => handleFromChange(Number(e.target.value))}
                        className="range-input left"
                    />

                    {/* TO Thumb - can move within full range, handler prevents crossing fromMinutes */}
                    <input
                        type="range"
                        min={rangeMin}
                        max={rangeMax}
                        step={1}
                        value={toMinutes}
                        onMouseDown={() => setActiveSlider("to")}
                        onMouseUp={() => setActiveSlider(null)}
                        onTouchStart={() => setActiveSlider("to")}
                        onTouchEnd={() => setActiveSlider(null)}
                        onChange={(e) => handleToChange(Number(e.target.value))}
                        className="range-input right"
                    />

                    {/* Time labels under slider */}
                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 30, color: "#666", fontSize: "14px" }}>
                        <span>{minutesToTime(rangeMin)}</span>
                        <span>{minutesToTime(rangeMax)}</span>
                    </div>
                </div>

                {/* Description */}
                <input
                    placeholder="Add description (optional)"
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                    style={descInputStyle}
                />

                {/* Productivity */}
                <div>
                    <label style={{ fontWeight: "600", marginBottom: "8px", display: "block" }}>
                        Productivity
                    </label>
                    <div style={{ display: "flex", gap: "12px" }}>
                        {["productive", "unproductive", "neutral"].map((val) => (
                            <label
                                key={val}
                                onClick={() => setProductivity(val)}
                                style={{
                                    flex: 1,
                                    padding: "14px",
                                    border: "2px solid",
                                    borderColor: productivity === val ? "#22c55e" : "#e5e7eb",
                                    borderRadius: "8px",
                                    textAlign: "center",
                                    backgroundColor: productivity === val ? "#22c55e" : "white",
                                    color: productivity === val ? "white" : "black",
                                    fontWeight: "500",
                                    cursor: "pointer",
                                    transition: "all 0.2s"
                                }}
                            >
                                {/* <input type="checkbox" name="prod" style={{ display: "none" }} /> */}
                                  <input
                                    type="checkbox"
                                    name="productivity"
                                    checked={productivity === val}
                                    onChange={() => setProductivity(val)}
                                    // style={{ display: "none" }}
                                />
                                {val.charAt(0).toUpperCase() + val.slice(1)}
                            </label>
                        ))}
                    </div>
                </div>

                {/* Buttons */}
                <div style={{ display: "flex", justifyContent: "center", gap: "16px", marginTop: "10px" }}>
                    <button style={buttonStyle(false)} onClick={onClose}>Cancel</button>
                    <button style={buttonStyle(true)} onClick={() => {
                        // Convert minutes back to ISO strings
                        const newFromTime = minutesToISOString(fromMinutes, fromTime);
                        const newToTime = minutesToISOString(toMinutes, toTime);
                        
                        // Dispatch action to add idle time to Redux store
                        dispatch(addIdleTime({
                            startTime: newFromTime,
                            endTime: newToTime,
                            description: desc,
                            productivity: productivity || 'neutral',
                        }));
                        
                        console.log("Offline time saved:", {
                            from: newFromTime,
                            to: newToTime,
                            description: desc,
                            productivity: productivity || 'neutral'
                        });
                        
                        // Reset form
                        setDesc("");
                        setProductivity("");
                        onClose();
                    }}>
                        Save
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default IdleModal;

// Styles
const overlayStyle: React.CSSProperties = {
    position: "fixed",
    inset: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999,
};

const modalStyle: React.CSSProperties = {
    backgroundColor: "#fff",
    padding: "32px",
    borderRadius: "16px",
    width: "90%",
    maxWidth: "600px",
    boxShadow: "0 20px 50px rgba(0,0,0,0.15)",
};

const timeInputStyle: React.CSSProperties = {
    padding: "12px",
    fontSize: "18px",
    border: "2px solid #e5e7eb",
    borderRadius: "8px",
    width: "220px",
    textAlign: "center",
    backgroundColor: "#fff"
};

const descInputStyle: React.CSSProperties = {
    width: "100%",
    padding: "14px",
    border: "2px solid #e5e7eb",
    borderRadius: "8px",
    fontSize: "16px"
};

const buttonStyle = (primary: boolean): React.CSSProperties => ({
    padding: "12px 32px",
    borderRadius: "8px",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
    border: primary ? "none" : "2px solid #e5e7eb",
    backgroundColor: primary ? "#fb923c" : "white",
    color: primary ? "white" : "black",
    transition: "all 0.2s"
});
