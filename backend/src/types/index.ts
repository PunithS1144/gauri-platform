export type ChannelType =
  | 'SMS'
  | 'WhatsApp'
  | 'Email'
  | 'Voice Call'
  | 'Deepfake Voice Call'
  | 'Image'
  | 'Screenshot';

export type UserPersona =
  | 'Elderly Parent'
  | 'Student'
  | 'Job Seeker'
  | 'First-Time Smartphone User'
  | 'Non-Technical User'
  | 'Security Analyst';

export type RiskLevel = 'CRITICAL' | 'HIGH' | 'ELEVATED' | 'LOW' | 'SAFE';
export type RiskTrend = 'RISING' | 'STABLE' | 'DECLINING';

export type EventType =
  | 'SCAN_EVENT'
  | 'VOICE_ANALYSIS_EVENT'
  | 'THREAT_DETECTION_EVENT'
  | 'RISK_CALCULATION_EVENT'
  | 'ALERT_EVENT'
  | 'COPILOT_EVENT'
  | 'MODEL_FAILOVER_EVENT'
  | 'SMS_DELIVERY_EVENT'
  | 'EMAIL_DELIVERY_EVENT'
  | 'INVESTIGATION_EVENT';

export type SmsProviderId = 'twilio' | 'msg91' | 'fast2sms';
export type EmailProviderId = 'sendgrid' | 'gmail_smtp' | 'outlook_smtp';

export interface ScamPersonalityProfile {
  urgencyTactics: number;
  fearTactics: number;
  authorityImpersonation: number;
  trustBuildingTactics: number;
  socialEngineeringSignals: string[];
  manipulationSummary: string;
}

export interface ExplainableAI {
  confidence: number;
  whyFlagged: string;
  howScamWorks?: string;
  whatVictimShouldDoNext?: string;
  signalsIncreasingRisk: { signal: string; impactPoints: number; description: string }[];
  evidenceSources: string[];
  detectedRiskIndicators: string[];
  reasoningPanel: string[];
  humanFriendlyExplanation: string;
}

export interface SmsDeliveryRecord {
  id: string;
  userId: string;
  alertId?: string | null;
  recipient: string;
  message: string;
  provider: SmsProviderId;
  providerLabel: string;
  failoverTrace: string[];
  queueStatus: 'QUEUED' | 'DISPATCHED';
  status: 'DELIVERED' | 'FAILED';
  deliveredStatus: string;
  timestamp: string;
}

export interface EmailDeliveryRecord {
  id: string;
  userId: string;
  alertId?: string | null;
  recipient: string;
  subject: string;
  provider: EmailProviderId;
  providerLabel: string;
  failoverTrace: string[];
  deliveryStatus: 'DELIVERED' | 'QUEUED' | 'FAILED';
  timestamp: string;
}

export interface InvestigationRecord {
  id: string;
  userId: string;
  alertId: string;
  title: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'MITIGATED';
  mitigationStatus: string;
  responseTimeline: { step: string; status: 'DONE' | 'PENDING'; timestamp: string; detail: string }[];
  createdAt: string;
}

export type AIProviderId = 'gemini' | 'gpt' | 'claude' | 'opensource';
export type SupportedLanguage = 'en' | 'hi' | 'kn' | 'te' | 'ta';

export interface AlertContacts {
  primaryPhone: string;
  secondaryPhone: string;
  primaryEmail: string;
  secondaryEmail: string;
  emergencyContact: string;
  familyContact: string;
}

export interface VoiceGuardianResponse {
  utterance: string;
  language: SupportedLanguage;
  confidenceScore: number;
  scamRisk: number;
  threatType: string;
  recommendedAction: string;
  emergencyTriggered: boolean;
  emergencyWarning: string | null;
  signals: {
    urgency: number;
    fear: number;
    pressure: number;
    authorityImpersonation: number;
    manipulationSignals: number;
    deepfakeIndicators: number;
  };
  detectedIndicators: string[];
  spokenReply: string;
  simpleStepByStep: string[];
  providerUsed: AIProviderId;
  modelName: string;
  failoverTrace: string[];
}

export interface AIProviderStatus {
  id: AIProviderId;
  name: string;
  model: string;
  role: 'Primary' | 'Fallback 1' | 'Fallback 2' | 'Fallback 3';
  configured: boolean;
  simulatedOutage: boolean;
  healthy: boolean;
  lastLatencyMs: number | null;
  lastError: string | null;
  requestsServed: number;
}

export interface RiskInputs {
  messageRisk: number;
  identityRisk: number;
  voiceRisk: number;
  deepfakeRisk: number;
  psychologicalManipulationRisk: number;
  financialRisk: number;
}

