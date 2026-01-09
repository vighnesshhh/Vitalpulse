
import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

interface RiskGaugeProps {
  score: number; // 0 to 1
  label: string;
}

const RiskGauge: React.FC<RiskGaugeProps> = ({ score, label }) => {
  const radius = 85;
  const stroke = 15;
  // Canvas size
  const size = radius * 2;
  const center = radius;

  const getColor = (s: number) => {
    if (s < 0.3) return '#10b981'; // Green
    if (s < 0.7) return '#f59e0b'; // Orange
    return '#ef4444'; // Red
  };

  const activeColor = getColor(score);

  return (
    <div className="flex flex-col items-center justify-center relative w-full h-48">
      <svg
        height={size}
        width={size}
        viewBox={`0 0 ${size} ${size}`}
        className="block"
      >
        <defs>
          <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={activeColor} stopOpacity="0.4" />
            <stop offset="100%" stopColor={activeColor} stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* Background Arc (Grey) - Semicircle from -90 (9 o'clock) to 90 (3 o'clock) */}
        <path
          d={describeArc(center, center, 65, -90, 90)}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth={stroke}
          strokeLinecap="round"
        />

        {/* Foreground Arc (Value) */}
        <path
          d={describeArc(center, center, 65, -90, -90 + (score * 180))}
          fill="none"
          stroke={activeColor}
          strokeWidth={stroke}
          strokeLinecap="round"
        />
      </svg>

      {/* Text Overlay - Positioned at the center point (baseline of the arch) */}
      <div className="absolute top-[55%] left-1/2 -translate-x-1/2 text-center">
        <span className="text-4xl font-extrabold block leading-none" style={{ color: activeColor }}>
          {(score * 100).toFixed(1)}%
        </span>
        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1 block">
          {label}
        </span>
      </div>
    </div>
  );
};

// Helper for SVG Arc calculation
function polarToCartesian(centerX: number, centerY: number, radius: number, angleInDegrees: number) {
  // -90 is 12 o'clock. We want -90 input to map to 9 o'clock (-90deg in cartesian).
  // Standard conversion: radians = (angle - 90) * PI / 180
  var angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0;
  return {
    x: centerX + (radius * Math.cos(angleInRadians)),
    y: centerY + (radius * Math.sin(angleInRadians))
  };
}

function describeArc(x: number, y: number, radius: number, startAngle: number, endAngle: number) {
  var start = polarToCartesian(x, y, radius, endAngle);
  var end = polarToCartesian(x, y, radius, startAngle);
  var largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  var d = [
    "M", start.x, start.y,
    "A", radius, radius, 0, largeArcFlag, 0, end.x, end.y
  ].join(" ");
  return d;
}

export default RiskGauge;

