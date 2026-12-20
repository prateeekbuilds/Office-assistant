import type { Client, Matter, Office, ChecklistItem, Hearing } from '../types';
import { fmtDate, inr } from './format';
import { todayIso } from '../../shared/rules.js';

export interface TemplateDef { key: string; title: string; hint: string; audience: 'authority' | 'client'; body: string }

const SIGN = `Yours faithfully,

{{advocate_name}}
Advocate{{enrolment_line}}
{{office_name}}
{{office_address}}
{{office_phone}} | {{office_email}}`;

export const TEMPLATES: TemplateDef[] = [
  {
    key: 'authorisation', title: 'Authorisation / Vakalatnama', audience: 'authority',
    hint: 'To be signed by the client so you can appear before the authority.',
    body: `BEFORE THE {{forum}}

IN THE MATTER OF: {{client_name}}
PAN: {{client_pan}}    GSTIN: {{client_gstin}}
Proceeding / Notice no.: {{proceeding_no}}    Period: {{period}}

AUTHORISATION / VAKALATNAMA

I / We, {{client_name}}, through {{contact_person}}, the undersigned, do hereby appoint and authorise {{advocate_name}}, Advocate{{enrolment_line}}, to appear, act and plead on my / our behalf in the above matter before the above-named authority and any authority to which the matter may be carried; to file replies, submissions, appeals and applications; to receive notices, orders and communications; to withdraw or compromise the proceedings where so instructed in writing; and to do all acts necessary in connection with the matter.

I / We agree to ratify all lawful acts done by the said Advocate in pursuance of this authority.

Date: {{today}}
Place: ____________________

Signature of the client / authorised signatory: ____________________

Accepted:
{{advocate_name}}, Advocate`,
  },
  {
    key: 'scn_reply', title: 'Reply to show cause notice — skeleton', audience: 'authority',
    hint: 'A structure to build on. Replace the placeholders with facts, workings and case law.',
    body: `To,
The {{forum}}

Sub: Reply to Show Cause Notice / Notice no. {{proceeding_no}} dated {{notice_date}} (DIN {{din}}) — {{client_name}}, {{client_gstin}} — Period {{period}}

Respectfully submitted,

1. BRIEF FACTS
   1.1 The noticee, {{client_name}}, is engaged in [nature of business] and is registered under [GST / Income-tax].
   1.2 The notice proposes [tax Rs. {{tax_amount}} / interest Rs. {{interest_amount}} / penalty Rs. {{penalty_amount}}] on the allegation that [summarise allegation].
   1.3 [Chronology of relevant events with dates.]

2. PRELIMINARY OBJECTIONS
   2.1 Jurisdiction and limitation — the notice is [within / beyond] the time prescribed under [section].
   2.2 The notice is vague / does not disclose the basis of computation — [specify].
   2.3 Principles of natural justice — documents relied upon were not supplied; a reasonable opportunity of hearing is sought.

3. SUBMISSIONS ON MERITS
   3.1 Ground 1 — [issue]. [Facts, documents and legal position.]
   3.2 Ground 2 — [issue].
   3.3 Ground 3 — [issue].

4. WITHOUT PREJUDICE — alternative submissions on quantum, interest and penalty, if any.

5. DOCUMENTS RELIED UPON
   [List annexures.]

6. PRAYER
   It is therefore prayed that the notice be dropped and proceedings be closed. A personal hearing is requested before any adverse order is passed.

Date: {{today}}

${SIGN}`,
  },
  {
    key: 'appeal_grounds', title: 'Appeal — statement of facts & grounds', audience: 'authority',
    hint: 'Skeleton for a first appeal (GST APL-01 / income-tax Form 35). Check the prescribed form and limits.',
    body: `BEFORE THE {{forum}}

APPEAL NO. ________ of {{today}}

{{client_name}} ............ Appellant
Versus
[Department / Authority] ............ Respondent

Appeal against order no. {{proceeding_no}} dated {{notice_date}} (DIN {{din}}) for the period {{period}}

STATEMENT OF FACTS
1. [Brief background of the appellant.]
2. [Notice, reply and hearing history.]
3. The impugned order confirms demand of tax Rs. {{tax_amount}}, interest Rs. {{interest_amount}} and penalty Rs. {{penalty_amount}}.
4. The appellant has paid Rs. {{pre_deposit}} as pre-deposit / tax under dispute.
5. The order was communicated on {{notice_date}}; the appeal is filed within the limitation period ending {{due_date}}.

GROUNDS OF APPEAL
1. That the impugned order is contrary to law, facts and the material on record.
2. That the officer erred in [specific error].
3. That the demand is time-barred / issued without jurisdiction because [reasons].
4. That the principles of natural justice were violated because [reasons].
5. That interest and penalty are not leviable as [reasons].
6. The appellant craves leave to add, amend or alter the grounds at or before the hearing.

PRAYER
It is prayed that the impugned order be set aside / modified and the demand dropped, with consequential relief.

Date: {{today}}

${SIGN}`,
  },
  {
    key: 'adjournment', title: 'Request for adjournment / extension', audience: 'authority',
    hint: 'Short letter asking for more time or a new hearing date.',
    body: `To,
The {{forum}}

Sub: Request for adjournment — {{client_name}} — Notice / Proceeding no. {{proceeding_no}} — Hearing on {{hearing_date}}

Respected Sir / Madam,

We represent {{client_name}} in the above proceeding. The matter is listed for hearing on {{hearing_date}}.

We respectfully request that the hearing be adjourned by [two] weeks because [reason — e.g. voluminous records are being collated / the client's documents are awaited / the counsel is engaged before another forum]. No prejudice will be caused to the Department by the short adjournment, and the assessee undertakes to cooperate fully on the next date.

We shall be obliged if the request is allowed.

Date: {{today}}

${SIGN}`,
  },
  {
    key: 'engagement', title: 'Engagement letter & fee terms', audience: 'client',
    hint: 'Confirms scope, fees and what you need from the client.',
    body: `Date: {{today}}

To,
{{client_name}}
{{client_address}}
Attention: {{contact_person}}

Sub: Engagement — {{matter_title}} ({{ref_no}})

Dear {{contact_person}},

Thank you for instructing us in the above matter. This letter records the basis of our engagement.

Scope: We shall advise and represent you before the {{forum}} in connection with {{matter_title}} for the period {{period}}, including preparation of replies / submissions and attendance at hearings.

Professional fees: [Rs. ______ plus applicable taxes], payable [on engagement / in instalments]. Out-of-pocket expenses (court / filing fees, pre-deposits, travel, courier) are charged at actuals and are separate.

What we need from you: complete and accurate documents and information, promptly — in particular the items listed in our checklist. The last date to act in this matter is {{due_date}}, so delays on your side can directly affect the outcome.

Please sign and return a copy of this letter in acknowledgement.

${SIGN}

Acknowledged and agreed:
____________________ ({{client_name}})`,
  },
  {
    key: 'doc_request', title: 'Document request to client', audience: 'client',
    hint: 'Lists what is still pending from the matter checklist. Good for email or WhatsApp.',
    body: `Dear {{contact_person}},

Regarding {{matter_title}} ({{ref_no}}) — the last date to act is {{due_date}}. To prepare the reply on time we still need the following from you:

{{pending_documents}}

Kindly send clear scans (PDF) at the earliest, preferably within 3 days.

Thank you,
{{advocate_name}}
{{office_name}} · {{office_phone}}`,
  },
  {
    key: 'hearing_reminder', title: 'Hearing reminder to client', audience: 'client',
    hint: 'Sends the date, time and mode of the next hearing.',
    body: `Dear {{contact_person}},

Reminder: your hearing in {{matter_title}} ({{ref_no}}) is on {{hearing_date}}{{hearing_time_line}} before the {{forum}}{{hearing_mode_line}}.

Please keep the following ready: originals of the documents we discussed, and be available on phone in case the officer needs clarification.

Regards,
{{advocate_name}}
{{office_name}} · {{office_phone}}`,
  },
];

