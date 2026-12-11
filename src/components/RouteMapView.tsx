import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  List,
  Map as MapIcon,
  Search,
} from 'lucide-react';
import {
  HAZARD_TYPE_LABELS,
  LEVEL_LABELS,
  type Attempt,
  type HazardType,
  type LearningLevel,
  type Scenario,
} from '../types/domain';

interface RouteMapViewProps {
  scenarios: Scenario[];
  attempts: Attempt[];
  activeLearnerAliasId: string;
  onStartScenario: (scenarioId: string, mode?: 'practice' | 'review') => void;
}

export const RouteMapView: React.FC<RouteMapViewProps> = ({
  scenarios,
  attempts,
  activeLearnerAliasId,
  onStartScenario,
}) => {
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [searchQuery, setSearchQuery] = useState('');
  const [hazardFilter, setHazardFilter] = useState<HazardType | 'all'>('all');
  const [levelFilter, setLevelFilter] = useState<LearningLevel | 'all'>('all');
  const [progressFilter, setProgressFilter] = useState<'all' | 'not_started' | 'in_progress' | 'completed'>('all');
  const [selectedId, setSelectedId] = useState<string>('sc_th01');

  // Public student map STRICTLY displays ONLY published practice scenarios (never drafts, pending_review, approved, revoked)
  const publishedPractice = useMemo(
    () => scenarios.filter((s) => s.pool === 'practice' && s.status === 'published'),
    [scenarios]
  );

  const getScenarioProgress = (scenarioId: string): 'not_started' | 'in_progress' | 'completed' => {
    const learnerAttempts = attempts.filter(
      (a) => a.learnerAliasId === activeLearnerAliasId && a.scenarioId === scenarioId && a.mode !== 'assessment'
    );
    if (learnerAttempts.some((a) => a.status === 'submitted')) return 'completed';
    if (learnerAttempts.some((a) => a.status === 'in_progress')) return 'in_progress';
    return 'not_started';
  };

  const filteredScenarios = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedPractice.filter((sc) => {
      if (hazardFilter !== 'all' && sc.hazardType !== hazardFilter) return false;
      if (levelFilter !== 'all' && sc.level !== levelFilter) return false;
      const prog = getScenarioProgress(sc.id);
      if (progressFilter !== 'all' && prog !== progressFilter) return false;
      if (q) {
        const hay = `${sc.code} ${sc.title} ${sc.contextSummary} ${sc.mapPin?.zoneName || ''} ${HAZARD_TYPE_LABELS[sc.hazardType]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [publishedPractice, searchQuery, hazardFilter, levelFilter, progressFilter, attempts, activeLearnerAliasId]);

  const activeScenario =
    filteredScenarios.find((s) => s.id === selectedId) || filteredScenarios[0] || null;

  const progressLabel = (state: 'not_started' | 'in_progress' | 'completed') => {
    if (state === 'completed') return 'Đã hoàn thành ít nhất 1 lượt';
    if (state === 'in_progress') return 'Đang làm dở';
    return 'Chưa học';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#102A43] text-balance">
            Bản đồ đường quen (Sơ đồ giả định)
          </h1>
          <p className="mt-1.5 text-base text-slate-600 max-w-3xl">
            Khám phá các điểm tình huống giao thông minh họa trên tuyến đường đi học giả định. Không sử dụng định vị GPS, không chỉ đường trực tiếp và không gắn sự cố giả định cho bất kỳ địa điểm thật nào.
          </p>
        </div>

        {/* Segmented mode switcher: Map SVG vs Accessible List */}
        <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/80 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-medium min-h-[44px] whitespace-nowrap transition-colors ${
              viewMode === 'map'
                ? 'bg-white text-[#102A43] shadow-sm'
                : 'text-slate-600 hover:text-[#102A43]'
            }`}
          >
            <MapIcon className="w-4 h-4" aria-hidden="true" />
            <span>Sơ đồ minh họa</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-medium min-h-[44px] whitespace-nowrap transition-colors ${
              viewMode === 'list'
                ? 'bg-white text-[#102A43] shadow-sm'
                : 'text-slate-600 hover:text-[#102A43]'
            }`}
          >
            <List className="w-4 h-4" aria-hidden="true" />
            <span>Chế độ danh sách</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="map-search" className="block text-sm font-medium text-[#102A43] mb-1">
              Tìm kiếm tình huống
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="map-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Mã TH-01, giao lộ, cổng trường..."
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-base text-[#102A43] min-h-[44px]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="hazard-filter" className="block text-sm font-medium text-[#102A43] mb-1">
              Nhóm nguy cơ
            </label>
            <select
              id="hazard-filter"
              value={hazardFilter}
              onChange={(e) => setHazardFilter(e.target.value as HazardType | 'all')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-[#102A43] min-h-[44px]"
            >
              <option value="all">Tất cả nhóm nguy cơ</option>
              {Object.entries(HAZARD_TYPE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="level-filter" className="block text-sm font-medium text-[#102A43] mb-1">
              Mức bài học
            </label>
            <select
              id="level-filter"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as LearningLevel | 'all')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-[#102A43] min-h-[44px]"
            >
              <option value="all">Tất cả mức độ</option>
              {Object.entries(LEVEL_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="progress-filter" className="block text-sm font-medium text-[#102A43] mb-1">
              Trạng thái học
            </label>
            <select
              id="progress-filter"
              value={progressFilter}
              onChange={(e) =>
                setProgressFilter(e.target.value as 'all' | 'not_started' | 'in_progress' | 'completed')
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-[#102A43] min-h-[44px]"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="not_started">Chưa học</option>
              <option value="in_progress">Đang làm dở</option>
              <option value="completed">Đã hoàn thành</option>
            </select>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
          <span>
            Hiển thị <strong className="text-[#102A43] tabular-nums">{filteredScenarios.length}</strong> /{' '}
            <span className="tabular-nums">{publishedPractice.length}</span> tình huống đã phát hành (bản nháp và bài thu hồi không hiển thị tại đây).
          </span>
          {(searchQuery || hazardFilter !== 'all' || levelFilter !== 'all' || progressFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setHazardFilter('all');
                setLevelFilter('all');
                setProgressFilter('all');
              }}
              className="text-sm font-medium text-[#16835C] hover:underline min-h-[44px] px-2"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      </div>

      {filteredScenarios.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-lg font-semibold text-[#102A43]">Không tìm thấy tình huống phù hợp</p>
          <p className="mt-1 text-base text-slate-600">
            Thử đổi từ khóa hoặc xóa bộ lọc để xem toàn bộ ngân hàng tình huống đã phát hành.
          </p>
        </div>
      ) : viewMode === 'map' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Interactive Fictional Route SVG Map */}
          <div className="lg:col-span-7 xl:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-[#102A43]">
                Sơ đồ tuyến đường đi học minh họa (Giả định)
              </span>
              <span className="text-slate-500">Chạm vào từng điểm để mở thẻ tình huống</span>
            </div>
            <div className="p-3 sm:p-4 bg-[#F8FAFC]">
              <svg
                viewBox="0 0 840 460"
                className="w-full h-auto rounded-lg border border-slate-200 bg-[#EEF4F8]"
                role="img"
                aria-label="Sơ đồ đường đi học giả định gồm cổng trường minh họa, ngã tư khuất tầm nhìn, vạch sang đường và các điểm luyện tập ATGT 5N"
              >
                {/* Green park/zone blocks */}
                <rect x="24" y="24" width="210" height="106" rx="12" fill="#D1FAE5" stroke="#16835C" strokeWidth="2" />
                <text x="129" y="64" textAnchor="middle" fill="#102A43" fontSize="14" fontWeight="700">
                  CỔNG TRƯỜNG MINH HỌA
                </text>
                <text x="129" y="84" textAnchor="middle" fill="#334155" fontSize="11">
                  (Địa điểm giả định học tập)
                </text>

                <rect x="575" y="26" width="230" height="92" rx="12" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
                <text x="690" y="76" textAnchor="middle" fill="#334155" fontSize="13" fontWeight="600">
                  Khu dân cư &amp; cửa hàng (Giả định)
                </text>

                <rect x="24" y="388" width="235" height="52" rx="10" fill="#E2E8F0" />
                <text x="141" y="418" textAnchor="middle" fill="#334155" fontSize="12" fontWeight="600">
                  Đường nhánh khu xóm (Minh họa)
                </text>

                {/* Fictional Road Network */}
                {/* Top horizontal road */}
                <path d="M 100 135 L 725 135 Q 775 135 775 190 L 775 335 Q 775 385 715 385 L 155 385" fill="none" stroke="#64748B" strokeWidth="48" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M 100 135 L 725 135 Q 775 135 775 190 L 775 335 Q 775 385 715 385 L 155 385" fill="none" stroke="#F8FAFC" strokeWidth="2.5" strokeDasharray="12 10" />

                {/* Middle cross avenue */}
                <path d="M 240 135 L 240 385" fill="none" stroke="#64748B" strokeWidth="42" />
                <path d="M 240 135 L 240 385" fill="none" stroke="#F8FAFC" strokeWidth="2.5" strokeDasharray="10 8" />

                {/* Secondary connector */}
                <path d="M 240 245 L 545 245 L 545 385" fill="none" stroke="#64748B" strokeWidth="36" strokeLinejoin="round" />
                <path d="M 240 245 L 545 245 L 545 385" fill="none" stroke="#F8FAFC" strokeWidth="2" strokeDasharray="8 8" />

                {/* Crosswalk stripes at TH-07 */}
                {[340, 354, 368, 382].map((cx) => (
                  <rect key={cx} x={cx} y="365" width="7" height="38" fill="#FFFFFF" opacity="0.9" />
                ))}

                {/* Map pins for filtered published scenarios */}
                {filteredScenarios.map((sc) => {
                  const pin = sc.mapPin;
                  if (!pin) return null;
                  const isSelected = activeScenario?.id === sc.id;
                  const prog = getScenarioProgress(sc.id);
                  const fillColor = isSelected
                    ? '#F5B942'
                    : prog === 'completed'
                      ? '#16835C'
                      : '#102A43';
                  const textColor = isSelected ? '#102A43' : '#FFFFFF';

                  return (
                    <g
                      key={sc.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${sc.code} - ${sc.title} (${progressLabel(prog)})`}
                      onClick={() => setSelectedId(sc.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedId(sc.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      {isSelected && (
                        <circle cx={pin.x} cy={pin.y} r="28" fill="#F5B942" opacity="0.3" />
                      )}
                      <circle
                        cx={pin.x}
                        cy={pin.y}
                        r={isSelected ? 21 : 17}
                        fill={fillColor}
                        stroke="#FFFFFF"
                        strokeWidth="3"
                      />
                      <text
                        x={pin.x}
                        y={pin.y + 4}
                        textAnchor="middle"
                        fill={textColor}
                        fontSize="11"
                        fontWeight="700"
                      >
                        {sc.code.replace('TH-', '')}
                      </text>
                      <rect
                        x={pin.x - 58}
                        y={pin.y + 23}
                        width="116"
                        height="20"
                        rx="4"
                        fill="#FFFFFF"
                        fillOpacity="0.95"
                        stroke="#CBD5E1"
                        strokeWidth="1"
                      />
                      <text
                        x={pin.x}
                        y={pin.y + 37}
                        textAnchor="middle"
                        fill="#102A43"
                        fontSize="10"
                        fontWeight="600"
                      >
                        {sc.code}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            <div className="px-4 py-3 bg-white border-t border-slate-200 flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span>Chú giải điểm minh họa:</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#102A43] inline-block" /> Chưa học
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#16835C] inline-block" /> Đã hoàn thành
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#F5B942] border border-[#102A43] inline-block" /> Đang chọn
              </span>
            </div>
          </div>

          {/* Selected Scenario Card */}
          {activeScenario && (
            <div className="lg:col-span-5 xl:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="text-sm text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-mono-tabular font-semibold text-[#102A43]">{activeScenario.code}</span>
                <span aria-hidden="true">·</span>
                <span>{HAZARD_TYPE_LABELS[activeScenario.hazardType]}</span>
                <span aria-hidden="true">·</span>
                <span>Mức {LEVEL_LABELS[activeScenario.level]}</span>
              </div>

              <h2 className="text-xl font-bold text-[#102A43]">{activeScenario.title}</h2>

              <p className="text-sm text-slate-600">{activeScenario.originLabel}</p>

              <p className="text-base text-slate-700 leading-relaxed">{activeScenario.contextSummary}</p>

              <div className="pt-3 border-t border-slate-100 space-y-1.5 text-sm text-slate-600">
                <div>
                  Khu vực minh họa:{' '}
                  <strong className="text-[#102A43]">
                    {activeScenario.mapPin?.zoneName || 'Tình huống thực hành'}
                  </strong>
                </div>
                <div>
                  Phiên bản học liệu:{' '}
                  <strong className="font-mono-tabular text-[#102A43]">v{activeScenario.version}</strong> · Rà soát:{' '}
                  <span className="font-mono-tabular">{activeScenario.reviewedDate}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {getScenarioProgress(activeScenario.id) === 'completed' ? (
                    <CheckCircle2 className="w-4 h-4 text-[#16835C]" aria-hidden="true" />
                  ) : (
                    <Clock className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  )}
                  <span>{progressLabel(getScenarioProgress(activeScenario.id))}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartScenario(activeScenario.id, 'practice')}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#16835C] text-white px-5 py-3 text-base font-semibold hover:bg-[#126b4b] transition-colors min-h-[48px]"
              >
                <span>
                  {getScenarioProgress(activeScenario.id) === 'in_progress'
                    ? 'Tiếp tục bài học 5N'
                    : getScenarioProgress(activeScenario.id) === 'completed'
                      ? 'Luyện lại tình huống này'
                      : 'Bắt đầu bài học 5N'}
                </span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Accessible List Mode Equivalent */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredScenarios.map((sc) => {
            const prog = getScenarioProgress(sc.id);
            return (
              <div
                key={sc.id}
                className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="text-sm text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-mono-tabular font-semibold text-[#102A43]">{sc.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{HAZARD_TYPE_LABELS[sc.hazardType]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{LEVEL_LABELS[sc.level]}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#102A43]">{sc.title}</h3>
                  <p className="text-sm text-slate-600 line-clamp-3">{sc.contextSummary}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-600 flex items-center gap-1.5">
                    {prog === 'completed' ? (
                      <CheckCircle2 className="w-4 h-4 text-[#16835C]" aria-hidden="true" />
                    ) : (
                      <Clock className="w-4 h-4 text-slate-400" aria-hidden="true" />
                    )}
                    {progressLabel(prog)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onStartScenario(sc.id, 'practice')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#102A43] text-white px-4 py-2.5 text-sm font-medium hover:bg-[#1a3d5f] min-h-[44px] whitespace-nowrap shrink-0"
                  >
                    <span>{prog === 'in_progress' ? 'Tiếp tục' : 'Học 5N'}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
