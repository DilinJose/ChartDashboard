
import { createPortal } from "react-dom";
import { X, Ban } from "lucide-react";
import { useEffect, useState } from "react";
import { formatToHourTime } from "../../utils/dateTime";

const IdleModal = ({ open, onClose, fromTime, toTime }) => {
    const [rangeMin, setRangeMin] = useState(0);     // allowed window start (minutes)
    const [rangeMax, setRangeMax] = useState(1440);  // allowed window end
    const [fromMinutes, setFromMinutes] = useState(0);
    const [toMinutes, setToMinutes] = useState(1440);
    const [desc, setDesc] = useState("");
    const [productivity, setProductivity] = useState("");

    const timeToMinutes = (time) => {
        const [h, m] = time.split(":").map(Number);
        return h * 60 + m;
    };

    const minutesToTime = (mins) => {
        const h = Math.floor(mins / 60) % 24;
        const m = mins % 60;
        return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    };

    // Initialize when modal opens
    useEffect(() => {
        if (open && fromTime && toTime) {
            const formattedFrom = formatToHourTime(fromTime);
            const formattedTo = formatToHourTime(toTime);

            const min = timeToMinutes(formattedFrom);
            const max = timeToMinutes(formattedTo);

            setRangeMin(min);
            setRangeMax(max);
            setFromMinutes(min);
            setToMinutes(max);
        }
    }, [open, fromTime, toTime]);

    // Constrain from/to values
    const handleFromChange = (val) => {
        const newVal = Math.min(val, toMinutes - 15); // at least 15min gap
        setFromMinutes(newVal);
    };

    const handleToChange = (val) => {
        const newVal = Math.max(val, fromMinutes + 15);
        setToMinutes(newVal);
    };

    // Handle direct time input changes with validation
    const handleFromTimeInput = (e) => {
        const mins = timeToMinutes(e.target.value);
        if (mins >= rangeMin && mins < toMinutes) {
            setFromMinutes(mins);
        } else if (mins >= toMinutes) {
            // auto-fix: push 'to' forward
            setFromMinutes(toMinutes - 15);
        }
    };

    const handleToTimeInput = (e) => {
        const mins = timeToMinutes(e.target.value);
        if (mins <= rangeMax && mins > fromMinutes) {
            setToMinutes(mins);
        } else if (mins <= fromMinutes) {
            setToMinutes(fromMinutes + 15);
        }
    };

    if (!open) return null;

    const trackWidth = rangeMax - rangeMin;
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
.idle-modal .range-input.left { z-index: 6; }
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
                <div style={{ display: "flex", alignItems: "center", gap: "16px", fontSize: "18px" }}>
                    <input
                        type="time"
                        value={minutesToTime(fromMinutes)}
                        onChange={handleFromTimeInput}
                        style={timeInputStyle}
                    />
                    <span style={{ fontSize: "24px", color: "#666" }}>—</span>
                    <input
                        type="time"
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

                    {/* FROM Thumb */}
                    <input
                        type="range"
                        min={rangeMin}
                        max={rangeMax}
                        step={15}
                        value={fromMinutes}
                        onChange={(e) => handleFromChange(Number(e.target.value))}
                        className="range-input left"
                    />

                    {/* TO Thumb */}
                    <input
                        type="range"
                        min={rangeMin}
                        max={rangeMax}
                        step={15}
                        value={toMinutes}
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
                        console.log("Offline time saved:", {
                            from: minutesToTime(fromMinutes),
                            to: minutesToTime(toMinutes),
                            description: desc,
                            productivity
                        });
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
const overlayStyle = {
    position: "fixed",
    inset: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999,
};

const modalStyle = {
    backgroundColor: "#fff",
    padding: "32px",
    borderRadius: "16px",
    width: "90%",
    maxWidth: "600px",
    boxShadow: "0 20px 50px rgba(0,0,0,0.15)",
};

const timeInputStyle = {
    padding: "12px",
    fontSize: "18px",
    border: "2px solid #e5e7eb",
    borderRadius: "8px",
    width: "140px",
    textAlign: "center",
    backgroundColor: "#fff"
};

const descInputStyle = {
    width: "100%",
    padding: "14px",
    border: "2px solid #e5e7eb",
    borderRadius: "8px",
    fontSize: "16px"
};

const buttonStyle = (primary) => ({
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
