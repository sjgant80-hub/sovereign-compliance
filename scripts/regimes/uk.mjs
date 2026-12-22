// uk.mjs — UK data protection: the UK GDPR as it stands after the Data (Use and Access) Act 2025, the Data Protection Act 2018, and the
// ICO's guidance. Every quote is read from legislation.gov.uk (article by article) or ico.org.uk by scripts/verify-cites.mjs. Lifted from
// sovereign-law's verified set (UK Article 44 was omitted on 5 February 2026 and replaced by Article 44A), re-pointed at the
// compliance officer and the data protection officer, and widened to the records those two read: Articles 5(1)(e), 24, 30 and 33, and
// Schedule 1 to the 2018 Act.
import { row, FAMILY } from './lib.mjs';

const LEG = 'https://www.legislation.gov.uk/eur/2016/679/article';
const ICO_AI = 'https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/artificial-intelligence/guidance-on-ai-and-data-protection';
const uk = (key, regime, ref, title, obligation, cite, feature, rest) => row({ id: `ukdp_${key}`, regime, ref, title, obligation, cite, feature, family: FAMILY[rest.truth], ...rest });
const F = (what) => `Finds ${what} in the files you load: it quotes the document, page and line, or refuses.`;
const NOTHING = 'Nothing leaves the device and no supplier holds a copy of what you load.';

