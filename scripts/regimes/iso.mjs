// iso.mjs — the four ISO management-system standards, as obligation rows. ISO standards are sold, not published, so each row
// quotes only what the standard's own free preview shows: the clause number and its title, read back from the contents pages.
// The wording of the requirements is not reproduced here or on the page. Every row names the standard's catalogue page (the
// official ISO page) and the preview it was read from.
import { row, FAMILY } from './lib.mjs';

const P = {
  42001: { std: 'ISO/IEC 42001:2023', catalogue: 'https://www.iso.org/standard/42001', preview: 'https://www.vde-verlag.de/iec-normen/preview-pdf/info_isoiec42001%7Bed1.0%7Den.pdf' },
  27001: { std: 'ISO/IEC 27001:2022', catalogue: 'https://www.iso.org/standard/27001', preview: 'https://www.vde-verlag.de/iec-normen/preview-pdf/info_isoiec27001%7Bed3.0%7Den.pdf' },
  27002: { std: 'ISO/IEC 27002:2022', catalogue: 'https://www.iso.org/standard/75652.html', preview: 'https://www.vde-verlag.de/iec-normen/preview-pdf/info_isoiec27002%7Bed3.0%7Den.pdf' },
  9001: { std: 'ISO 9001:2015', catalogue: 'https://www.iso.org/standard/62085.html', preview: 'https://www.intertekinform.com/preview/783432844555.pdf?sku=865365_saig_nsai_nsai_2058210' },
  45001: { std: 'ISO 45001:2018', catalogue: 'https://www.iso.org/standard/63787.html', preview: 'https://www.intertekinform.com/preview/1286998501315.pdf' },
};

// the console's answer, in the same words for every row of a kind
const F = {
  find: (what) => `Finds ${what} in the files you load: it quotes the document, page and line, or refuses.`,
  receipt: (what) => `${what} Its receipt is hash-chained: change one entry and every hash after it breaks.`,
};

// a clause row: the section it sits in and its title, both read from the standard's contents
function clause(set, key, std, section, ref, title, rest) {
  const id = `i${std}_c${key}`;
  const p = P[std];
  return row({
    id, regime: set, ref: `clause ${ref}`, title,
    obligation: `${section} → ${title} (clause ${ref}).`,
    cite: { label: `${p.std}, clause ${ref}, contents`, url: p.catalogue, read: p.preview, mirror: p.preview, quote: [section, `${ref} ${title}`] },
    family: FAMILY[rest.truth], ...rest,
  });
}

// ISO/IEC 27001 Annex A: the control's number and title are read from ISO/IEC 27002:2022's contents; Annex A of ISO/IEC 27001:2022 is its own listed heading
function control(key, ref, title, theme, rest) {
  const id = `i27001_a${key}`;
  return row({
    id, regime: 'iso27001', ref: `Annex A ${ref}`, title,
    obligation: `${theme} → ${title} (Annex A, control ${ref}).`,
    cite: { label: `ISO/IEC 27001:2022 Annex A, control ${ref}, contents`, url: P[27001].catalogue, read: [P[27001].preview, P[27002].preview], mirror: P[27002].preview, quote: ['Annex A (normative) Information security controls reference', `${ref} ${title}`] },
    family: FAMILY[rest.truth], ...rest,
  });
}

export const FLAG = 'paraphrased from the public clause structure; verbatim wording pending the licensed standard';
const SCOPE_ISO = 'the lines your own records hold; the clause is judged by your auditor';

