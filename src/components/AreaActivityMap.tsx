import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { useSafeTrace } from '../context/SafeTraceContext';
import { DistrictId } from '../types/safetrace';

interface AreaActivityMapProps {
  compact?: boolean;
  selectedDistrictId?: DistrictId | 'all';
  onSelectDistrict?: (districtId: DistrictId | 'all') => void;
}

export function AreaActivityMap({
  compact = false,
  selectedDistrictId,
  onSelectDistrict,
}: AreaActivityMapProps) {
  const { districtAggregates } = useSafeTrace();
  const [hoveredId, setHoveredId] = useState<DistrictId | null>(null);

  const activeDistrict =
    districtAggregates.find((d) => d.id === (hoveredId ?? selectedDistrictId)) ??
    districtAggregates[0];

  const intensityColors: Record<'High' | 'Medium' | 'Low', { dot: string }> = {
    High: { dot: '#B85D43' },
    Medium: { dot: '#1F4E46' },
    Low: { dot: '#8C7A62' },
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="relative flex flex-col sm:flex-row items-center gap-4">
        <div className="w-full flex-1 rounded-xl bg-[#FBF9F5] p-2 border border-[#EAE2D3]">
          <svg
            viewBox="0 0 460 340"
            className={`w-full ${compact ? 'max-h-[205px]' : 'max-h-[295px]'} select-none`}
            role="img"
            aria-label="Aggregated community district activity map"
          >
            <defs>
              <radialGradient id="glowHighLight" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#B85D43" stopOpacity="0.45" />
                <stop offset="60%" stopColor="#B85D43" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#B85D43" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="glowMediumLight" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#1F4E46" stopOpacity="0.38" />
                <stop offset="60%" stopColor="#1F4E46" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#1F4E46" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="glowLowLight" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#8C7A62" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#8C7A62" stopOpacity="0" />
              </radialGradient>
            </defs>

            {districtAggregates.map((district) => {
              const isSelected = selectedDistrictId === district.id;
              const isHovered = hoveredId === district.id;
              const fillUrl =
                district.intensity === 'High'
                  ? 'url(#glowHighLight)'
                  : district.intensity === 'Medium'
                    ? 'url(#glowMediumLight)'
                    : 'url(#glowLowLight)';

              return (
                <g
                  key={district.id}
                  onMouseEnter={() => setHoveredId(district.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => {
                    if (onSelectDistrict) {
                      onSelectDistrict(
                        selectedDistrictId === district.id ? 'all' : district.id
                      );
                    }
                  }}
                  className={onSelectDistrict ? 'cursor-pointer' : 'cursor-default'}
                >
                  <path
                    d={district.polygonPath}
                    fill={isSelected || isHovered ? '#E6DDCC' : '#F2ECE1'}
                    stroke={isSelected || isHovered ? '#1F4E46' : '#C9BFA9'}
                    strokeWidth={isSelected || isHovered ? 1.8 : 1.15}
                    className="transition-colors duration-150"
                  />

                  <circle
                    cx={district.coordinates.cx}
                    cy={district.coordinates.cy}
                    r={district.intensity === 'High' ? 40 : district.intensity === 'Medium' ? 30 : 22}
                    fill={fillUrl}
                    pointerEvents="none"
                  />

                  <circle
                    cx={district.coordinates.cx}
                    cy={district.coordinates.cy}
                    r={isSelected || isHovered ? 6 : 4.5}
                    fill={intensityColors[district.intensity].dot}
                    pointerEvents="none"
                  />

                  {!compact && (
                    <text
                      x={district.coordinates.cx}
                      y={district.coordinates.cy + 18}
                      textAnchor="middle"
                      fill="#5C584F"
                      fontSize="10"
                      fontWeight="600"
                      fontFamily="Inter, sans-serif"
                      pointerEvents="none"
                    >
                      {district.zoneCode}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Intensity Legend */}
        <div className="flex sm:flex-col gap-4 sm:gap-3 shrink-0 text-xs text-[#5C584F] self-stretch sm:self-center justify-center">
          <div className="flex items-center gap-2.5">
            <span className="h-3 w-3 rounded-full bg-[#B85D43]" aria-hidden="true" />
            <span className="font-medium text-[#1B1A17]">High</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="h-3 w-3 rounded-full bg-[#1F4E46]" aria-hidden="true" />
            <span>Medium</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="h-3 w-3 rounded-full bg-[#8C7A62]" aria-hidden="true" />
            <span>Low</span>
          </div>
        </div>
      </div>

      {/* Interactive District Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DFD3] pt-3 text-xs">
        <div className="flex items-center gap-2 text-[#1B1A17]">
          <MapPin className="h-3.5 w-3.5 text-[#1F4E46] shrink-0" aria-hidden="true" />
          <span className="font-semibold">{activeDistrict.name}</span>
          <span className="text-[#5C584F]" aria-hidden="true">·</span>
          <span className="text-[#5C584F]">{activeDistrict.intensity} Activity</span>
        </div>
        <div className="flex items-center gap-2 text-[#5C584F] tabular-nums">
          <span>
            <strong className="font-semibold text-[#1B1A17]">{activeDistrict.count}</strong> reports
          </span>
        </div>
      </div>
    </div>
  );
}
