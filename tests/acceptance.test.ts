import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { INITIAL_ASSESSMENT_SCENARIOS } from '../src/data/assessments';
import { INITIAL_PRACTICE_SCENARIOS } from '../src/data/scenarios';
import { buildLabeledTestFixture } from '../src/data/sourcesAndFixtures';
import {
  buildInitialScoreForAttempt,
  buildStableAssignment,
  computeAssessmentSummary,
  computePairedProgress,
  deterministicShuffleIds,
  generateTransparentReviewSchedules,
} from '../src/engine/scoring';
import {
  escapeCsvCell,
  validateAndSanitizeImportedJson,
  validatePrePublish,
} from '../src/engine/validation';
import { createInitialSnapshot, LocalDemoRepository } from '../src/storage/repository';
import type { AssessmentScore, Attempt } from '../src/types/domain';

let passed = 0;
let failed = 0;

async function runCase(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    console.log(`PASS: ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    failed += 1;
  }
}

async function main() {
  // Case 1: Clean initial snapshot has zero fabricated achievements/scores & clear demo structure
  await runCase('CA-01: Khoi dong khong can API key, bao cao rong, khong tu tao thanh tich', () => {
    const snap = createInitialSnapshot();
    assert.equal(snap.attempts.length, 0);
    assert.equal(snap.assessmentScores.length, 0);
    assert.equal(snap.settings.fixtureLoaded, false);
    assert.equal(INITIAL_PRACTICE_SCENARIOS.length, 12);
    assert.equal(INITIAL_ASSESSMENT_SCENARIOS.length, 18);
  });

  // Case 2 & 3 & 4: TH-01 5N flow, ID-based scoring regardless of shuffled order, dangerous choice feedback
  await runCase('CA-03 & CA-04: TH-01 cham theo ID khi xao tron, phan hoi hanh vi nguy hiem, N4 cho giao vien cham', () => {
    const th01 = INITIAL_PRACTICE_SCENARIOS.find((s) => s.code === 'TH-01')!;
    assert.ok(th01, 'TH-01 must exist');
    assert.equal(th01.n3CorrectActionId, 'opt_slow_yield');
    assert.ok(th01.n4CoreTakeaway.includes('Chưa nhìn thấy xe không có nghĩa là không có xe'));

    // Verify shuffled order does not break ID-based grading
    const shuffled = deterministicShuffleIds(
      th01.n3ActionOptions.map((o) => o.id),
      'seed_shuffled_order_test'
    );
    assert.equal(shuffled.length, 4);

    // Safe choice attempt
    const safeAttempt: Attempt = {
      id: 'att_safe',
      learnerAliasId: 'HS-DEMO-01',
      scenarioId: th01.id,
      scenarioCode: th01.code,
      contentVersion: th01.version,
      mode: 'practice',
      attemptNumber: 1,
      isFirstAttempt: true,
      status: 'submitted',
      currentStep: 5,
      answers: {
        n1SelectedZoneIds: ['th01_z_blind', 'th01_z_visible'],
        n2SelectedCueIds: ['th01_c1', 'th01_c2'],
        n2EvidenceNote: 'Tuong rao che goc nhin',
        n3PredictionOptionId: 'th01_p_conflict',
        n3ActionOptionId: 'opt_slow_yield',
        n3ActionOptionOrder: shuffled,
        n3ConditionNote: 'Giam toc truoc vach dung',
        n4OwnWordsReflection: 'Vi khong thay xe khong co nghia la khong co xe dang toi.',
        n5VariantOptionId: 'th01_v_opt2',
      },
      startedAt: '2026-03-18T08:00:00Z',
      updatedAt: '2026-03-18T08:05:00Z',
      submittedAt: '2026-03-18T08:05:00Z',
      locked: true,
    };

    const safeScore = buildInitialScoreForAttempt(safeAttempt, th01);
    assert.equal(safeScore.cells.nhanDien.kind, 'scored');
    assert.equal(safeScore.cells.nhanDien.kind === 'scored' && safeScore.cells.nhanDien.value, 2);
    assert.equal(safeScore.cells.duDoan.kind === 'scored' && safeScore.cells.duDoan.value, 2);
    assert.equal(safeScore.cells.luaChon.kind === 'scored' && safeScore.cells.luaChon.value, 2);
    // Open explanation MUST be pending teacher grading, never auto-graded!
    assert.equal(safeScore.cells.giaiThich.kind, 'pending');

    // Dangerous choice attempt (speeding) -> luaChon = 0, triggers N3 review rule
    const dangerAttempt: Attempt = {
      ...safeAttempt,
      id: 'att_danger',
      answers: { ...safeAttempt.answers, n3ActionOptionId: 'opt_speed' },
    };
    const dangerScore = buildInitialScoreForAttempt(dangerAttempt, th01);
    assert.equal(dangerScore.cells.luaChon.kind === 'scored' && dangerScore.cells.luaChon.value, 0);
    assert.ok(th01.n4FeedbackByOption.opt_speed.warningNote);

    const recs = generateTransparentReviewSchedules(
      'HS-DEMO-01',
      [dangerScore],
      INITIAL_PRACTICE_SCENARIOS.filter((s) => s.status === 'published')
    );
    assert.ok(recs.some((r) => r.targetStep === 'N3' && r.reasonRule.includes('0 điểm')));
  });

  // Case 5: Drafts do NOT appear in student published filter & pre-publish blocks incomplete drafts
  await runCase('CA-05: Ban nhap/cho duyet khong vao cong hoc sinh & chan phat hanh khi thieu truong', () => {
    const publishedPractice = INITIAL_PRACTICE_SCENARIOS.filter((s) => s.status === 'published');
    assert.ok(!publishedPractice.some((s) => s.code === 'TH-11'));
    assert.ok(!publishedPractice.some((s) => s.code === 'TH-12'));

    const th12Draft = INITIAL_PRACTICE_SCENARIOS.find((s) => s.code === 'TH-12')!;
    const check = validatePrePublish(th12Draft);
    assert.equal(check.valid, false);
    assert.ok(check.missingFields.length >= 4);
  });

  // Case 6: Malicious / invalid JSON rejected safely; valid JSON always forced to draft
  await runCase('CA-06: Chan JSON loi, thieu truong, chua ma nhung XSS/SVG va ep ve trang thai nhap', () => {
    const badXss = JSON.stringify({
      id: 'sc_evil',
      code: 'TH-99',
      title: '<script>alert(1)</script> Nguy hiem',
      hazardType: 'giao_lo_khuat',
      level: 'co_ban',
      contextSummary: 'Boi canh co ma doc nhung vao tieu de',
      n3ActionOptions: [
        { id: 'a', text: 'A' },
        { id: 'b', text: 'B' },
      ],
      n3CorrectActionId: 'b',
    });
    const resXss = validateAndSanitizeImportedJson(badXss, [], []);
    assert.equal(resXss.ok, false);
    assert.ok(resXss.errors[0].includes('không an toàn'));

    const selfPublishedJson = JSON.stringify({
      id: 'sc_th13_safe',
      code: 'TH-13',
      title: 'Tinh huong gia dinh nhap tu JSON',
      hazardType: 'giao_lo_khuat',
      level: 'co_ban',
      contextSummary: 'Boi canh gia dinh hop le cho kiem thu nhap JSON.',
      status: 'published',
      approvedBy: 'HackerSelfApproved',
      n3ActionOptions: [
        { id: 'a', text: 'Tang toc', safetyLevel: 'dangerous' },
        { id: 'b', text: 'Giam toc quan sat', safetyLevel: 'safe' },
      ],
      n3CorrectActionId: 'b',
    });
    const resValid = validateAndSanitizeImportedJson(selfPublishedJson, ['sc_th01'], ['TH-01']);
    assert.equal(resValid.ok, true);
    assert.equal(resValid.scenario?.status, 'draft');
    assert.equal(resValid.scenario?.approverName, '');
  });

  // Case 7: Static source audit: zero Gemini/AI SDK imports, zero fetch/API key calls, zero GPS geolocation
  await runCase('CA-07: Kiem tra ma nguon khong goi AI SDK, khong xin GPS, khong chua khoa bi mat', () => {
    const srcDir = path.resolve(process.cwd(), 'src');
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) files.push(full);
      }
    };
    walk(srcDir);
    assert.ok(files.length > 10);
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      assert.ok(!content.includes('@google/genai'), `Found @google/genai import in ${file}`);
      assert.ok(!content.includes('GoogleGenAI'), `Found GoogleGenAI reference in ${file}`);
      assert.ok(!content.includes('navigator.geolocation'), `Found GPS request in ${file}`);
      assert.ok(!content.includes('GEMINI_API_KEY'), `Found GEMINI_API_KEY in ${file}`);
    }
  });

  // Case 8 & 9: 24-cell scoring math (all 2 => 100/100; all 1 => 50/100; missing/pending => no scaled score)
  await runCase('CA-08 & CA-09: Quy doi 24 o (48 diem -> 100, 24 diem -> 50) va phan biet bo trong 0 voi thieu/cho cham', () => {
    const setA = INITIAL_ASSESSMENT_SCENARIOS.filter((s) => s.pool === 'assessment_A');
    const makeAll = (val: 0 | 1 | 2): AssessmentScore[] =>
      setA.map((sc) => ({
        id: `s_${sc.id}_${val}`,
        attemptId: `a_${sc.id}`,
        learnerAliasId: 'HS-TEST',
        scenarioId: sc.id,
        scenarioCode: sc.code,
        contentVersion: 1,
        mode: 'assessment',
        assessmentTimepoint: 'T0',
        assessmentSetId: 'A',
        cells: {
          nhanDien: { kind: 'scored', value: val, source: 'teacher', updatedAt: '2026-03-18' },
          duDoan: { kind: 'scored', value: val, source: 'teacher', updatedAt: '2026-03-18' },
          luaChon: { kind: 'scored', value: val, source: 'teacher', updatedAt: '2026-03-18' },
          giaiThich: { kind: 'scored', value: val, source: 'teacher', updatedAt: '2026-03-18' },
        },
        flaggedForSecondGrading: false,
        updatedAt: '2026-03-18',
      }));

    const perfect = computeAssessmentSummary('HS-TEST', 'T0', makeAll(2));
    assert.equal(perfect.totalPoints, 48);
    assert.equal(perfect.scaledScore100, 100);
    assert.equal(perfect.level2RatePercent, 100);

    const half = computeAssessmentSummary('HS-TEST', 'T0', makeAll(1));
    assert.equal(half.totalPoints, 24);
    assert.equal(half.scaledScore100, 50);
    assert.equal(half.level2RatePercent, 0);

    // One cell missing -> scaledScore100 MUST be null, missingCellCount = 1, validCellCount = 23
    const withMissing = makeAll(2);
    withMissing[5].cells.giaiThich = { kind: 'missing', reason: 'Loi tai bai' };
    const missingSummary = computeAssessmentSummary('HS-TEST', 'T0', withMissing);
    assert.equal(missingSummary.scaledScore100, null);
    assert.equal(missingSummary.totalPoints, null);
    assert.equal(missingSummary.validCellCount, 23);
    assert.equal(missingSummary.missingCellCount, 1);

    // Zero denominator -> level2RatePercent MUST be null ("Chưa đủ dữ liệu")
    const emptySummary = computeAssessmentSummary('HS-TEST', 'T0', []);
    assert.equal(emptySummary.level2RatePercent, null);
    assert.equal(emptySummary.missingCellCount, 24);
  });

  // Case 10: Stable A->B or B->A assignment & T2 = C
  await runCase('CA-10: Phan cong A/B on dinh theo ma nguoi hoc va T2 luon dung bo C', () => {
    const a1 = buildStableAssignment('HS-DEMO-01');
    const a2 = buildStableAssignment('HS-DEMO-01');
    assert.equal(a1.orderPair, a2.orderPair);
    assert.equal(a1.t0Set, a2.t0Set);
    assert.equal(a1.t1Set, a2.t1Set);
    assert.notEqual(a1.t0Set, a1.t1Set);
    assert.equal(a1.t2Set, 'C');
  });

  // Case 13: Paired progress matches exact IDs & excludes incomplete pairs with reasons + CSV formula escaping
  await runCase('CA-13: Bao cao ghep cap dung ma, loai cap thieu va chong CSV formula injection', () => {
    const fx = buildLabeledTestFixture();
    const pairT1T0 = computePairedProgress(['HS-DEMO-01', 'HS-DEMO-02'], 'T0', 'T1', fx.scores);
    assert.equal(pairT1T0.matchedPairs.length, 2);
    assert.equal(pairT1T0.excludedPairs.length, 0);

    // HS-DEMO-02 has 1 pending cell in T2 -> MUST be excluded from T2-T1!
    const pairT2T1 = computePairedProgress(['HS-DEMO-01', 'HS-DEMO-02'], 'T1', 'T2', fx.scores);
    assert.equal(pairT2T1.matchedPairs.length, 1);
    assert.equal(pairT2T1.matchedPairs[0].learnerAliasId, 'HS-DEMO-01');
    assert.equal(pairT2T1.excludedPairs.length, 1);
    assert.equal(pairT2T1.excludedPairs[0].learnerAliasId, 'HS-DEMO-02');

    // CSV formula injection neutralization
    assert.equal(escapeCsvCell('=SUM(A1:A5)'), `"'=SUM(A1:A5)"`);
    assert.equal(escapeCsvCell('+cmd|"/C calc"!A0'), `"'+cmd|""/C calc""!A0"`);
    assert.equal(escapeCsvCell('-1+1'), `"'-1+1"`);
    assert.equal(escapeCsvCell('@IMPORT'), `"'@IMPORT"`);
  });

  // Case 12 & 14: Published-only offline pack & shared-device session ending scope
  await runCase('CA-12 & CA-14: Goi ngoai tuyen chi chua bai da phat hanh & ket thuc phien xoa dung pham vi', async () => {
    const repo = new LocalDemoRepository();
    const snap = createInitialSnapshot();
    const packMeta = await repo.savePublishedOfflinePack(snap.scenarios);
    // Must exclude TH-11 (pending_review) and TH-12 (draft)!
    assert.ok(!packMeta.scenarioIds.includes('sc_th11'));
    assert.ok(!packMeta.scenarioIds.includes('sc_th12'));
    assert.ok(packMeta.scenarioIds.includes('sc_th01'));

    // Add 1 in-progress draft + 1 submitted attempt -> endStudentSession clears ONLY in-progress draft!
    snap.attempts.push(
      {
        id: 'draft_1',
        learnerAliasId: 'HS-DEMO-01',
        scenarioId: 'sc_th01',
        scenarioCode: 'TH-01',
        contentVersion: 1,
        mode: 'practice',
        attemptNumber: 1,
        isFirstAttempt: true,
        status: 'in_progress',
        currentStep: 2,
        answers: {
          n1SelectedZoneIds: [],
          n2SelectedCueIds: [],
          n2EvidenceNote: '',
          n3PredictionOptionId: '',
          n3ActionOptionId: '',
          n3ActionOptionOrder: [],
          n3ConditionNote: '',
          n4OwnWordsReflection: '',
          n5VariantOptionId: '',
        },
        startedAt: '2026-03-18',
        updatedAt: '2026-03-18',
        locked: false,
      },
      {
        id: 'submitted_1',
        learnerAliasId: 'HS-DEMO-01',
        scenarioId: 'sc_th02',
        scenarioCode: 'TH-02',
        contentVersion: 1,
        mode: 'practice',
        attemptNumber: 1,
        isFirstAttempt: true,
        status: 'submitted',
        currentStep: 5,
        answers: {
          n1SelectedZoneIds: [],
          n2SelectedCueIds: [],
          n2EvidenceNote: '',
          n3PredictionOptionId: '',
          n3ActionOptionId: '',
          n3ActionOptionOrder: [],
          n3ConditionNote: '',
          n4OwnWordsReflection: '',
          n5VariantOptionId: '',
        },
        startedAt: '2026-03-18',
        updatedAt: '2026-03-18',
        submittedAt: '2026-03-18',
        locked: true,
      }
    );
    const afterEnd = await repo.endStudentSession(snap);
    assert.equal(afterEnd.attempts.some((a) => a.id === 'draft_1'), false);
    assert.equal(afterEnd.attempts.some((a) => a.id === 'submitted_1'), true);
    assert.equal(afterEnd.settings.previewRole, 'student');
  });

  console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
