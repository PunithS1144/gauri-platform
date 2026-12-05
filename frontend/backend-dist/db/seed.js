import bcrypt from 'bcryptjs';
import { db } from './client.js';
export const DEMO_USERS = [
    {
        id: 'user-elderly-01',
        email: 'meera.sharma@gauri.ai',
        name: 'Meera Sharma',
        persona: 'Elderly Parent',
        guardianEmail: 'arjun.sharma@gauri.ai',
    },
    {
        id: 'user-student-02',
        email: 'rohan.verma@gauri.ai',
        name: 'Rohan Verma',
        persona: 'Student',
        guardianEmail: 'family.verma@gauri.ai',
    },
    {
        id: 'user-jobseeker-03',
        email: 'ananya.iyer@gauri.ai',
        name: 'Ananya Iyer',
        persona: 'Job Seeker',
        guardianEmail: 'kavita.iyer@gauri.ai',
    },
    {
        id: 'user-analyst-04',
        email: 'demo@gauri.ai',
        name: 'Vikram Rao (SOC Lead)',
        persona: 'Security Analyst',
        guardianEmail: 'soc@gauri.ai',
    },
];
export const DATASET_SAMPLES = [
    {
        id: 'ds-sms-kyc',
        title: 'Urgent Bank KYC & Account Freeze SMS',
        channel: 'SMS',
        category: 'Financial Phishing / Banking Impersonation',
        targetGroup: 'Elderly Parent',
        severity: 'CRITICAL',
        sampleText: 'ALERT: Your HDFC NetBanking & Debit Card will be SUSPENDED in 2 hours due to incomplete PAN/KYC update. Click http://hdfc-kyc-verify-now.top/update immediately to avoid Rs. 45,000 penalty.',
        indicators: ['2-hour countdown urgency', 'Lookalike .top phishing domain', 'Penalty threat', 'Fake KYC mandate'],
        avgFinancialLossUsd: 1850,
        prevalenceTrend: '+42% (30d)',
        detectionRate: 99.4,
    },
    {
        id: 'ds-wa-parcel',
        title: 'WhatsApp Customs / FedEx Parcel Arrest Threat',
        channel: 'WhatsApp',
        category: 'Digital Arrest / Authority Extortion',
        targetGroup: 'Non-Technical User',
        severity: 'CRITICAL',
        sampleText: 'Hello, this is Officer R. Deshmukh from Narcotics & Customs Cyber Cell. A parcel in your Aadhaar name containing illegal passports was seized. Join our WhatsApp video verification NOW or an arrest warrant will be issued within 30 minutes.',
        indicators: ['Fake law enforcement', 'Digital arrest coercion', '30-minute threat', 'Video call isolation tactic'],
        avgFinancialLossUsd: 4200,
        prevalenceTrend: '+68% (30d)',
        detectionRate: 99.7,
    },
    {
        id: 'ds-email-job',
        title: 'Remote Internship / Upfront Equipment Check Scam',
        channel: 'Email',
        category: 'Employment & Advance-Fee Fraud',
        targetGroup: 'Job Seeker',
        severity: 'HIGH',
        sampleText: 'Congratulations! You are selected for the Remote Junior Product Analyst role ($42/hr) at Stripe-Global Careers. To dispatch your MacBook Pro workstation today, please deposit a refundable $195 onboarding security fee via Zelle/UPI within 4 hours.',
        indicators: ['Too-good-to-be-true pay', 'Upfront equipment fee', 'No live interview', 'Free webmail / spoofed domain'],
        avgFinancialLossUsd: 640,
        prevalenceTrend: '+31% (30d)',
        detectionRate: 98.2,
    },
    {
        id: 'ds-voice-grandchild',
        title: 'AI Voice-Cloned Relative Emergency Ransom',
        channel: 'Deepfake Voice Call',
        category: 'Generative AI Voice Cloning / Family Emergency',
        targetGroup: 'Elderly Parent',
        severity: 'CRITICAL',
        sampleText: 'Grandma please help me! I got into a terrible car crash near the highway and the police are holding my phone. Please don’t tell Mom, just wire $2,400 right now to my lawyer’s instant account before they lock me up!',
        indicators: ['Cloned family voice pitch artifacts', 'Secrecy instruction ("don\'t tell Mom")', 'Extreme panic & crying', 'Instant irreversible transfer'],
        avgFinancialLossUsd: 3900,
        prevalenceTrend: '+114% (30d)',
        detectionRate: 97.9,
    },
    {
        id: 'ds-img-upi',
        title: 'Fake Payment Screenshot / QR "Receive Money" Trap',
        channel: 'Screenshot',
        category: 'Payment Reversal / QR Collect Fraud',
        targetGroup: 'First-Time Smartphone User',
        severity: 'HIGH',
        sampleText: 'Attached screenshot shows Rs 15,000 sent to your account, but pending release. Scan the QR code and enter your UPI PIN to RECEIVE Rs 15,000 immediately.',
        indicators: ['PIN requested to receive money', 'Doctored payment receipt font', 'Marketplace buyer urgency'],
        avgFinancialLossUsd: 520,
        prevalenceTrend: '+27% (30d)',
        detectionRate: 98.8,
    },
    {
        id: 'ds-wa-scholarship',
        title: 'University Tuition & Crypto Doubling Group Invite',
        channel: 'WhatsApp',
        category: 'Student Loan / Investment Ponzi',
        targetGroup: 'Student',
        severity: 'HIGH',
        sampleText: 'Official Campus Grant Alert: Students with .edu emails qualify for a $1,200 instant relief rebate OR 300% guaranteed returns on our AI Trading Bot pool. Limited to first 25 students—submit SSN & bank login.',
        indicators: ['Guaranteed 300% return', 'Requests SSN & bank credentials', 'Artificial scarcity (25 spots)'],
        avgFinancialLossUsd: 980,
        prevalenceTrend: '+39% (30d)',
        detectionRate: 99.1,
    },
    {
        id: 'ds-voice-irs',
        title: 'Automated Tax Authority / Social Security Suspension Call',
        channel: 'Voice Call',
        category: 'Government Impersonation Vishing',
        targetGroup: 'Elderly Parent',
        severity: 'HIGH',
        sampleText: 'This is an urgent compliance call from the Federal Tax Enforcement Division. Your Social Security number has been flagged for tax evasion. Press 1 immediately or pay via Apple Gift Cards to halt asset seizure.',
        indicators: ['Gift card payment demand', 'Government arrest threat', 'Robotic cadence / spoofed caller ID'],
        avgFinancialLossUsd: 2100,
        prevalenceTrend: '+19% (30d)',
        detectionRate: 99.5,
    },
    {
        id: 'ds-img-invoice',
        title: 'Spoofed GeekSquad / Norton Auto-Renewal Invoice Image',
        channel: 'Image',
        category: 'Tech Support Refund Callback Phishing',
        targetGroup: 'Non-Technical User',
        severity: 'HIGH',
        sampleText: 'INVOICE #NR-88412: $499.99 has been auto-debited from your checking account for Norton 360 Enterprise renewal. To cancel and claim refund, call our toll-free helpline +1-888-555-0194 within 24 hours.',
        indicators: ['Fake $499.99 auto-debit shock', 'Callback phone lure for AnyDesk remote access', 'Generic greeting'],
        avgFinancialLossUsd: 1600,
        prevalenceTrend: '+22% (30d)',
        detectionRate: 98.9,
    },
];
export async function seedDatabaseIfEmpty() {
    const existing = await db.query('SELECT COUNT(*)::int AS count FROM users');
    const count = Number(existing.rows[0]?.count ?? 0);
    if (count > 0) {
        return;
    }
    console.log('[DB] Seeding G.A.U.R.I production demo intelligence dataset...');
    const passwordHash = await bcrypt.hash('GauriDemo2026!', 10);
    for (const u of DEMO_USERS) {
        await db.query(`INSERT INTO users (id, email, name, password_hash, persona, guardian_email, simple_mode)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO NOTHING`, [u.id, u.email, u.name, passwordHash, u.persona, u.guardianEmail, u.persona !== 'Security Analyst']);
    }
    for (const ds of DATASET_SAMPLES) {
        await db.query(`INSERT INTO dataset_samples (
        id, title, channel, category, target_group, severity, sample_text,
        indicators, avg_financial_loss_usd, prevalence_trend, detection_rate
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11)
      ON CONFLICT (id) DO NOTHING`, [
            ds.id,
            ds.title,
            ds.channel,
            ds.category,
            ds.targetGroup,
            ds.severity,
            ds.sampleText,
            JSON.stringify(ds.indicators),
            ds.avgFinancialLossUsd,
            ds.prevalenceTrend,
            ds.detectionRate,
        ]);
    }
    const now = Date.now();
    const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();
    // Seed historical scans across channels for rich dashboard charts and initial state
    const seededScans = [
        {
            id: 'scan-seed-1',
            userId: 'user-elderly-01',
            channel: 'SMS',
            content: DATASET_SAMPLES[0].sampleText,
            scamProbability: 96,
            threatCategory: 'Banking KYC Phishing',
            urgencyScore: 94,
            fearScore: 88,
            pressureScore: 91,
            manipulationScore: 89,
            financialRisk: 95,
            identityRisk: 86,
            riskScore: 92,
            riskLevel: 'CRITICAL',
            threatExplanation: 'Uses a 2-hour account freeze threat, an unverified .top lookalike domain, and demands sensitive PAN/KYC details.',
            simpleSummary: 'YES — This is a dangerous fake bank text trying to steal your banking login and money.',
            fourQuestions: {
                isThisAScam: 'Yes (96% certainty). Real banks never threaten account suspension in 2 hours via a .top link.',
                whyDangerous: 'The link opens a lookalike bank page that steals your password, OTPs, and PAN card number.',
                whatHappensIfTrusted: 'Attackers can drain up to $1,850+ from your savings or take unauthorized loans in your name.',
                recommendedAction: [
                    'Do NOT tap the link or reply.',
                    'Delete the SMS and block the sender.',
                    'Call the official number on the back of your bank card if you want peace of mind.',
                ],
            },
            indicators: DATASET_SAMPLES[0].indicators,
            estimatedLossUsd: 1850,
            aiConfidence: 97,
            providerUsed: 'gemini',
            modelName: 'gemini-2.5-flash',
            failoverTrace: ['gemini:success'],
            latencyMs: 312,
            createdAt: hoursAgo(26),
        },
        {
            id: 'scan-seed-2',
            userId: 'user-elderly-01',
            channel: 'WhatsApp',
            content: DATASET_SAMPLES[1].sampleText,
            scamProbability: 98,
            threatCategory: 'Digital Arrest Extortion',
            urgencyScore: 97,
            fearScore: 98,
            pressureScore: 96,
            manipulationScore: 95,
            financialRisk: 94,
            identityRisk: 90,
            riskScore: 96,
            riskLevel: 'CRITICAL',
            threatExplanation: 'Classic "Digital Arrest" coercion impersonating Customs/Cyber Police on WhatsApp to induce panic and extort funds.',
            simpleSummary: 'YES — Police NEVER conduct arrests or ask for money on WhatsApp video calls. Hang up and block immediately.',
            fourQuestions: {
                isThisAScam: 'Yes (98% certainty). Law enforcement never issues arrest threats over WhatsApp.',
                whyDangerous: 'They isolate victims on live video calls and bully them into transferring life savings to "safe" accounts.',
                whatHappensIfTrusted: 'Average victim loses $4,200+ under psychological intimidation.',
                recommendedAction: [
                    'Block and report the WhatsApp contact immediately.',
                    'Do not join any video call or share Aadhaar/ID photos.',
                    'Alert your family guardian via G.A.U.R.I.',
                ],
            },
            indicators: DATASET_SAMPLES[1].indicators,
            estimatedLossUsd: 4200,
            aiConfidence: 99,
            providerUsed: 'gemini',
            modelName: 'gemini-2.5-flash',
            failoverTrace: ['gemini:success'],
            latencyMs: 284,
            createdAt: hoursAgo(14),
        },
        {
            id: 'scan-seed-3',
            userId: 'user-elderly-01',
            channel: 'Email',
            content: DATASET_SAMPLES[2].sampleText,
            scamProbability: 89,
            threatCategory: 'Advance-Fee Job Scam',
            urgencyScore: 76,
            fearScore: 34,
            pressureScore: 72,
            manipulationScore: 81,
            financialRisk: 84,
            identityRisk: 78,
            riskScore: 81,
            riskLevel: 'HIGH',
            threatExplanation: 'Promises an unrealistic hourly wage without an interview and demands an upfront refundable equipment fee.',
            simpleSummary: 'YES — Legitimate employers never ask you to pay money upfront to receive a work laptop.',
            fourQuestions: {
                isThisAScam: 'Yes (89% certainty). Real companies never charge onboarding fees.',
                whyDangerous: 'The $195 fee is non-recoverable and they will harvest your bank and SSN details next.',
                whatHappensIfTrusted: 'Immediate loss of $195-$640 plus identity theft exposure.',
                recommendedAction: [
                    'Do not send any deposit via Zelle, UPI, or wire.',
                    'Verify job openings only on the official company careers domain.',
                ],
            },
            indicators: DATASET_SAMPLES[2].indicators,
            estimatedLossUsd: 640,
            aiConfidence: 94,
            providerUsed: 'gpt',
            modelName: 'gpt-4o-mini',
            failoverTrace: ['gemini:timeout_simulated', 'gpt:success'],
            latencyMs: 410,
            createdAt: hoursAgo(6),
        },
        {
            id: 'scan-seed-4',
            userId: 'user-elderly-01',
            channel: 'Screenshot',
            content: DATASET_SAMPLES[4].sampleText,
            scamProbability: 91,
            threatCategory: 'UPI / QR Collect Fraud',
            urgencyScore: 82,
            fearScore: 45,
            pressureScore: 79,
            manipulationScore: 86,
            financialRisk: 92,
            identityRisk: 64,
            riskScore: 84,
            riskLevel: 'HIGH',
            threatExplanation: 'Tricks the user into entering their UPI PIN under the false pretense of "receiving" money via a QR code.',
            simpleSummary: 'YES — You NEVER need to enter a PIN or scan a QR code to RECEIVE money. It will deduct money from your account.',
            fourQuestions: {
                isThisAScam: 'Yes (91% certainty). Scanning a QR and entering a PIN always SENDS money, never receives it.',
                whyDangerous: 'The screenshot is doctored and the QR triggers an instant debit from your bank.',
                whatHappensIfTrusted: 'Money leaves your bank account instantaneously.',
                recommendedAction: [
                    'Never enter your UPI/ATM PIN to accept payments.',
                    'Block the buyer and verify transactions only inside your official banking app.',
                ],
            },
            indicators: DATASET_SAMPLES[4].indicators,
            estimatedLossUsd: 520,
            aiConfidence: 95,
            providerUsed: 'opensource',
            modelName: 'gauri-oss-sentinel-v2',
            failoverTrace: ['gemini:unconfigured', 'gpt:unconfigured', 'claude:unconfigured', 'opensource:success'],
            latencyMs: 48,
            createdAt: hoursAgo(2),
        },
    ];
    for (const s of seededScans) {
        await db.query(`INSERT INTO scan_records (
        id, user_id, channel, content, file_name, scam_probability, threat_category,
        urgency_score, fear_score, pressure_score, manipulation_score, financial_risk,
        identity_risk, risk_score, risk_level, threat_explanation, simple_summary,
        four_questions, indicators, estimated_loss_usd, ai_confidence, provider_used,
        model_name, failover_trace, latency_ms, created_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18::jsonb,$19::jsonb,$20,$21,$22,$23,$24::jsonb,$25,$26)`, [
            s.id,
            s.userId,
            s.channel,
            s.content,
            null,
            s.scamProbability,
            s.threatCategory,
            s.urgencyScore,
            s.fearScore,
            s.pressureScore,
            s.manipulationScore,
            s.financialRisk,
            s.identityRisk,
            s.riskScore,
            s.riskLevel,
            s.threatExplanation,
            s.simpleSummary,
            JSON.stringify(s.fourQuestions),
            JSON.stringify(s.indicators),
            s.estimatedLossUsd,
            s.aiConfidence,
            s.providerUsed,
            s.modelName,
            JSON.stringify(s.failoverTrace),
            s.latencyMs,
            s.createdAt,
        ]);
    }
    // Seed voice analysis
    await db.query(`INSERT INTO voice_analyses (
      id, user_id, source_type, file_name, duration_sec, transcript, emotion,
      fear_detection, urgency_detection, pressure_tactics, deepfake_probability,
      voice_authenticity, scam_probability, voice_risk_score, voice_trust_score,
      risk_level, acoustic_markers, four_questions, investigation_report,
      provider_used, model_name, failover_trace, created_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17::jsonb,$18::jsonb,$19,$20,$21,$22::jsonb,$23)`, [
        'voice-seed-1',
        'user-elderly-01',
        'DEMO_SAMPLE',
        'grandson_emergency_intercept.wav',
        18.4,
        DATASET_SAMPLES[3].sampleText,
        'Panic / Induced Distress',
        94,
        96,
        92,
        89,
        11,
        95,
        93,
        7,
        'CRITICAL',
        JSON.stringify({
            spectralFlatness: 0.78,
            pitchJitterMs: 1.9,
            harmonicToNoiseDb: 11.4,
            cadenceUniformity: 0.91,
            backgroundSpoofArtifact: 0.84,
        }),
        JSON.stringify({
            isThisAScam: 'Yes (95% scam, 89% AI-cloned voice probability). This voice exhibits neural vocoder artifacts.',
            whyDangerous: 'Scammers clone a loved one’s voice from 5 seconds of social media audio and demand secrecy + instant cash.',
            whatHappensIfTrusted: 'You could wire $2,400–$3,900 to criminals before realizing your relative is completely safe.',
            recommendedAction: [
                'Hang up immediately.',
                'Call your grandson or his parents directly on their saved phone number.',
                'Ask a personal family "safe-word" question before ever sending money.',
            ],
        }),
        '## Voice Forensics Summary\n- **Verdict:** Synthetic Neural Voice Clone + High-Coercion Emergency Script\n- **Deepfake Probability:** 89%\n- **Spectral Anomalies:** Uniform micro-cadence (0.91) and high-frequency vocoder smoothing above 6.8 kHz.\n- **Action Taken:** Blocked transfer intent and notified Family Guardian.',
        'gemini',
        'gemini-2.5-flash',
        JSON.stringify(['gemini:success']),
        hoursAgo(4),
    ]);
    // Seed 7 historical unified risk snapshots for smooth trend charts
    const trendPoints = [
        { h: 144, inputs: { messageRisk: 24, identityRisk: 18, voiceRisk: 12, deepfakeRisk: 8, psychologicalManipulationRisk: 20, financialRisk: 15 }, score: 19, loss: 250, source: 'Baseline Onboarding', expl: 'Baseline low-risk profile established.' },
        { h: 120, inputs: { messageRisk: 38, identityRisk: 25, voiceRisk: 15, deepfakeRisk: 10, psychologicalManipulationRisk: 32, financialRisk: 28 }, score: 29, loss: 480, source: 'SMS Probe Detected', expl: 'Risk rose +10 pts after unsolicited courier SMS arrived.' },
        { h: 96, inputs: { messageRisk: 46, identityRisk: 34, voiceRisk: 22, deepfakeRisk: 14, psychologicalManipulationRisk: 44, financialRisk: 40 }, score: 38, loss: 920, source: 'Email Phishing Campaign', expl: 'Risk increased +9 pts due to credential harvesting email wave.' },
        { h: 72, inputs: { messageRisk: 62, identityRisk: 48, voiceRisk: 35, deepfakeRisk: 24, psychologicalManipulationRisk: 58, financialRisk: 55 }, score: 52, loss: 1650, source: 'Multi-Channel Escalation', expl: 'Coordinated SMS + email targeting pushed risk into Elevated tier.' },
        { h: 48, inputs: { messageRisk: 74, identityRisk: 60, voiceRisk: 44, deepfakeRisk: 32, psychologicalManipulationRisk: 70, financialRisk: 68 }, score: 63, loss: 2400, source: 'WhatsApp Impersonation', expl: 'Authority impersonation elevated psychological manipulation score.' },
        { h: 24, inputs: { messageRisk: 84, identityRisk: 72, voiceRisk: 65, deepfakeRisk: 58, psychologicalManipulationRisk: 82, financialRisk: 79 }, score: 76, loss: 3850, source: 'Bank KYC & Parcel Intercept', expl: 'Two critical phishing attempts raised financial and identity exposure.' },
        { h: 2, inputs: { messageRisk: 88, identityRisk: 76, voiceRisk: 89, deepfakeRisk: 84, psychologicalManipulationRisk: 87, financialRisk: 86 }, score: 85, loss: 5400, source: 'AI Voice Clone + QR Fraud', expl: 'Score rose +9 pts after an 89% deepfake emergency voice call and QR collect scam were intercepted.' },
    ];
    for (let i = 0; i < trendPoints.length; i++) {
        const p = trendPoints[i];
        const prevScore = i > 0 ? trendPoints[i - 1].score : p.score;
        const delta = p.score - prevScore;
        const factors = [
            { key: 'messageRisk', label: 'Message Risk', score: p.inputs.messageRisk, weight: 0.22, weightedContribution: +(p.inputs.messageRisk * 0.22).toFixed(1), impactDirection: delta >= 0 ? 'UP' : 'DOWN', reason: 'High-urgency phishing links across SMS and WhatsApp.' },
            { key: 'voiceRisk', label: 'Voice Risk', score: p.inputs.voiceRisk, weight: 0.16, weightedContribution: +(p.inputs.voiceRisk * 0.16).toFixed(1), impactDirection: delta >= 0 ? 'UP' : 'DOWN', reason: 'Coercive emergency voice call tactics detected.' },
            { key: 'deepfakeRisk', label: 'Deepfake Risk', score: p.inputs.deepfakeRisk, weight: 0.18, weightedContribution: +(p.inputs.deepfakeRisk * 0.18).toFixed(1), impactDirection: delta >= 0 ? 'UP' : 'DOWN', reason: 'Neural vocoder harmonic artifacts in incoming audio.' },
            { key: 'psychologicalManipulationRisk', label: 'Psychological Manipulation', score: p.inputs.psychologicalManipulationRisk, weight: 0.18, weightedContribution: +(p.inputs.psychologicalManipulationRisk * 0.18).toFixed(1), impactDirection: delta >= 0 ? 'UP' : 'DOWN', reason: 'Fear, secrecy, and artificial countdown triggers.' },
            { key: 'financialRisk', label: 'Financial Risk', score: p.inputs.financialRisk, weight: 0.16, weightedContribution: +(p.inputs.financialRisk * 0.16).toFixed(1), impactDirection: delta >= 0 ? 'UP' : 'DOWN', reason: 'Irreversible wire/UPI/gift-card transfer requests.' },
            { key: 'identityRisk', label: 'Identity Risk', score: p.inputs.identityRisk, weight: 0.10, weightedContribution: +(p.inputs.identityRisk * 0.10).toFixed(1), impactDirection: delta >= 0 ? 'UP' : 'DOWN', reason: 'PAN, Aadhaar, or SSN harvesting indicators.' },
        ];
        const level = p.score >= 85 ? 'CRITICAL' : p.score >= 65 ? 'HIGH' : p.score >= 40 ? 'ELEVATED' : p.score >= 20 ? 'LOW' : 'SAFE';
        await db.query(`INSERT INTO risk_snapshots (
        id, user_id, overall_scam_risk_score, trust_score, risk_level, risk_trend,
        score_delta, ai_confidence, potential_financial_loss, inputs,
        contributing_factors, score_change_explanation, trigger_source, created_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11::jsonb,$12,$13,$14)`, [
            `risk-seed-${i + 1}`,
            'user-elderly-01',
            p.score,
            100 - p.score,
            level,
            delta > 2 ? 'RISING' : delta < -2 ? 'DECLINING' : 'STABLE',
            delta,
            96,
            p.loss,
            JSON.stringify(p.inputs),
            JSON.stringify(factors),
            p.expl,
            p.source,
            hoursAgo(p.h),
        ]);
    }
    // Seed alerts
    const seededAlerts = [
        {
            id: 'alert-seed-1',
            title: 'Deepfake Voice Clone Intercepted (89% Synthetic)',
            description: 'Caller impersonated family member demanding immediate $2,400 wire with secrecy instruction.',
            channel: 'Deepfake Voice Call',
            severity: 'CRITICAL',
            status: 'OPEN',
            riskScore: 93,
            estimatedLossUsd: 3900,
            recommendedAction: 'Verify via saved family number and activate Guardian Lock.',
            sourceId: 'voice-seed-1',
            createdAt: hoursAgo(4),
        },
        {
            id: 'alert-seed-2',
            title: 'WhatsApp "Digital Arrest" Extortion Attempt',
            description: 'Impersonated Narcotics & Customs Officer threatening arrest warrant in 30 minutes.',
            channel: 'WhatsApp',
            severity: 'CRITICAL',
            status: 'OPEN',
            riskScore: 96,
            estimatedLossUsd: 4200,
            recommendedAction: 'Block sender on WhatsApp and notify guardian.',
            sourceId: 'scan-seed-2',
            createdAt: hoursAgo(14),
        },
        {
            id: 'alert-seed-3',
            title: 'HDFC KYC Suspension Phishing SMS',
            description: 'Lookalike .top URL attempting PAN & NetBanking credential theft.',
            channel: 'SMS',
            severity: 'HIGH',
            status: 'BLOCKED',
            riskScore: 92,
            estimatedLossUsd: 1850,
            recommendedAction: 'URL quarantined; SMS sender blocked.',
            sourceId: 'scan-seed-1',
            createdAt: hoursAgo(26),
        },
    ];
    for (const a of seededAlerts) {
        await db.query(`INSERT INTO alerts (
        id, user_id, title, description, channel, severity, status,
        risk_score, estimated_loss_usd, recommended_action, source_id, created_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`, [
            a.id,
            'user-elderly-01',
            a.title,
            a.description,
            a.channel,
            a.severity,
            a.status,
            a.riskScore,
            a.estimatedLossUsd,
            a.recommendedAction,
            a.sourceId,
            a.createdAt,
        ]);
    }
    // Seed pipeline events
    const seededEvents = [
        {
            id: 'evt-seed-1',
            type: 'VOICE_ANALYSIS_EVENT',
            title: 'Acoustic Deepfake Forensics Completed',
            description: 'Detected 89% neural voice synthesis probability on grandson_emergency_intercept.wav.',
            severity: 'CRITICAL',
            channel: 'Deepfake Voice Call',
            riskDelta: 9,
            createdAt: hoursAgo(4),
        },
        {
            id: 'evt-seed-2',
            type: 'THREAT_DETECTION_EVENT',
            title: 'QR Payment Reversal Fraud Quarantined',
            description: 'Flagged doctored UPI screenshot requesting PIN entry to receive Rs. 15,000.',
            severity: 'HIGH',
            channel: 'Screenshot',
            riskDelta: 4,
            createdAt: hoursAgo(2),
        },
        {
            id: 'evt-seed-3',
            type: 'RISK_CALCULATION_EVENT',
            title: 'Unified Risk Score Recalculated -> 85/100',
            description: 'Combined deepfake voice (89) + psychological coercion (87) escalated exposure to CRITICAL.',
            severity: 'HIGH',
            channel: 'SYSTEM',
            riskDelta: 9,
            createdAt: hoursAgo(2),
        },
        {
            id: 'evt-seed-4',
            type: 'ALERT_EVENT',
            title: 'Guardian Escalation Triggered',
            description: 'High-priority family protection notification prepared for arjun.sharma@gauri.ai.',
            severity: 'CRITICAL',
            channel: 'Deepfake Voice Call',
            riskDelta: 0,
            createdAt: hoursAgo(1.5),
        },
    ];
    for (const e of seededEvents) {
        await db.query(`INSERT INTO pipeline_events (
        id, user_id, type, title, description, severity, channel, risk_delta, metadata, created_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10)`, [
            e.id,
            'user-elderly-01',
            e.type,
            e.title,
            e.description,
            e.severity,
            e.channel,
            e.riskDelta,
            JSON.stringify({ seeded: true }),
            e.createdAt,
        ]);
    }
    // Seed AI Risk Twin
    await db.query(`INSERT INTO risk_twins (
      id, user_id, persona, vulnerability_score, resilience_score,
      top_vulnerable_channels, protective_controls, simulated_savings_usd
    ) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8)`, [
        'twin-elderly-01',
        'user-elderly-01',
        'Elderly Parent',
        74,
        26,
        JSON.stringify([
            { channel: 'Deepfake Voice Call', exposure: 88, reason: 'High emotional trust in family voice cues without callback verification.' },
            { channel: 'WhatsApp', exposure: 82, reason: 'Authority impersonation ("Digital Arrest") induces rapid panic compliance.' },
            { channel: 'SMS', exposure: 76, reason: 'Banking KYC suspension links exploit fear of account freeze.' },
        ]),
        JSON.stringify([
            { id: 'ctrl-safeword', label: 'Family Safe-Word Protocol for Urgent Transfers', enabled: true, riskReduction: 18 },
            { id: 'ctrl-guardian', label: 'Auto-Notify Guardian on Critical Alerts', enabled: true, riskReduction: 15 },
            { id: 'ctrl-upi-limit', label: '24h Cooling Period for New UPI/Wire Payees', enabled: false, riskReduction: 22 },
            { id: 'ctrl-unknown-wa', label: 'Block Unknown International WhatsApp Video Calls', enabled: false, riskReduction: 16 },
        ]),
        7840,
    ]);
    // Seed Copilot initial welcome + analysis message
    await db.query(`INSERT INTO copilot_messages (
      id, user_id, role, content, structured_card, provider_used, model_name, created_at
    ) VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8)`, [
        'cp-seed-1',
        'user-elderly-01',
        'assistant',
        'Hello Meera — I am your **G.A.U.R.I Protection Copilot**. I am actively watching your messages and calls in simple, plain language.\n\nRight now, two critical scams were blocked for you: a **fake Customs WhatsApp threat** and a **cloned-voice emergency call**. Ask me *"Is this a scam?"*, *"Explain this risk score"*, or *"Generate a report"* anytime.',
        JSON.stringify({
            verdict: 'Protected — 2 Critical Scams Intercepted',
            riskScore: 85,
            whyRisky: [
                '89% AI voice-cloning match on recent emergency call',
                'WhatsApp Digital Arrest intimidation attempt',
                'Doctored QR payment screenshot demanding PIN entry',
            ],
            nextSteps: [
                'Never share OTPs or UPI PINs to receive money',
                'Confirm family emergencies on your saved phone number',
            ],
        }),
        'gemini',
        'gemini-2.5-flash',
        hoursAgo(1),
    ]);
    // Seed initial report
    await db.query(`INSERT INTO reports (
      id, user_id, title, report_type, risk_score, risk_level, summary, markdown_body, recommendations, created_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10)`, [
        'rep-seed-1',
        'user-elderly-01',
        'Weekly Family Shield & Deepfake Intercept Dossier',
        'FAMILY_SHIELD_BRIEF',
        85,
        'CRITICAL',
        'G.A.U.R.I intercepted 4 high-severity scam attempts across SMS, WhatsApp, Screenshot, and Deepfake Voice, protecting an estimated $7,840 in potential financial loss.',
        '# G.A.U.R.I Family Shield Protection Report\n\n## Executive Summary\n- **Protected User:** Meera Sharma (Elderly Parent Profile)\n- **Overall Scam Risk Score:** 85 / 100 (CRITICAL)\n- **Estimated Financial Loss Prevented:** $7,840\n\n## Key Intercepts\n1. **Deepfake Voice Call (93/100):** 89% synthetic neural vocoder probability impersonating grandson.\n2. **WhatsApp Digital Arrest (96/100):** Fake Customs officer demanding video isolation.\n3. **Bank KYC SMS (92/100):** Lookalike `.top` phishing domain.\n4. **QR Payment Collect Trap (84/100):** Doctored screenshot asking for UPI PIN.\n\n## Plain-Language Guidance\n- Police and banks never demand instant transfers or video verification on WhatsApp.\n- Never enter a PIN or scan a QR code to receive money.',
        JSON.stringify([
            'Enable 24-hour cooling period for new bank payees',
            'Use your family safe-word before sending emergency funds',
            'Keep Guardian Escalation enabled for CRITICAL alerts',
        ]),
        hoursAgo(1),
    ]);
    // Seed initial investigation + SMS/Email deliveries for Critical >=90% intercepts
    await db.query(`INSERT INTO investigations (
      id, user_id, alert_id, title, status, mitigation_status, response_timeline, created_at
    ) VALUES ($1,$2,$3,$4,'IN_PROGRESS',$5,$6::jsonb,$7)`, [
        'inv-seed-1',
        'user-elderly-01',
        'alert-seed-1',
        'Critical Scam Investigation — Deepfake Voice Clone (93%)',
        'AUTO_CONTAINMENT_ACTIVE (SMS + Email + Guardian Notified)',
        JSON.stringify([
            { step: 'Critical Threshold Breached (>= 90%)', status: 'DONE', timestamp: hoursAgo(4), detail: 'Voice Risk 93/100 · Deepfake 89%' },
            { step: 'Automated Investigation Opened', status: 'DONE', timestamp: hoursAgo(4), detail: 'Case inv-seed-1 anchored in PostgreSQL' },
            { step: 'Executive & User Protection Reports Generated', status: 'DONE', timestamp: hoursAgo(4), detail: 'Reports saved to Reports Center' },
            { step: 'Guardian SMS & Email Dispatched', status: 'DONE', timestamp: hoursAgo(3.9), detail: 'Delivered via Twilio + SendGrid' },
        ]),
        hoursAgo(4),
    ]);
    await db.query(`INSERT INTO sms_deliveries (
      id, user_id, alert_id, recipient, message, provider, provider_label,
      failover_trace, queue_status, status, delivered_status, created_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,'DISPATCHED','DELIVERED',$9,$10)`, [
        'sms-seed-1',
        'user-elderly-01',
        'alert-seed-1',
        '+1-555-GUARDIAN-01',
        'G.A.U.R.I CRITICAL ALERT (93%): AI Voice Clone emergency call intercepted for Meera Sharma. Do NOT wire funds.',
        'twilio',
        'Twilio Programmable SMS',
        JSON.stringify(['twilio:dispatched_sandbox']),
        'Delivered via Twilio Programmable SMS',
        hoursAgo(3.9),
    ]);
    await db.query(`INSERT INTO email_deliveries (
      id, user_id, alert_id, recipient, subject, provider, provider_label,
      failover_trace, delivery_status, created_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10)
    ON CONFLICT (id) DO NOTHING`, [
        'eml-seed-1',
        'user-elderly-01',
        'alert-seed-1',
        'arjun.sharma@gauri.ai',
        '[G.A.U.R.I CRITICAL 93%] Deepfake Voice Clone Intercepted',
        'sendgrid',
        'SendGrid Cloud Mail',
        JSON.stringify(['sendgrid:delivered_sandbox']),
        'DELIVERED',
        hoursAgo(3.9),
    ]);
    // Copy a lightweight baseline for other demo personas so switching profiles is instant and rich
    for (const u of DEMO_USERS.slice(1)) {
        const baseScore = u.persona === 'Job Seeker' ? 54 : u.persona === 'Student' ? 42 : 68;
        await db.query(`INSERT INTO risk_snapshots (
        id, user_id, overall_scam_risk_score, trust_score, risk_level, risk_trend,
        score_delta, ai_confidence, potential_financial_loss, inputs,
        contributing_factors, score_change_explanation, trigger_source
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11::jsonb,$12,$13)`, [
            `risk-base-${u.id}`,
            u.id,
            baseScore,
            100 - baseScore,
            baseScore >= 65 ? 'HIGH' : 'ELEVATED',
            'STABLE',
            0,
            95,
            u.persona === 'Job Seeker' ? 1450 : u.persona === 'Student' ? 980 : 3200,
            JSON.stringify({
                messageRisk: baseScore + 6,
                identityRisk: baseScore - 4,
                voiceRisk: baseScore - 15,
                deepfakeRisk: baseScore - 20,
                psychologicalManipulationRisk: baseScore + 4,
                financialRisk: baseScore + 2,
            }),
            JSON.stringify([
                {
                    key: 'messageRisk',
                    label: 'Message Risk',
                    score: baseScore + 6,
                    weight: 0.22,
                    weightedContribution: +((baseScore + 6) * 0.22).toFixed(1),
                    impactDirection: 'UP',
                    reason: `Active phishing campaigns targeting ${u.persona} profiles.`,
                },
                {
                    key: 'psychologicalManipulationRisk',
                    label: 'Psychological Manipulation',
                    score: baseScore + 4,
                    weight: 0.18,
                    weightedContribution: +((baseScore + 4) * 0.18).toFixed(1),
                    impactDirection: 'UP',
                    reason: 'Scarcity and urgency framing detected in recent outreach.',
                },
            ]),
            `Initial ${u.persona} threat telemetry baseline computed.`,
            'Profile Telemetry Sync',
        ]);
        await db.query(`INSERT INTO risk_twins (
        id, user_id, persona, vulnerability_score, resilience_score,
        top_vulnerable_channels, protective_controls, simulated_savings_usd
      ) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8)`, [
            `twin-${u.id}`,
            u.id,
            u.persona,
            baseScore,
            100 - baseScore,
            JSON.stringify([
                { channel: 'Email', exposure: 78, reason: 'Spoofed recruiter/campus domain outreach.' },
                { channel: 'WhatsApp', exposure: 70, reason: 'Instant investment or scholarship group invites.' },
                { channel: 'SMS', exposure: 55, reason: 'Delivery fee & verification links.' },
            ]),
            JSON.stringify([
                { id: 'ctrl-domain', label: 'Strict Lookalike Domain Quarantine', enabled: true, riskReduction: 18 },
                { id: 'ctrl-otp', label: 'Hardware / App Authenticator Over SMS OTP', enabled: false, riskReduction: 20 },
                { id: 'ctrl-escrow', label: 'Zero Upfront Job Fee Policy Guard', enabled: true, riskReduction: 16 },
            ]),
            u.persona === 'Job Seeker' ? 2100 : 1250,
        ]);
    }
}