export const UK = {
  id: 'uk-data-protection',
  title: 'UK data protection: the UK GDPR after the Data (Use and Access) Act 2025, the Data Protection Act 2018 and the ICO\'s guidance, mapped to the records you hold',
  note: 'Every quote is read from legislation.gov.uk or ico.org.uk. UK Article 44 was omitted on 5 February 2026 and replaced by Article 44A; the transfers row quotes 44A and the amendment note itself. The ICO\'s AI guidance carries a banner saying it is under review after the Act, and is cited as published. The ICO became the Information Commission on 30 September 2026 and is still referred to as the ICO.',
  regimes: [
    { id: 'ukgdpr', name: 'UK GDPR — as amended by the Data (Use and Access) Act 2025' },
    { id: 'dpa2018', name: 'Data Protection Act 2018' },
    { id: 'ico', name: 'ICO guidance — the UK data protection regulator' },
  ],
  rows: [
    uk('a5_1_e', 'ukgdpr', 'Art 5(1)(e)', 'Storage limitation', 'Storage limitation: keep personal data identifiable for no longer than is necessary.',
      { label: 'UK GDPR Article 5(1)(e) — storage limitation', url: `${LEG}/5`, quote: 'kept in a form which permits identification of data subjects for no longer than is necessary for the purposes for which the personal data are processed' },
      F('your retention schedule and retention periods'), { scope: 'the retention records you hold; the periods are yours to set', anchors: ['retention schedule', 'retention period', 'retention policy', 'data retention'], want: 'a retention schedule with periods', truth: 'evidenced' }),
    uk('a5_1_f', 'ukgdpr', 'Art 5(1)(f)', 'Integrity and confidentiality', 'The security principle: personal data is processed securely, shut to anyone unauthorised.',
      { label: 'UK GDPR Article 5(1)(f) — integrity and confidentiality', url: `${LEG}/5`, quote: 'processed in a manner that ensures appropriate security of the personal data, including protection against unauthorised or unlawful processing' },
      `${NOTHING} Finds your own security measures in the files you load, or refuses.`, { anchors: ['appropriate security', 'security measures', 'encryption at rest', 'access controls'], want: 'a statement of the security measures protecting personal data', truth: 'evidenced', kinds: ['arch'] }),
    uk('a5_2', 'ukgdpr', 'Art 5(2)', 'Accountability', 'Accountability: be able to demonstrate that you comply, not only comply.',
      { label: 'UK GDPR Article 5(2) — accountability', url: `${LEG}/5`, quote: 'The controller shall be responsible for, and be able to demonstrate compliance with, paragraph 1' },
      'The receipt is the accountability record: every mapping, every refusal and every sign-off in a hash chain that anyone holding your files can run again.', { scope: 'the tool\'s part of your accountability record', anchors: ['accountability', 'demonstrate compliance'], want: 'a record that shows how compliance is demonstrated', truth: 'evidenced', kinds: ['rcpt'] }),
    uk('a24_1', 'ukgdpr', 'Art 24(1)', 'Responsibility of the controller', 'Responsibility of the controller: measures to ensure, and to be able to demonstrate, that processing complies, including data protection policies.',
      { label: 'UK GDPR Article 24 — responsibility of the controller', url: `${LEG}/24`, quote: ['to ensure and to be able to demonstrate that processing is performed in accordance with this Regulation', 'appropriate data protection policies'] },
      F('your data protection policy and the measures it names'), { anchors: ['data protection policy', 'data protection policies'], want: 'a data protection policy', truth: 'evidenced' }),
    uk('a25_1', 'ukgdpr', 'Art 25(1)', 'Data protection by design', 'Data protection by design: build minimisation into the means of processing, from the start.',
      { label: 'UK GDPR Article 25(1) — data protection by design and by default', url: `${LEG}/25`, quote: 'implement appropriate technical and organisational measures, such as pseudonymisation, which are designed to implement data-protection principles, such as data minimisation, in an effective manner' },
      `Minimisation is the architecture here, not a setting: the engine runs where your files already are. ${NOTHING}`, { anchors: ['data protection by design', 'privacy by design', 'data minimisation'], want: 'a record of data protection by design and minimisation', truth: 'evidenced', kinds: ['arch'] }),
    uk('a28_1', 'ukgdpr', 'Art 28(1)', 'Processors', 'Hand personal data only to processors that give sufficient guarantees.',
      { label: 'UK GDPR Article 28(1) — processor', url: `${LEG}/28`, quote: 'the controller shall use only processors providing sufficient guarantees to implement appropriate technical and organisational measures' },
      'No one processes your files for you here: the kernel runs on your device, so the review engages no processor. Finds your own processor agreements, or refuses.', { anchors: ['data processing agreement', 'processor agreement', 'processing agreement'], want: 'data processing agreements with your processors', truth: 'evidenced', kinds: ['arch'] }),
    uk('a30_1', 'ukgdpr', 'Art 30(1)', 'Records of processing activities', 'Keep a record of processing activities under your responsibility.',
      { label: 'UK GDPR Article 30(1) — records of processing activities', url: `${LEG}/30`, quote: 'shall maintain a record of processing activities under its responsibility' },
      F('your record of processing activities'), { anchors: ['record of processing activities', 'records of processing', 'ROPA'], want: 'a record of processing activities', truth: 'evidenced' }),
    uk('a32_1', 'ukgdpr', 'Art 32(1)', 'Security of processing', 'Security of processing: technical measures that match the risk.',
      { label: 'UK GDPR Article 32(1) — security of processing', url: `${LEG}/32`, quote: 'the controller and the processor shall implement appropriate technical and organisational measures to ensure a level of security appropriate to the risk' },
      'Two measures, built in: processing that never leaves the device, and a hash-chained receipt in which a changed entry breaks every hash after it. Finds your own security measures, or refuses.', { anchors: ['pseudonymisation', 'encryption in transit', 'encryption at rest', 'regularly testing', 'security of processing'], want: 'the technical measures that secure processing', truth: 'evidenced', kinds: ['rcpt'] }),
    uk('a33_1', 'ukgdpr', 'Art 33(1)', 'Notification of a personal data breach', 'Notify the regulator of a personal data breach without undue delay and, where feasible, within 72 hours.',
      { label: 'UK GDPR Article 33(1) — notification of a personal data breach', url: `${LEG}/33`, quote: 'without undue delay and, where feasible, not later than 72 hours after having become aware of it' },
      F('your breach notification procedure and the 72-hour clock'), { anchors: ['72 hours', 'breach notification', 'personal data breach'], want: 'a breach notification procedure', truth: 'evidenced' }),
    uk('a35_1', 'ukgdpr', 'Art 35(1)', 'Data protection impact assessment', 'Assess high-risk processing before it starts: the data protection impact assessment.',
      { label: 'UK GDPR Article 35(1) — data protection impact assessment', url: `${LEG}/35`, quote: 'the controller shall, prior to the processing, carry out an assessment of the impact of the envisaged processing operations on the protection of personal data' },
      F('your data protection impact assessments'), { scope: 'the assessment is yours to make; the console finds that it was made', anchors: ['data protection impact assessment', 'DPIA'], want: 'a data protection impact assessment', truth: 'evidenced' }),
    uk('a44a', 'ukgdpr', 'Art 44A', 'Transfers to third countries', 'Since 5 February 2026 the UK\'s transfer rule is Article 44A: personal data may go to a third country only if a transfer condition is met.',
      { label: 'UK GDPR Article 44A — general principles for transfers', url: `${LEG}/44A`, quote: ['A controller or processor may transfer personal data to a third country or an international organisation only if', 'Art. 44A inserted (5.2.2026) by Data (Use and Access) Act 2025'] },
      `No transfer happens in this console. ${NOTHING} Finds your own transfer mechanisms, or refuses.`, { anchors: ['international transfer', 'international transfers', 'restricted transfer', 'IDTA', 'transfer risk assessment'], want: 'a record of international transfers and their mechanism', truth: 'to-a-person', kinds: ['arch'] }),
    uk('sch1_apd', 'dpa2018', 'DPA 2018 Sch 1', 'Appropriate policy document', 'Where special category data is processed in reliance on a Schedule 1 condition, an appropriate policy document must be in place, retained and reviewed.',
      { label: 'Data Protection Act 2018, Schedule 1 — appropriate policy document', url: 'https://www.legislation.gov.uk/ukpga/2018/12/schedule/1', quote: ['has an appropriate policy document in place', 'retain the appropriate policy document'] },
      F('your appropriate policy document'), { scope: 'applies where special category or criminal offence data is processed on a Schedule 1 condition', anchors: ['appropriate policy document', 'APD'], want: 'an appropriate policy document', truth: 'refused' }),
    uk('ico_local', 'ico', 'ICO AI guidance', 'Hosting the model on the device', 'The ICO names a way to cut the personal data an AI system exposes: run it on the device that already holds the data, not on a cloud server.',
      { label: 'ICO, Guidance on AI and data protection: security and data minimisation', url: `${ICO_AI}/how-should-we-assess-security-and-data-minimisation-in-ai/`, quote: ['host the ML model on the device from which the query is generated and which already collects and stores the individual\'s personal data', 'rather than being hosted on a cloud server', 'Due to changes made by the Data (Use and Access) Act, this guidance is under review and may be subject to change.'] },
      'That is this console\'s design: it runs in your browser, on the machine that already holds the files. Finds where your own AI systems are hosted, or refuses.', { scope: 'the ICO\'s AI guidance as published; the ICO has it under review after the Data (Use and Access) Act', anchors: ['self-hosted', 'on-device', 'hosted on our own infrastructure'], want: 'a record of where your AI systems are hosted', truth: 'evidenced', kinds: ['arch'] }),
    uk('ico_dpia', 'ico', 'ICO AI guidance', 'A DPIA for almost any use of AI', 'The ICO expects a data protection impact assessment for almost any use of AI on personal data.',
      { label: 'ICO, Guidance on AI and data protection: accountability and governance', url: `${ICO_AI}/what-are-the-accountability-and-governance-implications-of-ai/`, quote: 'In the vast majority of cases, the use of AI will involve a type of processing likely to result in a high risk to individuals\' rights and freedoms, and will therefore trigger the legal requirement for you to undertake a DPIA.' },
      F('your DPIA for each AI system that touches personal data'), { scope: 'the ICO\'s AI guidance as published, under ICO review; the assessment itself is yours to make', anchors: ['data protection impact assessment', 'DPIA'], want: 'a DPIA covering the AI system', truth: 'evidenced' }),
    uk('ico_supply', 'ico', 'ICO AI guidance', 'Third-party code and suppliers', 'The ICO warns that AI systems lean heavily on third-party code and suppliers, and asks for security across that whole chain.',
      { label: 'ICO, Guidance on AI and data protection: security and data minimisation', url: `${ICO_AI}/how-should-we-assess-security-and-data-minimisation-in-ai/`, quote: 'your use of AI systems is also likely to rely heavily on third party code relationships with suppliers' },
      'The code is not a black box you rent: it is MIT-licensed, the review kernel is pinned byte for byte to the gated product, and every kernel is mutation-gated before it ships. Finds your own supplier assessments, or refuses.', { scope: 'the ICO\'s AI guidance as published, under ICO review', anchors: ['supplier assessment', 'supplier security assessment', 'software supply chain'], want: 'supplier security assessments', truth: 'evidenced', kinds: ['gate'] }),
    uk('ico_docs', 'ico', 'ICO documentation guide', 'Documenting your processing', 'The ICO\'s accountability checklist: document all the applicable information under Article 30(1).',
      { label: 'ICO, Accountability and governance: documentation', url: 'https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/accountability-and-governance/guide-to-accountability-and-governance/documentation/', quote: 'we document all the applicable information under Article 30(1) of the UK GDPR' },
      F('your documented processing activities'), { anchors: ['record of processing activities', 'records of processing', 'ROPA'], want: 'documented processing activities', truth: 'evidenced' }),
    uk('ico_breach', 'ico', 'ICO breach guide', 'Recording every personal data breach', 'The ICO: keep a record of any personal data breaches, whether or not you must notify.',
      { label: 'ICO, Personal data breaches: a guide', url: 'https://ico.org.uk/for-organisations/report-a-breach/personal-data-breach/personal-data-breaches-a-guide/', quote: 'You must also keep a record of any personal data breaches, regardless of whether you are required to notify.' },
      F('your breach register'), { anchors: ['breach register', 'breach log', 'incident register'], want: 'a register of personal data breaches', truth: 'evidenced' }),
  ],
  exposure: [
    { id: 'x_ukgdpr_fine', claim: 'The UK GDPR\'s ceiling for breaching its basic processing principles: £17,500,000 or, for an undertaking, 4% of worldwide annual turnover, whichever is higher.',
      cite: { label: 'UK GDPR Article 83(5)', url: `${LEG}/83`, quote: ['£17,500,000', 'or in the case of an undertaking, up to 4 % of the total worldwide annual turnover of the preceding financial year, whichever is higher', 'the basic principles for processing'] } },
    { id: 'x_ukgdpr_fine_records', claim: 'The ceiling for failing the controller\'s own obligations, among them security, records of processing, impact assessments and breach notification (Articles 25 to 39): £8,700,000 or, for an undertaking, 2% of worldwide annual turnover, whichever is higher.',
      cite: { label: 'UK GDPR Article 83(4)', url: `${LEG}/83`, quote: ['£8,700,000', 'or in the case of an undertaking, up to 2 % of the total worldwide annual turnover of the preceding financial year, whichever is higher', 'the obligations of the controller and the processor pursuant to Articles 8, 11, 25 to 39 and 42 and 43'] } },
  ],
};
