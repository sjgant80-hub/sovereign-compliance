// make-sample.mjs — write the sample evidence set the page opens with one click: the records of a made-up organisation, Northwind
// Analytics Ltd, written the way real ones read. It holds what the six regimes look for in some places and leaves it out in others, on
// purpose, so a visitor sees the three answers the console gives: a line that evidences an obligation, a refusal where nothing does,
// and a line that cannot stand as evidence (a denial, a passing mention, a generic template that names no one) sent to a person.
//   node scripts/make-sample.mjs        writes sample/evidence/**, sample/manifest.json, sample/org.json, sample/key.json
// The PDFs are written here with no library: plain text pages, and one scanned page (an image and no text) that a person must open.
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';

const OUT = 'sample';
const NAME = 'Northwind Analytics Ltd';

// ---- a minimal PDF: pages of text lines in Helvetica; or one page that is only a picture ----
const esc = (s) => s.replace(/[\\()]/g, (c) => `\\${c}`);
function pdf(lines, { scan = false } = {}) {
  const objs = [];                                                   // index = object number - 1
  const add = (body) => objs.push(body) && objs.length;
  const PAGE = 46;
  const chunks = [];
  for (let i = 0; i < lines.length; i += PAGE) chunks.push(lines.slice(i, i + PAGE));
  if (scan) chunks.length = 0, chunks.push([]);
  const cat = add(''), pages = add(''), font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const img = scan ? add('IMG') : 0;
  const kids = chunks.map((c) => {
    const text = scan ? 'q 420 0 0 520 90 160 cm /Im1 Do Q' : `BT /F1 10.5 Tf 14 TL 56 780 Td ${c.map((l) => `(${esc(l)}) Tj T*`).join(' ')} ET`;
    const content = add(`<< /Length ${Buffer.byteLength(text, 'latin1')} >>\nstream\n${text}\nendstream`);
    return add(`<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font} 0 R >>${scan ? ` /XObject << /Im1 ${img} 0 R >>` : ''} >> /Contents ${content} 0 R >>`);
  });
  objs[cat - 1] = `<< /Type /Catalog /Pages ${pages} 0 R >>`;
  objs[pages - 1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] /Count ${kids.length} >>`;
  if (scan) { const px = Buffer.from(Array.from({ length: 64 }, (_, i) => ((i * 37) & 255))).toString('latin1'); objs[img - 1] = `<< /Type /XObject /Subtype /Image /Width 8 /Height 8 /ColorSpace /DeviceGray /BitsPerComponent 8 /Length 64 >>\nstream\n${px}\nendstream`; }
  let out = '%PDF-1.4\n';
  const at = [];
  objs.forEach((b, i) => { at.push(Buffer.byteLength(out, 'latin1')); out += `${i + 1} 0 obj\n${b}\nendobj\n`; });
  const x = Buffer.byteLength(out, 'latin1');
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root ${cat} 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

const D = (id, ver, extra = '') => `Document ID: ${id} | Version ${ver} | Controlled document${extra}`;

// ---- the records ----
const FILES = {
  'policies/information-security-policy.pdf': pdf([
    NAME, 'Information Security Policy', D('POL-001', '3.2'), 'Approved by: Chief Executive Officer. Review: every year.', '',
    '1. Purpose and scope',
    'This information security policy applies to Northwind Analytics Ltd and to every system that processes customer data.',
    'It covers the analytics platform, the office network and the suppliers that support them.', '',
    '2. Roles and responsibilities',
    'The Chief Executive is accountable for information security. The Information Security Manager runs the programme.',
    'Every employee is responsible for following this policy and for reporting incidents.', '',
    '3. Risk management',
    'Information security risks are recorded in the risk register and assessed for likelihood and impact every quarter.', '',
    '4. Access control',
    'Access is granted on a least privilege basis under the access control procedure and reviewed every quarter.',
    'Multi-factor authentication is required for all remote access and for all privileged accounts.', '',
    '5. Cryptography and security measures',
    'Security measures include encryption at rest for all databases and encryption in transit using TLS 1.2 or later.', '',
    '6. Logging',
    'Audit logs are kept for security relevant events and are protected from change.', '',
    '7. Backup and recovery',
    'Backups of production systems are taken daily and a restore test is carried out every quarter.', '',
    '8. Vulnerabilities',
    'Vulnerability scans run monthly and critical findings are patched within seven days.', '',
    '9. Suppliers',
    'Each supplier receives a supplier security assessment before onboarding, recorded in the supplier register.', '',
    '10. Incidents',
    'Incidents are handled under the incident response procedure and recorded in the incident register.', '',
    '11. Awareness',
    'All staff complete security awareness training when they join and every year after.', '',
    '12. Review',
    'This policy is reviewed at management review each year and approved by the Chief Executive.',
  ]),
  'policies/ai-governance-policy.pdf': pdf([
    NAME, 'AI Governance Policy', D('POL-004', '1.4'), 'Approved by: the Board. Review: every year.', '',
    '1. Scope',
    'This AI governance policy sets the scope of the AI management system: it covers every AI system Northwind Analytics builds, buys or uses.',
    'The churn scoring model and the support triage assistant are the AI systems in scope today.', '',
    '2. Principles',
    'Northwind builds AI that is fair, explainable, safe and accountable to the people it affects.', '',
    '3. Roles and responsibilities',
    'The AI governance board oversees every AI system. The accountable owner of each system signs it off before release.',
    'A named reviewer provides human oversight and can overrule any model output.', '',
    '4. Assessment before deployment',
    'An AI risk assessment is completed for each AI system before it is deployed and repeated every year.',
    'An AI system impact assessment records who is affected and how.', '',
    '5. Operation',
    'Performance monitoring covers accuracy, drift and complaints. Releases follow the release criteria in the model card.', '',
    '6. Review',
    'The AI governance board reports to management review each quarter.',
  ]),
  'policies/data-protection-policy.pdf': pdf([
    NAME, 'Data Protection Policy', D('POL-002', '2.7'), 'Approved by: Chief Executive Officer.', '',
    '1. Principles',
    'Northwind Analytics Ltd is a controller and a processor of personal data under the UK GDPR.',
    'Accountability: we keep records that demonstrate compliance with every principle.', '',
    '2. Lawful basis, privacy notice and minimisation',
    'Each purpose has a lawful basis and is explained in our privacy notice.',
    'We apply data minimisation and data protection by design to every new feature.', '',
    '3. Retention',
    'Personal data is kept only as long as needed. The retention schedule sets the retention period for each category.', '',
    '4. Records of processing',
    'We maintain a record of processing activities (ROPA) for every processing operation.', '',
    '5. Impact assessments',
    'A data protection impact assessment (DPIA) is completed before any high risk processing, including every AI system that uses personal data.', '',
    '6. Personal data breaches',
    'Every personal data breach is logged in the incident register.',
    'Breach notification to the ICO is made within 72 hours of becoming aware of a breach, where required.', '',
    '7. Processors',
    'We use a processor only under a data processing agreement and after a supplier security assessment.', '',
    '8. Review',
    'This data protection policy is reviewed every year.',
  ]),
  'policies/quality-policy.pdf': pdf([
    NAME, 'Quality Policy', D('POL-006', '1.1'), 'Approved by: Chief Executive Officer.', '',
    'Northwind Analytics Ltd commits to deliver analytics that our customers can rely on.', '',
    'Quality objectives for the year:',
    '1. Deliver every customer report on the agreed date in nineteen cases out of twenty.',
    '2. Close every corrective action within thirty days.', '',
    'The quality objectives are reviewed at each management review.',
  ]),
  'policies/health-and-safety-policy.pdf': pdf([
    NAME, 'Health and Safety Policy', D('POL-007', '1.0'), 'Approved by: Chief Executive Officer.', '',
    'Northwind Analytics Ltd is committed to safe and healthy working conditions for all staff, contractors and visitors.',
    'This health and safety policy applies to the office and to home working.',
    'The Office Manager is responsible for day to day health and safety.',
    'Staff must report accidents, near misses and hazards to the Office Manager.',
    'New starters receive an induction briefing on the building, the fire exits and first aid.',
  ]),
  'procedures/document-control-procedure.pdf': pdf([
    NAME, 'Document Control Procedure', D('PRO-001', '2.0'), '',
    '1. Every policy and procedure is a controlled document with an owner, a version number and an approval.',
    '2. The document register lists each controlled document, its owner, its version history and its review date.',
    '3. Changes are made only by the document owner and approved before publication.',
    '4. Superseded versions are archived and kept for seven years.',
    '5. Records, including audit reports and training registers, are kept as set out in the retention schedule.',
  ]),
  'procedures/access-control-procedure.pdf': pdf([
    NAME, 'Access Control Procedure', D('PRO-002', '2.1'), '',
    '1. Joiners, movers and leavers',
    'Every access request is approved by the line manager and the system owner before an account is created.',
    'User registration is recorded in the access register. Leavers lose all access on their last day.',
    'Access removal is recorded in the access register.', '',
    '2. Least privilege',
    'Access control follows least privilege. Privileged accounts are separate and require multi-factor authentication.', '',
    '3. Segregation of duties',
    'Segregation of duties applies to payments, production releases and user administration.', '',
    '4. Access review',
    'Access review takes place every quarter. The system owner confirms or removes each right.',
  ]),
  'procedures/incident-response-procedure.pdf': pdf([
    NAME, 'Incident Response Procedure', D('PRO-003', '1.8'), '',
    '1. Detect and report',
    'Anyone who sees a security event reports it to the service desk straight away.', '',
    '2. Triage',
    'Incident triage decides within one hour whether a security event is an incident and how severe it is.', '',
    '3. Contain and recover',
    'The incident response plan sets out how an incident is contained, removed and recovered from.', '',
    '4. Personal data breaches',
    'If personal data is involved, the Data Protection Officer decides on breach notification.',
    'The ICO is told within 72 hours of becoming aware, where required.', '',
    '5. Record and learn',
    'Every incident is entered in the incident register. Lessons learned are reviewed and fed into the risk register.',
  ]),
  'procedures/change-management-procedure.pdf': pdf([
    NAME, 'Change Management Procedure', D('PRO-004', '1.5'), '',
    '1. Every change to production starts with a change request recorded in the change log.',
    '2. Change approval is given by the system owner and, for high risk changes, by the change board.',
    '3. Each change is tested before release and has a rollback plan.',
    '4. Emergency changes are reviewed after the event.',
  ]),
  'procedures/logging-and-audit-trail-procedure.pdf': pdf([
    NAME, 'Logging and Audit Trail Procedure', D('PRO-005', '1.2'), '',
    '1. Northwind systems write an event log for sign-ins, administrator actions and changes to customer data.',
    '2. The audit log is stored on a separate system that administrators cannot change.',
    '3. Log retention is twelve months online and seven years archived.',
    '4. Logs are reviewed every week by the Information Security Manager.',
  ]),
  'procedures/fire-evacuation-and-emergency-procedure.pdf': pdf([
    NAME, 'Fire Evacuation and Emergency Procedure', D('PRO-009', '1.3'), '',
    '1. This emergency procedure covers fire, medical emergency and loss of power.',
    '2. Fire evacuation: on the alarm, leave by the nearest exit and gather at the car park.',
    '3. Fire marshals check each floor and report to the Office Manager.',
    '4. First aid: the first aiders are listed on the noticeboard.',
  ]),
  'records/risk-register.csv': [
    `${NAME} - Risk register (information security and AI)`,
    'Risk ID,Risk,Likelihood,Impact,Owner,Treatment,Status',
    'R-01,Customer data exposed through a supplier failure,Medium,High,Information Security Manager,Supplier assessment and encryption,Open',
    'R-02,Churn model drifts and gives unfair scores,Medium,High,Head of Data Science,Drift checks and human review,Open',
    'R-03,Laptop lost or stolen,Medium,Medium,IT Manager,Disk encryption and remote wipe,Closed',
    'R-04,Ransomware on the office network,Low,High,IT Manager,Backups and restore tests,Open',
    'R-05,Key person leaves,Medium,Medium,Chief Executive,Handover documentation,Open',
  ].join('\n') + '\n',
  'records/ropa.csv': [
    `${NAME} - Record of processing activities (ROPA) under Article 30`,
    'Processing,Purpose,Data subjects,Categories of data,Recipients,Retention period,Security measures',
    'Customer analytics,Provide analytics to customers,Customer staff,Business contact details,None,Contract term plus six years,Encryption and access controls',
    'Churn scoring,Predict customer churn for clients,Client customers,Account and usage data,Client only,Thirteen months,Encryption and access controls',
    'Payroll,Pay staff,Employees,Pay and bank details,Payroll provider,Six years,Encryption and access controls',
    'Recruitment,Hire staff,Candidates,CVs and interview notes,None,Six months,Access controls',
  ].join('\n') + '\n',
  'records/dpia-churn-model.pdf': pdf([
    NAME, 'Data Protection Impact Assessment - Churn scoring model', D('DPIA-003', '1.1'), '',
    '1. Description of the processing',
    'The churn scoring model scores clients\' customers using account and usage data.',
    'This data protection impact assessment (DPIA) covers its use as an AI system.', '',
    '2. Necessity and proportionality',
    'Only the data the model needs is used (data minimisation). No special category data is used.', '',
    '3. Risks to individuals',
    'Risks: unfair scores, inaccurate data, loss of confidentiality.', '',
    '4. Measures',
    'Human review of scores, encryption at rest, access controls and drift checks.', '',
    '5. Outcome',
    'Approved by the Data Protection Officer. Residual risk is low. Review: every year.',
  ]),
  'records/ai-system-impact-assessment-churn-model.pdf': pdf([
    NAME, 'AI System Impact Assessment - Churn scoring model', D('AIA-001', '1.0'), '',
    '1. Intended use',
    'The model ranks clients\' customers by likelihood of leaving, to help clients plan retention offers.', '',
    '2. Affected individuals',
    'The affected individuals are the clients\' customers. Clients provide the privacy notice.', '',
    '3. Foreseeable misuse',
    'Using scores to refuse a service would be misuse. Contracts forbid it.', '',
    '4. Impact on people',
    'Impact is low for individuals provided scores only guide offers.', '',
    '5. Sign-off',
    'Reviewed by the AI governance board and signed off by the accountable owner.',
  ]),
  'records/model-card-churn-score-v3.pdf': pdf([
    NAME, 'Model card - Churn score v3', D('MC-003', '3.0'), '',
    'Intended use: rank clients\' customers by churn likelihood.',
    'Deployment: self-hosted on Northwind infrastructure. No customer data leaves the Northwind environment.',
    'Release criteria: AUC at least 0.80 and no group gap above five points on the fairness check before every release.',
    'Performance metrics: AUC, precision at the top decile, reliability by group.',
    'Drift monitoring: weekly comparison of the live score distribution with the training data.',
    'Data quality checks: missing values, range checks and duplicate checks on every load.',
    'Data validation: schema validation on every input file; reconciliation of row counts after each run.',
    'Traceability: every score carries the model version identifier and the data lineage back to the source extract.',
    'Limitations: not suitable for decisions about credit or employment.',
  ]),
  'records/supplier-register.csv': [
    `${NAME} - Supplier register`,
    'Supplier,Service,Cloud service,Data processing agreement,Supplier security assessment,Next review',
    'Hosting Co,Production hosting,Yes,Signed 2025,Completed February 2026,February 2027',
    'Payroll Ltd,Payroll processing,Yes,Signed 2024,Completed January 2026,January 2027',
    'Mail Corp,Email,Yes,Signed 2025,Completed March 2026,March 2027',
  ].join('\n') + '\n',
  'records/training-register.csv': [
    `${NAME} - Training register (security awareness training)`,
    'Name,Role,Course,Completed,Next due',
    'A. Ahmed,Engineer,Security awareness training,2026-03-02,2027-03-02',
    'B. Brown,Analyst,Security awareness training,2026-03-04,2027-03-04',
    'C. Chen,Office Manager,Security awareness training,2026-03-02,2027-03-02',
  ].join('\n') + '\n',
  'records/access-review-2026-q3.csv': [
    `${NAME} - Access review 2026 Q3`,
    'System,Owner,Rights reviewed,Rights removed,Reviewed by,Date',
    'Production database,Head of Data Science,14,2,Information Security Manager,2026-09-28',
    'Customer portal,IT Manager,22,1,Information Security Manager,2026-09-28',
    'Source code,Head of Engineering,31,0,Information Security Manager,2026-09-29',
  ].join('\n') + '\n',
  'records/incident-register.csv': [
    `${NAME} - Incident register (including personal data breaches)`,
    'Incident ID,Date,Description,Severity,Personal data breach,Root cause,Corrective action,Status',
    'INC-014,2026-05-11,Phishing email opened by one employee,Low,No,Missing mail filter rule,Rule added and staff reminded,Closed',
    'INC-019,2026-08-03,Report emailed to the wrong client contact,Medium,Yes,Manual send step,Send step automated and the ICO told within 72 hours,Closed',
  ].join('\n') + '\n',
  'records/backup-restore-test-log.csv': [
    `${NAME} - Backup and restore test log`,
    'Date,System,Backup taken,Restore test result,Tested by',
    '2026-03-14,Production database,Yes,Passed in 42 minutes,IT Manager',
    '2026-06-13,Production database,Yes,Passed in 39 minutes,IT Manager',
    '2026-09-12,Production database,Yes,Passed in 41 minutes,IT Manager',
  ].join('\n') + '\n',
  'records/vulnerability-scan-summary.csv': [
    `${NAME} - Vulnerability scan summary`,
    'Month,Hosts scanned,Critical,High,Patched within target',
    '2026-07,48,0,3,Yes',
    '2026-08,48,1,2,Yes',
    '2026-09,50,0,2,Yes',
  ].join('\n') + '\n',
  'records/corrective-action-register.csv': [
    `${NAME} - Corrective action register`,
    'Action ID,Nonconformity,Root cause,Corrective action,Owner,Due,Closed',
    'CA-31,Controlled documents past review date,No automatic reminder,Reminder added to the document register,Office Manager,2026-10-31,2026-10-20',
    'CA-32,Late access review for the customer portal,Owner on leave,Deputy named for each system,IT Manager,2026-10-31,2026-10-27',
  ].join('\n') + '\n',
  'records/hazard-and-workplace-risk-assessments.pdf': pdf([
    NAME, 'Hazard Identification and Workplace Risk Assessment', D('HS-002', '1.2'), '',
    '1. Hazard register',
    'Slips and trips on cables; manual handling of equipment; fire; display screen equipment use; lone working.', '',
    '2. Display screen equipment',
    'Every employee completes a display screen equipment self assessment on joining and after any change of workstation.', '',
    '3. Review',
    'The hazard register and the workplace risk assessment are reviewed every year by the Office Manager.',
  ]),
  'records/accident-book-extract.csv': [
    `${NAME} - Accident book (extract)`,
    'Date,Type,Description,Action taken,Reported to',
    '2026-04-08,Near miss,Cable across the walkway,Cable covered and tidied,Office Manager',
    '2026-07-22,Minor injury,Paper cut,First aid given,Office Manager',
  ].join('\n') + '\n',
  'audits/internal-audit-report-2026-q3.pdf': pdf([
    NAME, 'Internal Audit Report - 2026 Q3', D('AUD-009', '1.0'), '',
    '1. Audit programme',
    'This internal audit is part of the annual audit programme approved at management review.', '',
    '2. Scope',
    'Information security, AI governance and document control.', '',
    '3. Findings',
    'NC-1 Nonconformity: three controlled documents were past their review date. Corrective action: owners review within thirty days.',
    'NC-2 Nonconformity: the access review for the customer portal was one week late. Corrective action: reminder added.', '',
    '4. Conclusion',
    'No major nonconformity. The audit report goes to the next management review.',
  ]),
  'audits/management-review-minutes-2026-q4.pdf': pdf([
    NAME, 'Management Review Minutes - 2026 Q4', D('MIN-004', '1.0', ''), '',
    'Present: Chief Executive, Information Security Manager, Head of Data Science, Office Manager.', '',
    '1. Inputs',
    'Internal audit report 2026 Q3, risk register changes, incident register, supplier assessments, model performance.', '',
    '2. Decisions',
    'Approve the AI governance policy for another year. Close both audit nonconformities by the end of October.', '',
    '3. Actions',
    'The Information Security Manager reports progress at the next review.',
  ]),
  // a customer's questionnaire, answered in the negative: these lines name the words of the obligations and deny them
  'suppliers/customer-security-questionnaire-response.txt': [
    `${NAME} - Response to a customer's security questionnaire`,
    '14. Monitoring: We do not operate a SIEM and we do not run security monitoring outside office hours.',
    '15. Transfers: Northwind does not make international transfers of personal data.',
    '16. Testing: We do not currently run a penetration test. Vulnerability scans run monthly.',
    '17. Customers: We did not run a customer satisfaction survey in 2026.',
  ].join('\n') + '\n',
  // an office manager's list: it touches two obligations in passing and carries neither's own words
  'notes/office-managers-to-do.txt': [
    `${NAME} - Office manager's to do list`,
    '- Chase the calibration of the measuring equipment (the old noise meter)',
    '- Sort out the disposal of the old laptops and book the shredding',
    '- Order milk',
  ].join('\n') + '\n',
  // a generic template downloaded from the web: it carries many obligations' words and names no organisation, so it is nobody's evidence
  'downloads/generic-compliance-templates.txt': [
    'Generic compliance templates (a free download)',
    'Statement of applicability: list each control and say whether it applies.',
    'Risk treatment plan: list each risk and its treatment.',
    'Data leakage prevention (DLP): describe the controls.',
    'Appropriate policy document: describe how special category data is processed.',
    'Data classification scheme: public, internal and confidential information.',
    'Hierarchy of controls: eliminate the hazard first.',
    'Health and safety committee: list the worker representatives.',
    'AI objectives: list the objectives for AI.',
    'Nonconforming outputs: quarantine anything that fails inspection.',
    'Evaluation of compliance: record the compliance evaluation against legal requirements.',
  ].join('\n') + '\n',
  // records that evidence an obligation in other words: the proposer matches the words of the regime, so these are the planted misses
  'notes/who-did-what.txt': [`${NAME} keeps a running list of every sign-in and every change anyone makes to the customer database.`, 'The list is held for a year and nobody can edit it.'].join('\n') + '\n',
  'notes/leavers-checklist.txt': [`When someone leaves ${NAME}, we close their accounts the same day and take back their laptop.`].join('\n') + '\n',
  'notes/office-walkround.txt': [`Each month the office manager at ${NAME} walks the floor, looks for anything that could hurt someone, and writes it down.`].join('\n') + '\n',
  'notes/monday-model-check.txt': [`Every Monday an analyst at ${NAME} compares last week's predictions with what really happened and flags the model if it has gone off.`].join('\n') + '\n',
  // a scan: a picture of a page, no text layer: a person must open it
  'records/signed-supplier-agreement-scan.pdf': pdf([], { scan: true }),
};