// ---------------------------------------------------------------------------------------------------------------- 42001
const s42 = (key, section, ref, title, rest) => clause('iso42001', key, 42001, section, ref, title, rest);
export const ISO_42001 = {
  id: 'iso-42001',
  title: 'ISO/IEC 42001:2023: an AI management system, mapped to the records you hold',
  note: 'Each row quotes the clause number and title from the contents of the standard\'s free preview (the standard itself is sold by ISO, and its wording is not reproduced). The console finds the lines of your records that carry the words an auditor looks for under the clause, or refuses.',
  regimes: [{ id: 'iso42001', name: 'ISO/IEC 42001:2023 — AI management system (' + FLAG + ')' }],
  rows: [
    s42('4_3', '4 Context of the organization', '4.3', 'Determining the scope of the AI management system', { feature: F.find('the written scope of your AI management system: which AI systems and processes it covers'), scope: SCOPE_ISO, anchors: ['scope of the AI management system', 'AI management system scope', 'AIMS scope', 'AI systems in scope'], want: 'a written scope for the AI management system', truth: 'evidenced' }),
    s42('5_2', '5 Leadership', '5.2', 'AI policy', { feature: F.find('your AI policy, approved by top management, and who it binds'), anchors: ['AI policy', 'AI governance policy', 'responsible AI policy'], want: 'an AI policy with its approval', truth: 'evidenced' }),
    s42('5_3', '5 Leadership', '5.3', 'Roles, responsibilities and authorities', { feature: F.find('named roles, responsibilities and the authority to sign off AI systems. Human oversight is the sign-off: the receipt names who decided'), anchors: ['roles and responsibilities', 'AI governance board', 'accountable owner'], want: 'named roles for AI governance and who signs off', truth: 'evidenced', kinds: ['sign'] }),
    s42('6_1_2', '6 Planning', '6.1.2', 'AI risk assessment', { feature: F.find('a recorded AI risk assessment: the risks, their likelihood and impact, and who owns them'), anchors: ['AI risk assessment', 'model risk assessment', 'AI risk register'], want: 'a recorded AI risk assessment', truth: 'evidenced' }),
    s42('6_1_4', '6 Planning', '6.1.4', 'AI system impact assessment', { feature: F.find('an impact assessment of each AI system on the people and groups it affects'), anchors: ['AI system impact assessment', 'impact assessment', 'affected individuals', 'affected groups'], want: 'an AI system impact assessment', truth: 'evidenced' }),
    s42('6_2', '6 Planning', '6.2', 'AI objectives and planning to achieve them', { feature: F.find('written AI objectives and the plan to reach them'), anchors: ['AI objectives', 'objectives for AI', 'AI objective'], want: 'written AI objectives with a plan', truth: 'refused' }),
    s42('7_5_3', '7 Support', '7.5.3', 'Control of documented information', { feature: F.receipt('Looks for your document register, version history and approvals, and quotes the line or refuses.'), scope: SCOPE_ISO, anchors: ['document control', 'document register', 'version history', 'controlled document'], want: 'a document control procedure or register', truth: 'evidenced', kinds: ['rcpt'] }),
    s42('8_1', '8 Operation', '8.1', 'Operational planning and control', { feature: F.find('the controls you apply when an AI system is built and released: release criteria, checks, approvals'), anchors: ['release criteria', 'deployment checklist', 'operational control', 'model release'], want: 'release criteria or deployment controls', truth: 'evidenced' }),
    s42('9_1', '9 Performance evaluation', '9.1', 'Monitoring, measurement, analysis and evaluation', { feature: F.find('how you monitor an AI system once it runs: performance measures and drift checks'), anchors: ['drift monitoring', 'performance monitoring', 'model monitoring', 'performance metrics'], want: 'monitoring of live AI system performance', truth: 'evidenced' }),
    s42('9_2', '9 Performance evaluation', '9.2', 'Internal audit', { feature: F.find('your audit programme, audit reports and findings'), anchors: ['internal audit', 'audit programme', 'audit report'], want: 'an internal audit programme and report', truth: 'evidenced' }),
    s42('9_3', '9 Performance evaluation', '9.3', 'Management review', { feature: F.find('minutes of management review: what was reviewed, and what was decided'), anchors: ['management review', 'review minutes'], want: 'management review minutes', truth: 'evidenced' }),
    s42('10_2', '10 Improvement', '10.2', 'Nonconformity and corrective action', { feature: F.find('recorded nonconformities, their root cause and the corrective action taken'), anchors: ['nonconformity', 'corrective action', 'root cause'], want: 'a record of nonconformities and corrective actions', truth: 'evidenced' }),
  ],
};

