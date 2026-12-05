import { v4 as uuidv4 } from 'uuid';
import { db, parseJsonField } from '../db/client.js';
import { eventPipeline } from './eventPipeline.js';
import type {
  ContributingFactor,
  RiskInputs,
  RiskLevel,
  RiskTrend,
  UnifiedRiskSnapshot,
} from '../types/index.js';

const WEIGHTS: Record<keyof RiskInputs, { label: string; weight: number }> = {
  messageRisk: { label: 'Message Risk', weight: 0.22 },
  deepfakeRisk: { label: 'Deepfake Risk', weight: 0.18 },
  psychologicalManipulationRisk: { label: 'Psychological Manipulation Risk', weight: 0.18 },
  voiceRisk: { label: 'Voice Risk', weight: 0.16 },
  financialRisk: { label: 'Financial Risk', weight: 0.16 },
  identityRisk: { label: 'Identity Risk', weight: 0.10 },
};

export function classifyRiskLevel(score: number): RiskLevel {
  if (score >= 82) return 'CRITICAL';
  if (score >= 62) return 'HIGH';
  if (score >= 38) return 'ELEVATED';
  if (score >= 18) return 'LOW';
  return 'SAFE';
}

export function clampScore(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function calculateUnifiedScore(
  inputs: RiskInputs,
  previousSnapshot?: UnifiedRiskSnapshot | null
): {
  overallScamRiskScore: number;
  trustScore: number;
  riskLevel: RiskLevel;
  riskTrend: RiskTrend;
  scoreDelta: number;
  contributingFactors: ContributingFactor[];
  scoreChangeExplanation: string;
} {
  const sanitized: RiskInputs = {
    messageRisk: clampScore(inputs.messageRisk),
    identityRisk: clampScore(inputs.identityRisk),
    voiceRisk: clampScore(inputs.voiceRisk),
    deepfakeRisk: clampScore(inputs.deepfakeRisk),
    psychologicalManipulationRisk: clampScore(inputs.psychologicalManipulationRisk),
    financialRisk: clampScore(inputs.financialRisk),
  };

  let weightedSum = 0;
  for (const key of Object.keys(WEIGHTS) as (keyof RiskInputs)[]) {
    weightedSum += sanitized[key] * WEIGHTS[key].weight;
  }

  // Compounding risk amplifier when multiple high-severity vectors co-occur
  const severeVectors = (Object.values(sanitized) as number[]).filter((v) => v >= 75).length;
  const amplifier = severeVectors >= 3 ? 8 : severeVectors === 2 ? 4 : 0;
  const overallScamRiskScore = clampScore(weightedSum + amplifier);
  const trustScore = clampScore(100 - overallScamRiskScore);
  const riskLevel = classifyRiskLevel(overallScamRiskScore);

  const prevScore = previousSnapshot ? previousSnapshot.overallScamRiskScore : overallScamRiskScore;
  const scoreDelta = Math.round(overallScamRiskScore - prevScore);
  const riskTrend: RiskTrend =
    scoreDelta >= 3 ? 'RISING' : scoreDelta <= -3 ? 'DECLINING' : 'STABLE';

  const reasonMap: Record<keyof RiskInputs, string> = {
    messageRisk:
      sanitized.messageRisk >= 70
        ? 'Active phishing indicators, spoofed URLs, or coercion language across messaging channels.'
        : 'Moderate or low suspicious messaging telemetry.',
    deepfakeRisk:
      sanitized.deepfakeRisk >= 70
        ? 'Acoustic vocoder artifacts and synthetic pitch uniformity signal AI voice cloning.'
        : 'Minimal synthetic media or deepfake signatures observed.',
    psychologicalManipulationRisk:
      sanitized.psychologicalManipulationRisk >= 70
        ? 'High urgency, fear induction, secrecy demands, or authority impersonation.'
        : 'Low emotional coercion or social engineering pressure.',
    voiceRisk:
      sanitized.voiceRisk >= 70
        ? 'Inbound voice transcripts match high-risk vishing or emergency ransom scripts.'
        : 'Voice channel activity within normal conversational patterns.',
    financialRisk:
      sanitized.financialRisk >= 70
        ? 'Irreversible payment rails (UPI PIN, wire, crypto, gift cards) directly targeted.'
        : 'No immediate unauthorized payment extraction trigger detected.',
    identityRisk:
      sanitized.identityRisk >= 70
        ? 'Direct harvesting of Aadhaar, PAN, SSN, OTPs, or banking credentials.'
        : 'Personal identity exposure remains contained.',
  };

  const contributingFactors: ContributingFactor[] = (Object.keys(WEIGHTS) as (keyof RiskInputs)[])
    .map((key) => {
      const prevVal = previousSnapshot?.inputs?.[key] ?? sanitized[key];
      const diff = sanitized[key] - prevVal;
      return {
        key,
        label: WEIGHTS[key].label,
        score: sanitized[key],
        weight: WEIGHTS[key].weight,
        weightedContribution: +(sanitized[key] * WEIGHTS[key].weight).toFixed(1),
        impactDirection: (diff > 2 ? 'UP' : diff < -2 ? 'DOWN' : 'NEUTRAL') as
          | 'UP'
          | 'DOWN'
          | 'NEUTRAL',
        reason: reasonMap[key],
      };
    })
    .sort((a, b) => b.weightedContribution - a.weightedContribution);

  const topDrivers = contributingFactors
    .slice(0, 2)
    .map((f) => `${f.label} (${f.score}/100)`)
    .join(' and ');

  let scoreChangeExplanation: string;
  if (!previousSnapshot) {
    scoreChangeExplanation = `Baseline risk score initialized at ${overallScamRiskScore}/100, primarily driven by ${topDrivers}.`;
  } else if (scoreDelta > 0) {
    const risen = contributingFactors
      .filter((f) => f.impactDirection === 'UP')
      .map((f) => `${f.label} (+${Math.round(f.score - (previousSnapshot.inputs[f.key] ?? 0))})`)
      .slice(0, 3);
    scoreChangeExplanation = `Overall risk increased by +${scoreDelta} pts (to ${overallScamRiskScore}/100)${
      risen.length ? ` driven by spikes in ${risen.join(', ')}` : ` led by ${topDrivers}`
    }.`;
  } else if (scoreDelta < 0) {
    scoreChangeExplanation = `Overall risk decreased by ${Math.abs(scoreDelta)} pts (to ${overallScamRiskScore}/100) following threat mitigation and alert containment.`;
  } else {
    scoreChangeExplanation = `Risk score held steady at ${overallScamRiskScore}/100; primary risk concentration remains ${topDrivers}.`;
  }

  return {
    overallScamRiskScore,
    trustScore,
    riskLevel,
    riskTrend,
    scoreDelta,
    contributingFactors,
    scoreChangeExplanation,
  };
}

export async function getLatestRiskSnapshot(userId: string): Promise<UnifiedRiskSnapshot | null> {
  const res = await db.query<{
    id: string;
    user_id: string;
    overall_scam_risk_score: number;
    trust_score: number;
    risk_level: RiskLevel;
    risk_trend: RiskTrend;
    score_delta: number;
    ai_confidence: number;
    potential_financial_loss: number;
    inputs: unknown;
    contributing_factors: unknown;
    score_change_explanation: string;
    trigger_source: string;
    created_at: string | Date;
  }>(
    `SELECT * FROM risk_snapshots WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );

  const r = res.rows[0];
  if (!r) return null;

  return {
    id: r.id,
    userId: r.user_id,
    overallScamRiskScore: Number(r.overall_scam_risk_score),
    trustScore: Number(r.trust_score),
    riskLevel: r.risk_level,
    riskTrend: r.risk_trend,
    scoreDelta: Number(r.score_delta),
    aiConfidence: Number(r.ai_confidence),
    potentialFinancialLoss: Number(r.potential_financial_loss),
    inputs: parseJsonField<RiskInputs>(r.inputs, {
      messageRisk: 0,
      identityRisk: 0,
      voiceRisk: 0,
      deepfakeRisk: 0,
      psychologicalManipulationRisk: 0,
      financialRisk: 0,
    }),
    contributingFactors: parseJsonField<ContributingFactor[]>(r.contributing_factors, []),
    scoreChangeExplanation: r.score_change_explanation,
    triggerSource: r.trigger_source,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export async function getRiskHistory(userId: string, limit = 20): Promise<UnifiedRiskSnapshot[]> {
  const res = await db.query<{
    id: string;
    user_id: string;
    overall_scam_risk_score: number;
    trust_score: number;
    risk_level: RiskLevel;
    risk_trend: RiskTrend;
    score_delta: number;
    ai_confidence: number;
    potential_financial_loss: number;
    inputs: unknown;
    contributing_factors: unknown;
    score_change_explanation: string;
    trigger_source: string;
    created_at: string | Date;
  }>(
    `SELECT * FROM risk_snapshots WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2`,
    [userId, limit]
  );

  return res.rows
    .map((r) => ({
      id: r.id,
      userId: r.user_id,
      overallScamRiskScore: Number(r.overall_scam_risk_score),
      trustScore: Number(r.trust_score),
      riskLevel: r.risk_level,
      riskTrend: r.risk_trend,
      scoreDelta: Number(r.score_delta),
      aiConfidence: Number(r.ai_confidence),
      potentialFinancialLoss: Number(r.potential_financial_loss),
      inputs: parseJsonField<RiskInputs>(r.inputs, {
        messageRisk: 0,
        identityRisk: 0,
        voiceRisk: 0,
        deepfakeRisk: 0,
        psychologicalManipulationRisk: 0,
        financialRisk: 0,
      }),
      contributingFactors: parseJsonField<ContributingFactor[]>(r.contributing_factors, []),
      scoreChangeExplanation: r.score_change_explanation,
      triggerSource: r.trigger_source,
      createdAt: new Date(r.created_at).toISOString(),
    }))
    .reverse();
}

export async function computeAndStoreRiskSnapshot(params: {
  userId: string;
  partialInputs?: Partial<RiskInputs>;
  potentialFinancialLossDelta?: number;
  aiConfidence?: number;
  triggerSource: string;
  exactReset?: boolean;
}): Promise<UnifiedRiskSnapshot> {
  const prev = params.exactReset ? null : await getLatestRiskSnapshot(params.userId);
  const baseInputs: RiskInputs = prev?.inputs ?? {
    messageRisk: params.exactReset ? 0 : 25,
    identityRisk: params.exactReset ? 0 : 20,
    voiceRisk: params.exactReset ? 0 : 15,
    deepfakeRisk: params.exactReset ? 0 : 10,
    psychologicalManipulationRisk: params.exactReset ? 0 : 22,
    financialRisk: params.exactReset ? 0 : 18,
  };

  // Blend incoming signals smoothly while prioritizing acute spikes
  const blend = (prevVal: number, nextVal?: number) => {
    if (nextVal === undefined) return prevVal;
    if (params.exactReset) return clampScore(nextVal);
    return nextVal >= prevVal
      ? clampScore(prevVal * 0.35 + nextVal * 0.65)
      : clampScore(prevVal * 0.65 + nextVal * 0.35);
  };

  const mergedInputs: RiskInputs = {
    messageRisk: blend(baseInputs.messageRisk, params.partialInputs?.messageRisk),
    identityRisk: blend(baseInputs.identityRisk, params.partialInputs?.identityRisk),
    voiceRisk: blend(baseInputs.voiceRisk, params.partialInputs?.voiceRisk),
    deepfakeRisk: blend(baseInputs.deepfakeRisk, params.partialInputs?.deepfakeRisk),
    psychologicalManipulationRisk: blend(
      baseInputs.psychologicalManipulationRisk,
      params.partialInputs?.psychologicalManipulationRisk
    ),
    financialRisk: blend(baseInputs.financialRisk, params.partialInputs?.financialRisk),
  };

  const computed = calculateUnifiedScore(mergedInputs, prev);
  const potentialFinancialLoss = params.exactReset
    ? 0
    : Math.max(
        0,
        Math.round((prev?.potentialFinancialLoss ?? 500) + (params.potentialFinancialLossDelta ?? 0))
      );
  const aiConfidence = clampScore(params.aiConfidence ?? prev?.aiConfidence ?? 96);

  const snapshot: UnifiedRiskSnapshot = {
    id: `risk-${uuidv4().slice(0, 12)}`,
    userId: params.userId,
    ...computed,
    aiConfidence,
    potentialFinancialLoss,
    inputs: mergedInputs,
    triggerSource: params.triggerSource,
    createdAt: new Date().toISOString(),
  };

  await db.query(
    `INSERT INTO risk_snapshots (
      id, user_id, overall_scam_risk_score, trust_score, risk_level, risk_trend,
      score_delta, ai_confidence, potential_financial_loss, inputs,
      contributing_factors, score_change_explanation, trigger_source, created_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11::jsonb,$12,$13,$14)`,
    [
      snapshot.id,
      snapshot.userId,
      snapshot.overallScamRiskScore,
      snapshot.trustScore,
      snapshot.riskLevel,
      snapshot.riskTrend,
      snapshot.scoreDelta,
      snapshot.aiConfidence,
      snapshot.potentialFinancialLoss,
      JSON.stringify(snapshot.inputs),
      JSON.stringify(snapshot.contributingFactors),
      snapshot.scoreChangeExplanation,
      snapshot.triggerSource,
      snapshot.createdAt,
    ]
  );

  await eventPipeline.emitEvent({
    userId: params.userId,
    type: 'RISK_CALCULATION_EVENT',
    title: `Unified Risk Score ${snapshot.scoreDelta >= 0 ? 'Updated' : 'Reduced'} -> ${snapshot.overallScamRiskScore}/100`,
    description: snapshot.scoreChangeExplanation,
    severity:
      snapshot.riskLevel === 'CRITICAL'
        ? 'CRITICAL'
        : snapshot.riskLevel === 'HIGH'
          ? 'HIGH'
          : snapshot.riskLevel === 'ELEVATED'
            ? 'MEDIUM'
            : 'LOW',
    channel: 'SYSTEM',
    riskDelta: snapshot.scoreDelta,
    metadata: {
      snapshotId: snapshot.id,
      riskLevel: snapshot.riskLevel,
      trustScore: snapshot.trustScore,
      triggerSource: snapshot.triggerSource,
    },
  });

  return snapshot;
}