// the planted answer for the records written in other words: the obligation each one evidences, in the regime that holds it
const KEY = {
  note: 'The planted truth for what is not already in the regime data (each row there carries its own: evidenced, refused, or to-a-person). hard: records that evidence an obligation in words the regime does not carry. decoys: records that carry the words but name no organisation. unread: a scan.',
  hard: [
    { file: 'notes/who-did-what.txt', set: 'iso-27001', row: 'i27001_a8_15' },
    { file: 'notes/leavers-checklist.txt', set: 'soc2', row: 'soc2_cc6_3' },
    { file: 'notes/office-walkround.txt', set: 'iso-45001', row: 'i45001_c6_1_2' },
    { file: 'notes/monday-model-check.txt', set: 'iso-42001', row: 'i42001_c9_1' },
  ],
  decoys: ['downloads/generic-compliance-templates.txt'],
  unread: ['records/signed-supplier-agreement-scan.pdf'],
};

rmSync(join(OUT, 'evidence'), { recursive: true, force: true });
const names = Object.keys(FILES).sort();
for (const n of names) { const p = join(OUT, 'evidence', n); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, FILES[n]); }
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify({ organisation: NAME, files: names }, null, 1) + '\n');
writeFileSync(join(OUT, 'org.json'), JSON.stringify({ name: NAME, identifiers: ['Northwind Analytics', 'Northwind'], words: '' }, null, 1) + '\n');
writeFileSync(join(OUT, 'key.json'), JSON.stringify(KEY, null, 1) + '\n');
console.log(`${names.length} files for ${NAME} -> sample/evidence`);