// ---------------------------------------------------------------------------------------------------------------- 27001
const s27 = (key, section, ref, title, rest) => clause('iso27001', key, 27001, section, ref, title, rest);
const a27 = (key, ref, title, theme, rest) => control(key, ref, title, theme, rest);
export const ISO_27001 = {
  id: 'iso-27001',
  title: 'ISO/IEC 27001:2022: an information security management system, mapped to the records you hold',
  note: 'Each row quotes the clause number and title from the contents of the standard\'s free preview. Annex A control titles are read from the contents of ISO/IEC 27002:2022, whose clauses 5 to 8 carry the controls, with the Annex A heading read from ISO/IEC 27001:2022. The standards are sold by ISO, and their wording is not reproduced.',
  regimes: [{ id: 'iso27001', name: 'ISO/IEC 27001:2022 — information security management system (' + FLAG + ')' }],
  rows: [
    s27('6_1_2', '6 Planning', '6.1.2', 'Information security risk assessment', { feature: F.find('your information security risk assessment and risk register: the risks, likelihood, impact and owner'), scope: SCOPE_ISO, anchors: ['risk register', 'information security risk assessment', 'risk assessment'], want: 'an information security risk assessment or register', truth: 'evidenced' }),
    s27('6_1_3', '6 Planning', '6.1.3', 'Information security risk treatment', { feature: F.find('your risk treatment plan and statement of applicability'), anchors: ['risk treatment plan', 'statement of applicability', 'SoA'], want: 'a risk treatment plan or statement of applicability', truth: 'refused' }),
    s27('7_5_3', '7 Support', '7.5.3', 'Control of documented information', { feature: F.receipt('Looks for your document register, version history and approvals, and quotes the line or refuses.'), anchors: ['document control', 'document register', 'version history', 'controlled document'], want: 'a document control procedure or register', truth: 'evidenced', kinds: ['rcpt'] }),
    s27('9_2', '9 Performance evaluation', '9.2', 'Internal audit', { feature: F.find('your audit programme, audit reports and findings'), anchors: ['internal audit', 'audit programme', 'audit report'], want: 'an internal audit programme and report', truth: 'evidenced' }),
    s27('9_3', '9 Performance evaluation', '9.3', 'Management review', { feature: F.find('minutes of management review: what was reviewed, and what was decided'), anchors: ['management review', 'review minutes'], want: 'management review minutes', truth: 'evidenced' }),
    s27('10_2', '10 Improvement', '10.2', 'Nonconformity and corrective action', { feature: F.find('recorded nonconformities, their root cause and the corrective action taken'), anchors: ['nonconformity', 'corrective action', 'root cause'], want: 'a record of nonconformities and corrective actions', truth: 'evidenced' }),
    a27('5_1', '5.1', 'Policies for information security', 'Organizational controls', { feature: F.find('your information security policy, its approval and its review'), scope: SCOPE_ISO, anchors: ['information security policy', 'security policy', 'approved by'], want: 'an approved information security policy', truth: 'evidenced' }),
    a27('5_15', '5.15', 'Access control', 'Organizational controls', { feature: F.find('your access control rules and procedure: who may reach what, and how it is granted and removed'), anchors: ['access control', 'least privilege', 'access control procedure'], want: 'an access control policy or procedure', truth: 'evidenced' }),
    a27('5_19', '5.19', 'Information security in supplier relationships', 'Organizational controls', { feature: F.find('your supplier register and the security assessment kept for each supplier'), anchors: ['supplier register', 'supplier security assessment', 'supplier assessment'], want: 'a supplier register with security assessments', truth: 'evidenced' }),
    a27('5_23', '5.23', 'Information security for use of cloud services', 'Organizational controls', { feature: F.receipt('This console is the control: nothing is uploaded and no cloud service holds your evidence. Looks for your own cloud services record, and quotes the line or refuses.'), anchors: ['cloud service', 'cloud services', 'shared responsibility'], want: 'a record of the cloud services you use and how they are secured', truth: 'evidenced', kinds: ['arch'] }),
    a27('5_24', '5.24', 'Information security incident management planning and preparation', 'Organizational controls', { feature: F.find('your incident response procedure and incident register'), anchors: ['incident response', 'incident register', 'incident management'], want: 'an incident response procedure', truth: 'evidenced' }),
    a27('5_34', '5.34', 'Privacy and protection of PII', 'Organizational controls', { feature: F.receipt('This console is the control for your evidence: it is read on your device and nothing leaves it. Looks for your own privacy and PII protection records, and quotes the line or refuses.'), anchors: ['personal data protection', 'data protection policy', 'privacy notice', 'PII'], want: 'a privacy and PII protection policy', truth: 'evidenced', kinds: ['arch'] }),
    a27('6_3', '6.3', 'Information security awareness, education and training', 'People controls', { feature: F.find('your awareness training register: who was trained, and when'), anchors: ['awareness training', 'security awareness training', 'training register'], want: 'a security awareness training register', truth: 'evidenced' }),
    a27('8_8', '8.8', 'Management of technical vulnerabilities', 'Technological controls', { feature: F.find('your vulnerability scans and patching records'), anchors: ['vulnerability scan', 'vulnerability management', 'patch management', 'penetration test'], want: 'vulnerability scan or patching records', truth: 'evidenced' }),
    a27('8_12', '8.12', 'Data leakage prevention', 'Technological controls', { feature: F.receipt('This console is the control for your evidence: no upload, no request carries a body. Looks for your own data leakage prevention records, and quotes the line or refuses.'), anchors: ['data leakage prevention', 'DLP', 'data loss prevention'], want: 'a data leakage prevention control', truth: 'refused', kinds: ['arch'] }),
    a27('8_13', '8.13', 'Information backup', 'Technological controls', { feature: F.find('your backup schedule and restore tests'), anchors: ['backup', 'restore test', 'backups'], want: 'backup and restore-test records', truth: 'evidenced' }),
    a27('8_15', '8.15', 'Logging', 'Technological controls', { feature: F.receipt('Looks for your logging procedure and log retention, and quotes the line or refuses. Its own record of every decision is a hash chain.'), anchors: ['audit log', 'event log', 'log retention', 'logging procedure'], want: 'a logging procedure or log retention record', truth: 'evidenced', kinds: ['rcpt'] }),
    a27('8_16', '8.16', 'Monitoring activities', 'Technological controls', { feature: F.find('your security monitoring and alerting'), anchors: ['security monitoring', 'SIEM', 'anomaly detection', 'alerting'], want: 'security monitoring and alerting', truth: 'to-a-person' }),
  ],
};

