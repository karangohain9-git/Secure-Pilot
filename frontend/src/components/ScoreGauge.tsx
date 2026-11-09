import React from 'react';

interface ScoreGaugeProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({
  score,
  size = 140,
  strokeWidth = 10,
  label = 'Security Score',
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.max(0, Math.min(100, score));
  const offset = circumference - (clampedScore / 100) * circumference;

  let strokeColor = '#10B981'; // green >= 80
  let textColor = 'text-emerald-400';
  let ratingText = 'Resilient';

  if (clampedScore < 60) {
    strokeColor = '#EF4444'; // red
    textColor = 'text-rose-400';
    ratingText = 'High Risk';
  } else if (clampedScore < 80) {
    strokeColor = '#F59E0B'; // amber
    textColor = 'text-amber-400';
    ratingText = 'Needs Action';
  }

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="transform -rotate-90" width={size} height={size}>
          {/* Background circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#1E293B"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          {/* Active progress circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className={`text-3xl font-extrabold tracking-tight ${textColor}`}>
            {clampedScore}
          </span>
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            / 100
          </span>
        </div>
      </div>
      {label && (
        <div className="mt-2 text-center">
          <span className="text-xs font-semibold text-slate-300 block">{label}</span>
          <span className={`text-[11px] font-medium ${textColor}`}>{ratingText}</span>
        </div>
      )}
    </div>
  );
};