export interface ContributingFactor {
  key: keyof RiskInputs;
  label: string;
  score: number;
  weight: number;
  weightedContribution: number;
  impactDirection: 'UP' | 'DOWN' | 'NEUTRAL';
  reason: string;
}

export interface UnifiedRiskSnapshot {
  id: string;
  userId: string;
  overallScamRiskScore: number;
  trustScore: number;
  riskLevel: RiskLevel;
  riskTrend: RiskTrend;
  scoreDelta: number;
  aiConfidence: number;
  potentialFinancialLoss: number;
  inputs: RiskInputs;
  contributingFactors: ContributingFactor[];
  scoreChangeExplanation: string;
  triggerSource: string;
  createdAt: string;
}

export interface FourQuestionsAnswer {
  isThisAScam: string;
  whyDangerous: string;
  whatHappensIfTrusted: string;
  recommendedAction: string[];
}

export interface ScanRecord {
  id: string;
  userId: string;
  channel: ChannelType;
  content: string;
  fileName?: string | null;
  scamProbability: number;
  threatCategory: string;
  urgencyScore: number;
  fearScore: number;
  pressureScore: number;
  manipulationScore: number;
  financialRisk: number;
  identityRisk: number;
  riskScore: number;
  riskLevel: RiskLevel;
  threatExplanation: string;
  simpleSummary: string;
  fourQuestions: FourQuestionsAnswer;
  explainableAI?: ExplainableAI;
  indicators: string[];
  estimatedLossUsd: number;
  aiConfidence: number;
  providerUsed: AIProviderId;
  modelName: string;
  failoverTrace: string[];
  latencyMs: number;
  createdAt: string;
}

export interface VoiceAnalysisRecord {
  id: string;
  userId: string;
  sourceType: 'LIVE_RECORDING' | 'UPLOADED_AUDIO' | 'DEMO_SAMPLE';
  fileName: string;
  durationSec: number;
  transcript: string;
  emotion: string;
  fearDetection: number;
  urgencyDetection: number;
  pressureTactics: number;
  deepfakeProbability: number;
  voiceAuthenticity: number;
  scamProbability: number;
  voiceRiskScore: number;
  voiceTrustScore: number;
  riskLevel: RiskLevel;
  acousticMarkers: {
    spectralFlatness: number;
    pitchJitterMs: number;
    harmonicToNoiseDb: number;
    cadenceUniformity: number;
    backgroundSpoofArtifact: number;
  };
  fourQuestions: FourQuestionsAnswer;
  explainableAI?: ExplainableAI;
  investigationReport: string;
  providerUsed: AIProviderId;
  modelName: string;
  failoverTrace: string[];
  createdAt: string;
}

export interface PipelineEvent {
  id: string;
  userId: string;
  type: EventType;
  title: string;
  description: string;
  severity: 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  channel?: ChannelType | 'SYSTEM';
  riskDelta?: number;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface AlertItem {
  id: string;
  userId: string;
  title: string;
  description: string;
  channel: ChannelType;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'OPEN' | 'ACKNOWLEDGED' | 'BLOCKED' | 'RESOLVED';
  riskScore: number;
  estimatedLossUsd: number;
  recommendedAction: string;
  sourceId?: string | null;
  createdAt: string;
}

export interface CopilotMessage {
  id: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  structuredCard?: {
    verdict?: string;
    riskScore?: number;
    whyRisky?: string[];
    nextSteps?: string[];
    reportId?: string;
  } | null;
  providerUsed?: AIProviderId;
  modelName?: string;
  createdAt: string;
}

export interface RiskTwinProfile {
  id: string;
  userId: string;
  persona: UserPersona;
  vulnerabilityScore: number;
  resilienceScore: number;
  topVulnerableChannels: { channel: ChannelType; exposure: number; reason: string }[];
  protectiveControls: { id: string; label: string; enabled: boolean; riskReduction: number }[];
  simulatedSavingsUsd: number;
  updatedAt: string;
}

export interface DatasetSample {
  id: string;
  title: string;
  channel: ChannelType;
  category: string;
  targetGroup: UserPersona;
  severity: 'MEDIUM' | 'HIGH' | 'CRITICAL';
  sampleText: string;
  indicators: string[];
  avgFinancialLossUsd: number;
  prevalenceTrend: string;
  detectionRate: number;
}

export interface InvestigationReport {
  id: string;
  userId: string;
  title: string;
  reportType: 'SCAM_INCIDENT' | 'VOICE_FORENSICS' | 'FAMILY_SHIELD_BRIEF' | 'COPILOT_DOSSIER';
  riskScore: number;
  riskLevel: RiskLevel;
  summary: string;
  markdownBody: string;
  recommendations: string[];
  createdAt: string;
}