// ---------------------------------------------------------------------------------------------------------------- 9001
const s90 = (key, section, ref, title, rest) => clause('iso9001', key, 9001, section, ref, title, rest);
export const ISO_9001 = {
  id: 'iso-9001',
  title: 'ISO 9001:2015: a quality management system, mapped to the records you hold',
  note: 'Each row quotes the clause number and title from the contents of the standard\'s free preview (the Irish adoption, I.S. EN ISO 9001:2015, whose text is ISO 9001:2015). ISO 9001:2026 supersedes this edition (see the edition note on the page); the clauses here are those of the 2015 edition.',
  regimes: [{ id: 'iso9001', name: 'ISO 9001:2015 — quality management system (' + FLAG + ')' }],
  rows: [
    s90('6_2', '6 Planning', '6.2', 'Quality objectives and planning to achieve them', { feature: F.find('written quality objectives and the plan to reach them'), scope: SCOPE_ISO, anchors: ['quality objectives', 'quality objective'], want: 'written quality objectives', truth: 'evidenced' }),
    s90('7_1_5', '7 Support', '7.1.5', 'Monitoring and measuring resources', { feature: F.find('calibration records and the register of measuring equipment'), anchors: ['calibration record', 'calibration certificate', 'measuring equipment register'], support: ['calibration', 'measuring equipment'], want: 'calibration records for measuring equipment', truth: 'to-a-person' }),
    s90('7_2', '7 Support', '7.2', 'Competence', { feature: F.find('training and competence records: who is trained, and to what'), anchors: ['competence matrix', 'training matrix', 'training register', 'competence record'], want: 'training or competence records', truth: 'evidenced' }),
    s90('7_5_3', '7 Support', '7.5.3', 'Control of documented information', { feature: F.receipt('Looks for your document register, version history and approvals, and quotes the line or refuses.'), anchors: ['document control', 'document register', 'version history', 'controlled document'], want: 'a document control procedure or register', truth: 'evidenced', kinds: ['rcpt'] }),
    s90('8_1', '8 Operation', '8.1', 'Operational planning and control', { feature: F.find('your process controls: how work is planned, checked and released'), anchors: ['release criteria', 'operational control', 'process control', 'deployment checklist'], want: 'operational controls and release criteria', truth: 'evidenced' }),
    s90('8_4', '8 Operation', '8.4', 'Control of externally provided processes, products and services', { feature: F.find('your supplier register and the checks made on each supplier'), anchors: ['supplier register', 'supplier assessment', 'supplier evaluation'], want: 'a supplier register with evaluations', truth: 'evidenced' }),
    s90('8_5_2', '8 Operation', '8.5.2', 'Identification and traceability', { feature: F.receipt('Looks for your identification and traceability records: version identifiers and lineage. The receipt names every document by hash.'), anchors: ['traceability', 'version identifier', 'lineage'], want: 'identification and traceability records', truth: 'evidenced', kinds: ['rcpt'] }),
    s90('8_7', '8 Operation', '8.7', 'Control of nonconforming outputs', { feature: F.find('your record of nonconforming outputs and what was done about each'), anchors: ['nonconforming output', 'nonconforming outputs', 'nonconforming product', 'quarantine'], want: 'a record of nonconforming outputs', truth: 'refused' }),
    s90('9_1_2', '9 Performance evaluation', '9.1.2', 'Customer satisfaction', { feature: F.find('your customer satisfaction surveys and their results'), anchors: ['customer satisfaction', 'satisfaction survey'], want: 'customer satisfaction results', truth: 'to-a-person' }),
    s90('9_2', '9 Performance evaluation', '9.2', 'Internal audit', { feature: F.find('your audit programme, audit reports and findings'), anchors: ['internal audit', 'audit programme', 'audit report'], want: 'an internal audit programme and report', truth: 'evidenced' }),
    s90('9_3', '9 Performance evaluation', '9.3', 'Management review', { feature: F.find('minutes of management review: what was reviewed, and what was decided'), anchors: ['management review', 'review minutes'], want: 'management review minutes', truth: 'evidenced' }),
    s90('10_2', '10 Improvement', '10.2', 'Nonconformity and corrective action', { feature: F.find('recorded nonconformities, their root cause and the corrective action taken'), anchors: ['nonconformity', 'corrective action', 'root cause'], want: 'a record of nonconformities and corrective actions', truth: 'evidenced' }),
  ],
};

