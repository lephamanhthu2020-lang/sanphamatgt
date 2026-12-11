import React from 'react';
import { CheckSquare, Eye, EyeOff, MapPin, Square } from 'lucide-react';
import type { DiagramZone, Scenario } from '../types/domain';

interface ScenarioDiagramSVGProps {
  scenario: Scenario;
  selectedZoneIds: string[];
  onToggleZone?: (zoneId: string) => void;
  interactive?: boolean;
  showZoneTypes?: boolean; // Keep false in N1 and Assessment so answers aren't leaked!
}

export const ScenarioDiagramSVG: React.FC<ScenarioDiagramSVGProps> = ({
  scenario,
  selectedZoneIds,
  onToggleZone,
  interactive = true,
  showZoneTypes = false,
}) => {
  const handleToggle = (zoneId: string) => {
    if (!interactive || !onToggleZone) return;
    onToggleZone(zoneId);
  };

  const renderPresetBackdrop = () => {
    switch (scenario.diagramPreset) {
      case 'intersection_blind':
        return (
          <g>
            {/* Surrounding land */}
            <rect x="0" y="0" width="760" height="440" fill="#E9EFF5" />
            {/* Vertical cross road */}
            <rect x="380" y="0" width="150" height="440" fill="#475569" />
            {/* Horizontal main approach road */}
            <rect x="0" y="190" width="760" height="150" fill="#475569" />
            {/* Center dashed lines */}
            <line x1="0" y1="265" x2="365" y2="265" stroke="#F8FAFC" strokeWidth="3" strokeDasharray="16 12" />
            <line x1="545" y1="265" x2="760" y2="265" stroke="#F8FAFC" strokeWidth="3" strokeDasharray="16 12" />
            <line x1="455" y1="0" x2="455" y2="175" stroke="#F8FAFC" strokeWidth="3" strokeDasharray="16 12" />
            <line x1="455" y1="355" x2="455" y2="440" stroke="#F8FAFC" strokeWidth="3" strokeDasharray="16 12" />
            {/* Stop / yield reference line */}
            <line x1="376" y1="265" x2="376" y2="338" stroke="#FFFFFF" strokeWidth="6" />

            {/* High wall + hedge obstacle blocking bottom-right view */}
            <rect x="538" y="348" width="195" height="72" rx="6" fill="#9A3412" stroke="#7C2D12" strokeWidth="3" />
            <circle cx="565" cy="360" r="24" fill="#15803D" opacity="0.92" />
            <circle cx="605" cy="364" r="22" fill="#166534" opacity="0.92" />
            <circle cx="645" cy="358" r="20" fill="#15803D" opacity="0.92" />
            <text x="635" y="405" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700">
              VẬT CẢN (Tường rào + cây cao)
            </text>

            {/* Other corner sidewalks */}
            <rect x="0" y="0" width="372" height="182" fill="#CBD5E1" />
            <rect x="538" y="0" width="222" height="182" fill="#CBD5E1" />
            <rect x="0" y="348" width="372" height="92" fill="#CBD5E1" />
            <text x="186" y="100" textAnchor="middle" fill="#334155" fontSize="13" fontWeight="600">
              Khu vực giả định (không phải địa điểm thật)
            </text>

            {/* Student on compliant electric bicycle wearing helmet (NO phone) */}
            <g transform="translate(215, 295)">
              <rect x="-34" y="-16" width="68" height="32" rx="10" fill="#16835C" stroke="#FFFFFF" strokeWidth="2.5" />
              {/* Helmet icon */}
              <circle cx="4" cy="0" r="10" fill="#F5B942" stroke="#102A43" strokeWidth="2" />
              <text x="0" y="-24" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">
                Học sinh (xe đạp điện, đội mũ BH)
              </text>
            </g>

            {/* Movement direction arrow */}
            <line x1="258" y1="295" x2="345" y2="295" stroke="#F5B942" strokeWidth="5" />
            <polygon points="345,286 365,295 345,304" fill="#F5B942" />
            <text x="296" y="324" textAnchor="middle" fill="#FEF3C7" fontSize="12" fontWeight="700">
              Hướng đi tới →
            </text>

            {/* Question mark in hidden branch (unknown whether vehicle exists) */}
            <circle cx="495" cy="392" r="22" fill="#F5B942" stroke="#102A43" strokeWidth="2.5" />
            <text x="495" y="400" textAnchor="middle" fill="#102A43" fontSize="22" fontWeight="700">
              ?
            </text>
            <text x="495" y="432" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
              Chưa biết có xe hay không
            </text>
          </g>
        );

      case 'parked_truck':
        return (
          <g>
            <rect x="0" y="0" width="760" height="440" fill="#E9EFF5" />
            {/* Road */}
            <rect x="0" y="130" width="760" height="220" fill="#475569" />
            <line x1="0" y1="240" x2="760" y2="240" stroke="#F8FAFC" strokeWidth="3" strokeDasharray="18 12" />
            {/* Side alley at bottom right */}
            <rect x="520" y="350" width="105" height="90" fill="#64748B" />
            <text x="572" y="405" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">
              Lối rẽ nhỏ
            </text>
            {/* Parked truck blocking view */}
            <rect x="330" y="255" width="175" height="82" rx="8" fill="#1E3A8A" stroke="#FFFFFF" strokeWidth="2.5" />
            <rect x="468" y="264" width="32" height="64" rx="4" fill="#93C5FD" />
            <text x="405" y="302" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700">
              XE TẢI DỪNG SÁT LỀ
            </text>
            {/* Student bicycle behind */}
            <g transform="translate(185, 295)">
              <rect x="-28" y="-14" width="56" height="28" rx="9" fill="#16835C" stroke="#FFFFFF" strokeWidth="2.5" />
              <circle cx="4" cy="0" r="8" fill="#F5B942" stroke="#102A43" strokeWidth="2" />
              <text x="0" y="-22" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">
                Học sinh
              </text>
            </g>
            <line x1="222" y1="295" x2="292" y2="295" stroke="#F5B942" strokeWidth="4" />
            <polygon points="292,288 308,295 292,302" fill="#F5B942" />
            {/* Opposite lane direction indicator */}
            <line x1="650" y1="185" x2="540" y2="185" stroke="#CBD5E1" strokeWidth="4" />
            <polygon points="540,178 524,185 540,192" fill="#CBD5E1" />
            <text x="595" y="168" textAnchor="middle" fill="#E2E8F0" fontSize="12" fontWeight="600">
              ← Làn ngược chiều
            </text>
          </g>
        );

      case 'car_door':
        return (
          <g>
            <rect x="0" y="0" width="760" height="440" fill="#E9EFF5" />
            <rect x="0" y="110" width="760" height="240" fill="#475569" />
            <line x1="0" y1="220" x2="760" y2="220" stroke="#F8FAFC" strokeWidth="3" strokeDasharray="18 12" />
            {/* Sidewalk bottom */}
            <rect x="0" y="350" width="760" height="90" fill="#CBD5E1" />
            <text x="380" y="400" textAnchor="middle" fill="#334155" fontSize="13" fontWeight="600">
              Vỉa hè / dãy cửa hàng minh họa
            </text>
            {/* Parked Car */}
            <rect x="355" y="278" width="155" height="64" rx="12" fill="#334155" stroke="#FFFFFF" strokeWidth="2.5" />
            <text x="432" y="315" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700">
              Ô TÔ VỪA DỪNG
            </text>
            {/* Door swing arc */}
            <path d="M 415 278 L 415 224 A 54 54 0 0 1 469 278 Z" fill="#F5B942" opacity="0.45" stroke="#F5B942" strokeWidth="2.5" strokeDasharray="6 4" />
            <text x="442" y="246" textAnchor="middle" fill="#FEF3C7" fontSize="11" fontWeight="700">
              Phạm vi cửa
            </text>
            {/* Student approaching */}
            <g transform="translate(200, 290)">
              <rect x="-28" y="-14" width="56" height="28" rx="9" fill="#16835C" stroke="#FFFFFF" strokeWidth="2.5" />
              <circle cx="4" cy="0" r="8" fill="#F5B942" stroke="#102A43" strokeWidth="2" />
              <text x="0" y="-22" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">
                Học sinh →
              </text>
            </g>
          </g>
        );

      case 'school_gate':
        return (
          <g>
            <rect x="0" y="0" width="760" height="440" fill="#E9EFF5" />
            {/* School yard top */}
            <rect x="80" y="16" width="260" height="92" rx="8" fill="#DBEAFE" stroke="#102A43" strokeWidth="2" />
            <text x="210" y="68" textAnchor="middle" fill="#102A43" fontSize="14" fontWeight="700">
              CỔNG TRƯỜNG MINH HỌA
            </text>
            {/* Road */}
            <rect x="0" y="128" width="760" height="230" fill="#475569" />
            <line x1="0" y1="242" x2="760" y2="242" stroke="#F8FAFC" strokeWidth="3" strokeDasharray="16 12" />
            {/* Parent vehicles parked */}
            <rect x="355" y="265" width="90" height="44" rx="6" fill="#64748B" stroke="#FFFFFF" strokeWidth="2" />
            <rect x="470" y="265" width="90" height="44" rx="6" fill="#64748B" stroke="#FFFFFF" strokeWidth="2" />
            <text x="458" y="330" textAnchor="middle" fill="#F8FAFC" fontSize="12" fontWeight="600">
              Xe phụ huynh dừng đón sát lề
            </text>
            {/* Pedestrians */}
            <circle cx="240" cy="185" r="9" fill="#F5B942" stroke="#102A43" strokeWidth="2" />
            <circle cx="268" cy="196" r="9" fill="#F5B942" stroke="#102A43" strokeWidth="2" />
            <circle cx="456" cy="285" r="9" fill="#F5B942" stroke="#102A43" strokeWidth="2" />
            {/* Student bicycle */}
            <g transform="translate(165, 175)">
              <rect x="-26" y="-13" width="52" height="26" rx="8" fill="#16835C" stroke="#FFFFFF" strokeWidth="2.5" />
              <text x="0" y="4" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
                HS
              </text>
            </g>
          </g>
        );

      case 'wet_curve':
        return (
          <g>
            <rect x="0" y="0" width="760" height="440" fill="#E9EFF5" />
            {/* Curved road path */}
            <path
              d="M 0 295 L 360 295 Q 520 295 570 155 L 620 0"
              fill="none"
              stroke="#475569"
              strokeWidth="150"
              strokeLinejoin="round"
            />
            <path
              d="M 0 295 L 360 295 Q 520 295 570 155 L 620 0"
              fill="none"
              stroke="#F8FAFC"
              strokeWidth="3"
              strokeDasharray="16 12"
            />
            {/* Wet puddle / slippery surface */}
            <ellipse cx="475" cy="255" rx="68" ry="26" fill="#0284C7" opacity="0.55" stroke="#BAE6FD" strokeWidth="2" />
            <text x="475" y="259" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">
              Mặt đường ướt / trơn
            </text>
            {/* Trees blocking curve inside view */}
            <circle cx="410" cy="145" r="34" fill="#15803D" />
            <circle cx="455" cy="115" r="30" fill="#166534" />
            <text x="415" y="195" textAnchor="middle" fill="#102A43" fontSize="12" fontWeight="700">
              Góc cua khuất
            </text>
            {/* Student approaching */}
            <g transform="translate(185, 325)">
              <rect x="-28" y="-14" width="56" height="28" rx="9" fill="#16835C" stroke="#FFFFFF" strokeWidth="2.5" />
              <circle cx="4" cy="0" r="8" fill="#F5B942" stroke="#102A43" strokeWidth="2" />
              <text x="0" y="-22" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">
                Học sinh →
              </text>
            </g>
          </g>
        );

      case 'sudden_turn':
        return (
          <g>
            <rect x="0" y="0" width="760" height="440" fill="#E9EFF5" />
            <rect x="0" y="135" width="760" height="205" fill="#475569" />
            <rect x="445" y="340" width="110" height="100" fill="#475569" />
            <line x1="0" y1="235" x2="760" y2="235" stroke="#F8FAFC" strokeWidth="3" strokeDasharray="16 12" />
            <text x="500" y="400" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">
              Lối rẽ phải
            </text>
            {/* Front motorbike turning without signal */}
            <g transform="translate(420, 275) rotate(18)">
              <rect x="-28" y="-12" width="56" height="24" rx="8" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
              <text x="0" y="4" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
                Xe trước
              </text>
            </g>
            <path d="M 452 288 Q 492 308 498 352" fill="none" stroke="#FCA5A5" strokeWidth="3.5" strokeDasharray="6 4" />
            {/* Student behind */}
            <g transform="translate(195, 292)">
              <rect x="-28" y="-14" width="56" height="28" rx="9" fill="#16835C" stroke="#FFFFFF" strokeWidth="2.5" />
              <circle cx="4" cy="0" r="8" fill="#F5B942" stroke="#102A43" strokeWidth="2" />
              <text x="0" y="-22" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">
                Học sinh →
              </text>
            </g>
          </g>
        );

      case 'crosswalk_bus':
      default:
        return (
          <g>
            <rect x="0" y="0" width="760" height="440" fill="#E9EFF5" />
            <rect x="0" y="110" width="760" height="230" fill="#475569" />
            {/* Zebra crosswalk */}
            {[128, 162, 196, 230, 264, 298].map((y) => (
              <rect key={y} x="440" y={y} width="72" height="20" fill="#F8FAFC" opacity="0.9" />
            ))}
            {/* Bus stopped in inner lane */}
            <rect x="215" y="128" width="195" height="84" rx="10" fill="#0369A1" stroke="#FFFFFF" strokeWidth="2.5" />
            <text x="312" y="175" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700">
              XE BUÝT ĐANG DỪNG
            </text>
            {/* Pedestrian obscured in front of bus */}
            <circle cx="476" cy="175" r="14" fill="#F5B942" stroke="#102A43" strokeWidth="2.5" />
            <text x="476" y="180" textAnchor="middle" fill="#102A43" fontSize="13" fontWeight="700">
              ?
            </text>
            {/* Student approaching in outer lane */}
            <g transform="translate(195, 275)">
              <rect x="-28" y="-14" width="56" height="28" rx="9" fill="#16835C" stroke="#FFFFFF" strokeWidth="2.5" />
              <circle cx="4" cy="0" r="8" fill="#F5B942" stroke="#102A43" strokeWidth="2" />
              <text x="0" y="-22" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">
                Học sinh →
              </text>
            </g>
          </g>
        );
    }
  };

  const getZoneVisual = (zone: DiagramZone, isSelected: boolean) => {
    if (showZoneTypes) {
      if (zone.zoneType === 'blind_spot') {
        return { stroke: '#DC2626', fill: 'rgba(220, 38, 38, 0.24)', badge: 'Vùng khuất' };
      }
      if (zone.zoneType === 'observation_point') {
        return { stroke: '#F5B942', fill: 'rgba(245, 185, 66, 0.28)', badge: 'Điểm quan sát' };
      }
      return { stroke: '#16835C', fill: 'rgba(22, 131, 92, 0.22)', badge: 'Vùng nhìn thấy' };
    }
    return isSelected
      ? { stroke: '#F5B942', fill: 'rgba(245, 185, 66, 0.32)', badge: 'Đã chọn' }
      : { stroke: '#FFFFFF', fill: 'rgba(255, 255, 255, 0.14)', badge: 'Chạm để đánh dấu' };
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
          <span className="font-medium text-[#102A43]">{scenario.originLabel}</span>
          <span>Sơ đồ minh họa tự dựng (SVG)</span>
        </div>

        <div className="p-3 sm:p-4 bg-[#F8FAFC]">
          <svg
            viewBox="0 0 760 440"
            className="w-full h-auto rounded-lg border border-slate-200 bg-white"
            role="img"
            aria-label={scenario.visualAltText}
          >
            <title>{scenario.title}</title>
            <desc>{scenario.visualAltText}</desc>
            {renderPresetBackdrop()}

            {scenario.diagramZones.map((zone, idx) => {
              const isSelected = selectedZoneIds.includes(zone.id);
              const style = getZoneVisual(zone, isSelected);
              return (
                <g
                  key={zone.id}
                  role={interactive ? 'button' : undefined}
                  tabIndex={interactive ? 0 : undefined}
                  aria-pressed={interactive ? isSelected : undefined}
                  aria-label={`Vùng ${idx + 1}: ${zone.label}`}
                  onClick={() => handleToggle(zone.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleToggle(zone.id);
                    }
                  }}
                  className={interactive ? 'cursor-pointer focus:outline-none' : ''}
                >
                  <rect
                    x={zone.x}
                    y={zone.y}
                    width={zone.width}
                    height={zone.height}
                    rx="10"
                    fill={style.fill}
                    stroke={style.stroke}
                    strokeWidth={isSelected || showZoneTypes ? 3.5 : 2}
                    strokeDasharray={isSelected ? undefined : '8 5'}
                  />
                  <rect
                    x={zone.x + 8}
                    y={zone.y + 8}
                    width="30"
                    height="24"
                    rx="6"
                    fill={isSelected ? '#102A43' : '#FFFFFF'}
                    stroke="#102A43"
                    strokeWidth="1.5"
                  />
                  <text
                    x={zone.x + 23}
                    y={zone.y + 24}
                    textAnchor="middle"
                    fill={isSelected ? '#F5B942' : '#102A43'}
                    fontSize="13"
                    fontWeight="700"
                  >
                    {idx + 1}
                  </text>
                  {showZoneTypes && (
                    <text
                      x={zone.x + 44}
                      y={zone.y + 24}
                      fill="#102A43"
                      fontSize="12"
                      fontWeight="700"
                    >
                      {style.badge}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Equivalent keyboard & screen-reader list selector for SVG regions */}
        <div className="p-4 border-t border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h4 className="text-sm font-semibold text-[#102A43]">
              {interactive
                ? 'Danh sách vùng trên sơ đồ (tương đương thao tác chạm trực tiếp):'
                : 'Chú giải các vùng trên sơ đồ:'}
            </h4>
            <span className="text-xs text-slate-500">
              {selectedZoneIds.length}/{scenario.diagramZones.length} vùng đã đánh dấu
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {scenario.diagramZones.map((zone, idx) => {
              const isSelected = selectedZoneIds.includes(zone.id);
              const zoneIcon =
                zone.zoneType === 'blind_spot' ? (
                  <EyeOff className="w-4 h-4 text-red-700 shrink-0" aria-hidden="true" />
                ) : zone.zoneType === 'observation_point' ? (
                  <MapPin className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4 text-[#16835C] shrink-0" aria-hidden="true" />
                );

              return (
                <button
                  key={zone.id}
                  type="button"
                  disabled={!interactive}
                  onClick={() => handleToggle(zone.id)}
                  className={`w-full text-left flex items-start gap-3 p-3 rounded-lg border transition-colors min-h-[44px] ${
                    isSelected
                      ? 'border-[#102A43] bg-[#102A43]/5 text-[#102A43]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  } ${!interactive ? 'cursor-default' : ''}`}
                >
                  {interactive ? (
                    isSelected ? (
                      <CheckSquare className="w-5 h-5 text-[#16835C] shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                    )
                  ) : (
                    zoneIcon
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-base text-[#102A43]">
                      Vùng {idx + 1}: {zone.label}
                    </div>
                    {showZoneTypes && (
                      <p className="text-sm text-slate-600 mt-0.5">{zone.description}</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
