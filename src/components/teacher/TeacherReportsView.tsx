import React, { useMemo } from 'react';
import { BarChart3, Database, Download, FileJson, Printer, Trash2 } from 'lucide-react';
import {
  COMPETENCY_ORDER,
  computeAssessmentSummary,
  computePairedProgress,
} from '../../engine/scoring';
import { escapeCsvCell } from '../../engine/validation';
import {
  COMPETENCY_LABELS,
  HAZARD_TYPE_LABELS,
  type AssessmentScore,
  type Attempt,
  type ContentVersion,
  type LearnerAlias,
  type Scenario,
} from '../../types/domain';

interface TeacherReportsViewProps {
  learnerAliases: LearnerAlias[];
  scenarios: Scenario[];
  attempts: Attempt[];
  scores: AssessmentScore[];
  contentVersions: ContentVersion[];
  reviewThreshold: number;
  fixtureLoaded: boolean;
  onLoadFixture: () => void;
  onClearFixture: () => void;
}

export const TeacherReportsView: React.FC<TeacherReportsViewProps> = ({
  learnerAliases,
  scenarios,
  attempts,
  scores,
  contentVersions,
  reviewThreshold,
  fixtureLoaded,
  onLoadFixture,
  onClearFixture,
}) => {
  const hasAnyRecords = attempts.length > 0 || scores.length > 0;

  const aliasIds = useMemo(() => learnerAliases.map((a) => a.id), [learnerAliases]);

  const assessmentScores = useMemo(
    () => scores.filter((s) => s.mode === 'assessment'),
    [scores]
  );

  const pairT1T0 = useMemo(
    () => computePairedProgress(aliasIds, 'T0', 'T1', assessmentScores, reviewThreshold),
    [aliasIds, assessmentScores, reviewThreshold]
  );

  const pairT2T1 = useMemo(
    () => computePairedProgress(aliasIds, 'T1', 'T2', assessmentScores, reviewThreshold),
    [aliasIds, assessmentScores, reviewThreshold]
  );

  // Per-competency aggregate strictly from real records
  const competencyOverview = useMemo(() => {
    return COMPETENCY_ORDER.map((comp) => {
      let valid = 0;
      let level2 = 0;
      let pending = 0;
      let missing = 0;
      for (const sc of scores) {
        const cell = sc.cells[comp];
        if (!cell || cell.kind === 'missing') missing += 1;
        else if (cell.kind === 'pending') pending += 1;
        else {
          valid += 1;
          if (cell.value === 2) level2 += 1;
        }
      }
      return {
        comp,
        label: COMPETENCY_LABELS[comp],
        valid,
        level2,
        pending,
        missing,
        rate: valid > 0 ? Math.round((level2 / valid) * 1000) / 10 : null,
      };
    });
  }, [scores]);

  // Error groups by hazard type (count of choice === 0 or nhanDien < 2)
  const hazardErrorGroups = useMemo(() => {
    const map = new Map<string, { total: number; zeroChoice: number; lowDetect: number }>();
    for (const sc of scores) {
      const scenario = scenarios.find((s) => s.id === sc.scenarioId);
      if (!scenario) continue;
      const key = scenario.hazardType;
      const cur = map.get(key) || { total: 0, zeroChoice: 0, lowDetect: 0 };
      cur.total += 1;
      if (sc.cells.luaChon.kind === 'scored' && sc.cells.luaChon.value === 0) cur.zeroChoice += 1;
      if (sc.cells.nhanDien.kind === 'scored' && sc.cells.nhanDien.value < 2) cur.lowDetect += 1;
      map.set(key, cur);
    }
    return Array.from(map.entries()).map(([hazardType, stats]) => ({
      hazardType,
      label: HAZARD_TYPE_LABELS[hazardType as keyof typeof HAZARD_TYPE_LABELS] || hazardType,
      ...stats,
    }));
  }, [scores, scenarios]);

  const totalPendingCells = competencyOverview.reduce((acc, item) => acc + item.pending, 0);
  const submittedAttempts = attempts.filter((a) => a.status === 'submitted').length;
  const completionRate =
    attempts.length > 0 ? Math.round((submittedAttempts / attempts.length) * 1000) / 10 : null;

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const headers = [
      'MaNguoiHoc',
      'CheDo',
      'DotDo',
      'BoDe',
      'MaTinhHuong',
      'PhienBan',
      'NhanDien',
      'DuDoan',
      'LuaChon',
      'GiaiThich',
      'DuLieuFixture',
      'GhiChuBaoCao',
    ];
    const fmtCell = (c: AssessmentScore['cells']['nhanDien']) =>
      c.kind === 'scored' ? String(c.value) : c.kind === 'pending' ? 'CHO_CHAM' : 'THIEU_DU_LIEU';

    const rows = scores.map((s) =>
      [
        s.learnerAliasId,
        s.mode,
        s.assessmentTimepoint || '',
        s.assessmentSetId || '',
        s.scenarioCode,
        `v${s.contentVersion}`,
        fmtCell(s.cells.nhanDien),
        fmtCell(s.cells.duDoan),
        fmtCell(s.cells.luaChon),
        fmtCell(s.cells.giaiThich),
        s.isDemoFixture ? 'FIXTURE_KIEM_THU' : 'DEMO_CUC_BO',
        'Kết quả phản ánh bài học/mô phỏng; chưa chứng minh giảm số vụ tai nạn',
      ]
        .map(escapeCsvCell)
        .join(',')
    );

    const csv = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
    triggerDownload(csv, '5n-safeschool-bao-cao-demo.csv', 'text/csv;charset=utf-8;');
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      disclaimer: 'Kết quả phản ánh bài học/mô phỏng; chưa chứng minh giảm số vụ tai nạn.',
      demoNote: 'Bản thử nghiệm – dữ liệu minh họa (không phải dữ liệu học sinh thật).',
      reviewThreshold,
      pairedProgress: {
        T1_minus_T0: pairT1T0,
        T2_minus_T1: pairT2T1,
      },
      scores,
      contentVersions,
    };
    triggerDownload(
      JSON.stringify(payload, null, 2),
      '5n-safeschool-bao-cao-demo.json',
      'application/json;charset=utf-8;'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-sm text-slate-500">
            Bản thử nghiệm – dữ liệu minh họa · Báo cáo tiến bộ năng lực 5N
          </div>
          <h1 className="mt-1 text-2xl font-bold text-[#102A43]">Báo cáo tiến bộ &amp; Xuất dữ liệu</h1>
          <p className="mt-1 text-base text-slate-600">
            Mọi số liệu đều truy ngược trực tiếp về bản ghi, mẫu số và thời điểm đo. Trước khi có dữ liệu, báo cáo giữ nguyên trạng thái rỗng — không tạo tỷ lệ hoặc biểu đồ giả.
          </p>
        </div>

        <div className="no-print flex flex-wrap gap-2">
          {!fixtureLoaded ? (
            <button
              type="button"
              onClick={onLoadFixture}
              className="inline-flex items-center gap-2 rounded-lg border border-amber-400 bg-amber-50 px-3.5 py-2.5 text-sm font-semibold text-amber-950 hover:bg-amber-100 min-h-[44px]"
            >
              <Database className="w-4 h-4" aria-hidden="true" />
              <span>Nạp bộ dữ liệu kiểm thử (Fixture)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClearFixture}
              className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-900 hover:bg-red-100 min-h-[44px]"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Xóa bộ Fixture kiểm thử</span>
            </button>
          )}

          {hasAnyRecords && (
            <>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-[#102A43] hover:bg-slate-50 min-h-[44px]"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Xuất CSV an toàn</span>
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-[#102A43] hover:bg-slate-50 min-h-[44px]"
              >
                <FileJson className="w-4 h-4" aria-hidden="true" />
                <span>Xuất JSON</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#102A43] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#1a3d5f] min-h-[44px]"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>In báo cáo</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mandatory Report Disclaimer */}
      <div className="rounded-lg border border-slate-300 bg-slate-100 px-4 py-3 text-sm font-medium text-[#102A43]">
        Tuyên bố bắt buộc: <strong>Kết quả phản ánh bài học/mô phỏng; chưa chứng minh giảm số vụ tai nạn.</strong>
        {fixtureLoaded && (
          <span className="ml-2 text-amber-800">
            (Đang hiển thị kèm bộ dữ liệu kiểm thử Fixture được gắn nhãn riêng — không phải dữ liệu học sinh thật.)
          </span>
        )}
      </div>

      {!hasAnyRecords ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <BarChart3 className="w-10 h-10 text-slate-400 mx-auto" aria-hidden="true" />
          <h2 className="text-xl font-bold text-[#102A43]">Chưa có dữ liệu báo cáo</h2>
          <p className="text-base text-slate-600 max-w-xl mx-auto">
            Hệ thống không tự sinh tỷ lệ hay biểu đồ thành tích giả khi chưa có lượt làm bài. Hãy thực hiện bài học 5N ở khu vực học sinh hoặc nạp bộ Fixture kiểm thử riêng ở nút phía trên để kiểm chứng công thức ghép cặp T0/T1/T2.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top KPI strip with explicit denominators */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-semibold text-slate-500">Tỷ lệ hoàn thành lượt bài</div>
              <div className="mt-1 text-2xl font-bold text-[#102A43] font-mono-tabular">
                {completionRate !== null ? `${completionRate}%` : 'Chưa đủ dữ liệu'}
              </div>
              <div className="text-xs text-slate-500 mt-1 tabular-nums">
                Mẫu số: {submittedAttempts}/{attempts.length} lượt đã nộp
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-semibold text-slate-500">Ô đang chờ giáo viên chấm</div>
              <div className="mt-1 text-2xl font-bold text-amber-700 font-mono-tabular">
                {totalPendingCells}
              </div>
              <div className="text-xs text-slate-500 mt-1">Không tự đổi thành 0</div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-semibold text-slate-500">Tiến bộ ghép cặp T1 − T0</div>
              <div className="mt-1 text-2xl font-bold text-[#16835C] font-mono-tabular">
                {pairT1T0.meanDelta !== null
                  ? `${pairT1T0.meanDelta >= 0 ? '+' : ''}${pairT1T0.meanDelta} đ`
                  : 'Chưa đủ dữ liệu'}
              </div>
              <div className="text-xs text-slate-500 mt-1 tabular-nums">
                {pairT1T0.matchedPairs.length} cặp hợp lệ · {pairT1T0.excludedPairs.length} bị loại
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-semibold text-slate-500">Ghi nhớ ghép cặp T2 − T1</div>
              <div className="mt-1 text-2xl font-bold text-[#102A43] font-mono-tabular">
                {pairT2T1.meanDelta !== null
                  ? `${pairT2T1.meanDelta >= 0 ? '+' : ''}${pairT2T1.meanDelta} đ`
                  : 'Chưa đủ dữ liệu'}
              </div>
              <div className="text-xs text-slate-500 mt-1 tabular-nums">
                {pairT2T1.matchedPairs.length} cặp hợp lệ · {pairT2T1.excludedPairs.length} bị loại
              </div>
            </div>
          </div>

          {/* Per-Competency Breakdown (Traceable bars & denominators) */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 print-break-inside-avoid">
            <h2 className="text-lg font-bold text-[#102A43]">
              Tỷ lệ đạt mức 2 theo từng năng lực (truy ngược mẫu số hợp lệ)
            </h2>
            <div className="space-y-3">
              {competencyOverview.map((item) => (
                <div key={item.comp} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-[#102A43]">{item.label}</span>
                    <span className="font-mono-tabular text-slate-700">
                      {item.rate !== null
                        ? `${item.rate}% (${item.level2}/${item.valid} ô hợp lệ)`
                        : 'Chưa đủ dữ liệu (mẫu số = 0)'}
                      {' · '}Chờ chấm: {item.pending} · Thiếu: {item.missing}
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-[#16835C] rounded-full transition-all"
                      style={{ width: `${item.rate ?? 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Paired Progress Detail (T1 - T0 & T2 - T1) */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-5 print-break-inside-avoid">
            <h2 className="text-lg font-bold text-[#102A43]">
              Bảng ghép cặp trước – sau (T0 / T1 / T2) &amp; Lý do loại dữ liệu thiếu
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {[pairT1T0, pairT2T1].map((summary) => (
                <div key={summary.label} className="rounded-lg border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-base text-[#102A43]">Cặp đo {summary.label}</h3>
                    <span className="text-xs font-mono-tabular text-slate-600">
                      Hợp lệ: {summary.matchedPairs.length} · Loại: {summary.excludedPairs.length}
                    </span>
                  </div>

                  {summary.matchedPairs.length === 0 ? (
                    <p className="text-sm text-slate-500">Chưa có cặp đủ 24/24 ô chấm ở cả hai thời điểm.</p>
                  ) : (
                    <table className="w-full text-sm text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-1.5">Mã người học</th>
                          <th className="py-1.5 text-right">Trước</th>
                          <th className="py-1.5 text-right">Sau</th>
                          <th className="py-1.5 text-right">Chênh lệch</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono-tabular">
                        {summary.matchedPairs.map((p) => (
                          <tr key={p.learnerAliasId}>
                            <td className="py-2 font-semibold text-[#102A43]">{p.learnerAliasId}</td>
                            <td className="py-2 text-right">{p.fromScore}</td>
                            <td className="py-2 text-right">{p.toScore}</td>
                            <td
                              className={`py-2 text-right font-bold ${
                                p.delta >= 0 ? 'text-[#16835C]' : 'text-red-700'
                              }`}
                            >
                              {p.delta >= 0 ? `+${p.delta}` : p.delta}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  {summary.excludedPairs.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 text-xs text-amber-900 space-y-1">
                      <div className="font-semibold">Các mã bị loại khỏi phép tính ghép cặp:</div>
                      {summary.excludedPairs.map((ex) => (
                        <div key={ex.learnerAliasId}>
                          • <strong className="font-mono-tabular">{ex.learnerAliasId}</strong>: {ex.reason}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Learner-by-Timepoint Audit Table */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 print-break-inside-avoid">
            <h2 className="text-lg font-bold text-[#102A43]">
              Chi tiết điểm đợt đo theo từng mã người học (24 ô / 48 điểm)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Mã người học</th>
                    <th className="py-2 pr-3">T0</th>
                    <th className="py-2 pr-3">T1</th>
                    <th className="py-2">T2</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono-tabular">
                  {aliasIds.map((aliasId) => {
                    const renderTp = (tp: 'T0' | 'T1' | 'T2') => {
                      const tpScores = assessmentScores.filter(
                        (s) => s.learnerAliasId === aliasId && s.assessmentTimepoint === tp
                      );
                      if (tpScores.length === 0) return <span className="text-slate-400">Chưa đo</span>;
                      const calc = computeAssessmentSummary(aliasId, tp, tpScores, reviewThreshold);
                      if (calc.scaledScore100 !== null) {
                        return (
                          <span className="text-[#102A43] font-semibold">
                            {calc.scaledScore100}/100 ({calc.totalPoints}/48)
                          </span>
                        );
                      }
                      return (
                        <span className="text-amber-700 text-xs">
                          Thiếu/chờ chấm ({calc.validCellCount}/24 ô)
                        </span>
                      );
                    };
                    return (
                      <tr key={aliasId}>
                        <td className="py-2.5 pr-3 font-bold text-[#102A43]">{aliasId}</td>
                        <td className="py-2.5 pr-3">{renderTp('T0')}</td>
                        <td className="py-2.5 pr-3">{renderTp('T1')}</td>
                        <td className="py-2.5">{renderTp('T2')}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Error Groups by Hazard Type */}
          {hazardErrorGroups.length > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 print-break-inside-avoid">
              <h2 className="text-lg font-bold text-[#102A43]">Phân bố nhóm lỗi theo loại nguy cơ</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3">Nhóm nguy cơ</th>
                      <th className="py-2 pr-3 text-right">Số bản ghi</th>
                      <th className="py-2 pr-3 text-right">Nhận diện &lt; 2</th>
                      <th className="py-2 text-right">Lựa chọn 0 điểm (nguy cơ cao)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono-tabular">
                    {hazardErrorGroups.map((g) => (
                      <tr key={g.hazardType}>
                        <td className="py-2.5 pr-3 font-sans font-medium text-[#102A43]">{g.label}</td>
                        <td className="py-2.5 pr-3 text-right">{g.total}</td>
                        <td className="py-2.5 pr-3 text-right">{g.lowDetect}</td>
                        <td className="py-2.5 text-right text-red-700 font-semibold">{g.zeroChoice}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