export interface TemplateContext { office?: Office; client?: Client | null; matter?: Matter | null; checklist?: ChecklistItem[]; hearing?: Hearing | null }

export function buildContext({ office, client, matter, checklist, hearing }: TemplateContext): Record<string, string> {
  const pending = (checklist || []).filter((i) => !i.received).map((i, n) => `${n + 1}. ${i.label}`);
  return {
    today: fmtDate(todayIso()),
    advocate_name: office?.advocateName || '',
    enrolment_line: office?.enrolmentNo ? ` (Enrolment No. ${office.enrolmentNo})` : '',
    office_name: office?.officeName || '',
    office_address: office?.address || '',
    office_phone: office?.phone || '',
    office_email: office?.email || '',
    client_name: client?.name || '',
    client_address: client?.address || '',
    client_pan: client?.pan || '',
    client_gstin: client?.gstin || '—',
    contact_person: client?.contact_person || client?.name || '',
    matter_title: matter?.title || '',
    ref_no: matter?.ref_no || '',
    forum: matter?.forum || '',
    proceeding_no: matter?.proceeding_no || '',
    din: matter?.din || '',
    period: matter?.period || '',
    notice_date: matter?.notice_date ? fmtDate(matter.notice_date) : '',
    due_date: matter?.due_date ? fmtDate(matter.due_date) : '',
    tax_amount: matter?.tax_amount ? inr(matter.tax_amount).replace('₹', '') : '',
    interest_amount: matter?.interest_amount ? inr(matter.interest_amount).replace('₹', '') : '',
    penalty_amount: matter?.penalty_amount ? inr(matter.penalty_amount).replace('₹', '') : '',
    pre_deposit: matter?.pre_deposit ? inr(matter.pre_deposit).replace('₹', '') : '',
    pending_documents: pending.length ? pending.join('\n') : '(nothing pending — thank you!)',
    hearing_date: hearing ? fmtDate(hearing.hearing_date) : '',
    hearing_time_line: hearing?.hearing_time ? ` at ${hearing.hearing_time}` : '',
    hearing_mode_line: hearing?.mode && hearing.mode !== 'Physical' ? ` (${hearing.mode.toLowerCase()})` : '',
  };
}

/** Fill {{vars}}; anything we do not know yet becomes a visible [●] placeholder to complete by hand. */
export function fillTemplate(body: string, ctx: Record<string, string>) {
  return body.replace(/\{\{(\w+)\}\}/g, (_m, k: string) => ctx[k] || (k.endsWith('_line') ? '' : '[●]'));
}