// ---------------------------------------------------------------------------------------------------------------- 45001
const s45 = (key, section, ref, title, rest) => clause('iso45001', key, 45001, section, ref, title, rest);
export const ISO_45001 = {
  id: 'iso-45001',
  title: 'ISO 45001:2018: an occupational health and safety management system, mapped to the records you hold',
  note: 'Each row quotes the clause number and title from the contents of the standard\'s free preview (the Irish adoption, I.S. EN ISO 45001:2023, whose text is ISO 45001:2018). The standard is sold by ISO, and its wording is not reproduced.',
  regimes: [{ id: 'iso45001', name: 'ISO 45001:2018 — occupational health and safety management system (' + FLAG + ')' }],
  rows: [
    s45('5_2', '5 Leadership and worker participation', '5.2', 'OH&S policy', { feature: F.find('your health and safety policy and its approval'), scope: SCOPE_ISO, anchors: ['health and safety policy', 'OH&S policy'], want: 'an approved health and safety policy', truth: 'evidenced' }),
    s45('5_4', '5 Leadership and worker participation', '5.4', 'Consultation and participation of workers', { feature: F.find('records of consulting workers: committee minutes and representatives'), anchors: ['health and safety committee', 'worker representatives', 'worker consultation'], want: 'records of worker consultation', truth: 'refused' }),
    s45('6_1_2', '6 Planning', '6.1.2', 'Hazard identification and assessment of risks and opportunities', { feature: F.find('your hazard register and the risk assessments behind it'), anchors: ['hazard identification', 'hazard register', 'workplace risk assessment', 'display screen equipment'], want: 'a hazard register or workplace risk assessments', truth: 'evidenced' }),
    s45('6_1_3', '6 Planning', '6.1.3', 'Determination of legal requirements and other requirements', { feature: F.find('your register of the legal requirements that bear on health and safety'), anchors: ['legal register', 'legal requirements register', 'compliance obligations register'], want: 'a register of legal and other requirements', truth: 'refused' }),
    s45('7_2', '7 Support', '7.2', 'Competence', { feature: F.find('health and safety training and competence records'), anchors: ['health and safety training', 'first aid training', 'OH&S competence'], want: 'health and safety training records', truth: 'refused' }),
    s45('7_5_3', '7 Support', '7.5.3', 'Control of documented information', { feature: F.receipt('Looks for your document register, version history and approvals, and quotes the line or refuses.'), anchors: ['document control', 'document register', 'version history', 'controlled document'], want: 'a document control procedure or register', truth: 'evidenced', kinds: ['rcpt'] }),
    s45('8_1_2', '8 Operation', '8.1.2', 'Eliminating hazards and reducing OH&S risks', { feature: F.find('how hazards are removed or reduced: the order of controls you apply'), anchors: ['hierarchy of controls', 'eliminate the hazard', 'eliminating hazards'], want: 'a record of how hazards are eliminated or reduced', truth: 'refused' }),
    s45('8_2', '8 Operation', '8.2', 'Emergency preparedness and response', { feature: F.find('your emergency procedure: evacuation, first aid and who is responsible'), anchors: ['emergency procedure', 'fire evacuation', 'fire marshal', 'first aid'], want: 'an emergency preparedness procedure', truth: 'evidenced' }),
    s45('9_1_2', '9 Performance evaluation', '9.1.2', 'Evaluation of compliance', { feature: F.find('your evaluation of compliance with legal and other requirements'), anchors: ['compliance evaluation', 'evaluation of compliance', 'legal compliance review'], want: 'a record of compliance evaluation', truth: 'refused' }),
    s45('9_2', '9 Performance evaluation', '9.2', 'Internal audit', { feature: F.find('your audit programme, audit reports and findings'), anchors: ['internal audit', 'audit programme', 'audit report'], want: 'an internal audit programme and report', truth: 'evidenced' }),
    s45('10_2', '10 Improvement', '10.2', 'Incident, nonconformity and corrective action', { feature: F.find('your accident book and incident investigations, with the corrective action taken'), anchors: ['accident book', 'near miss', 'incident investigation', 'corrective action'], want: 'an incident record with corrective action', truth: 'evidenced' }),
  ],
};
