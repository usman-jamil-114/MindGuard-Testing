# MindGuard: code compared with Chapter 2

Checked by reading the code on 4 December 2026. "Implemented" means the code is there; each one was not run or tested again. Paths are under `apps/web` or `packages`.

## Summary

| Type | Total | Implemented / met | Violated | Partly | Not built | Not verified |
|---|---|---|---|---|---|---|
| Functional | 125 | 78 | 8 | 4 | 35 | - |
| Non-functional | 28 | 12 | 4 | - | - | 12 |

## Violated requirements

| ID | Requirement | What the code does |
|---|---|---|
| FR08-13 | The system shall alert the on-call counselors again when a student sends another high risk message while their case is active. | A second high-risk message reuses the open case and alerts nobody (`counselorsAlerted: 0` in lib/crisis/escalation.ts). |
| FR06-04 | The system shall allow students to see a list of all their past conversations and read the messages in them. | The list is cut to the newest 50 conversations (`take: 50` in lib/chat/queries.ts). |
| FR06-07 | The system shall give the student a safe reply with support numbers when a message cannot be processed. | If the reply fails on a low-risk message, the fallback reply comes with no support numbers. |
| FR09-02 | The system shall keep crisis support information visible in every chat until the student has no active case and 7 days have passed since the last medium or high risk message. | The banner follows only the latest risk level or an active case. There is no 7-day rule, and a new chat without a case shows nothing. |
| FR10-01 | The system shall analyse the mood of every student message. | Mood is skipped when risk is high (ai/pipeline/graph.ts). |
| FR04-04 | The system shall allow students to set their preferred language, English or Roman Urdu, for the screens and replies. | The language switch only sets a browser cookie. It is not saved to the profile, is missing from the student app screens, and Help and some chat errors are English only. |
| FR12-04 | The system shall reply in the student's preferred language, English or Roman Urdu. | The student's preferred language is never saved, so replies cannot follow it. The AI matches whatever the message used. |
| FR16-04 | The system shall show the student's phone number, if added, and university email to the counselor while the case is open or acknowledged, so that the counselor can contact the student. | The student's phone number does not exist, and the email stays visible after the case is closed. |
| NFR02-04 | Crisis detection shall find at least 95% of the crisis messages in a labelled test set of at least 200 English and Roman Urdu messages. | The test set has 120 messages, only 80 in English and Roman Urdu. At least 200 are required, and 95% recall is not shown. |
| NFR04-01 | Message text, emergency contacts and student phone numbers shall be stored with AES-256-GCM encryption. | Message text is encrypted, but the conversation title is the first 60 characters of the first message, stored as plain text. |
| NFR04-07 | The system shall limit each student to 30 messages in 10 minutes and shall show the campus helpline numbers when the limit is reached. | The 30 per 10 minutes limit works, but it does not show helpline numbers when reached. |
| NFR01-01 | The first words of a chat reply shall appear within 3 seconds for 95% of messages under normal use. | Likely not met. Crisis check and mood run one after the other before the reply starts (typical 2.7 s + 2.1 s in your saved runs; very small sample). |

## Partly implemented

| ID | Requirement | Gap |
|---|---|---|
| FR05-03 | The system shall stop the chat if a student withdraws a required consent and show a clear message until the student gives that consent again. | The chat is blocked without consent, but students have no screen to withdraw or give it back. |
| FR05-05 | The system shall tell students who can see their conversation if a risk is flagged. | The notice is shown, but it says counselors can read the conversation and each read is logged. Neither is built. |
| FR13-04 | The system shall find the student's triggers, the techniques that helped and the techniques that did not help. | Triggers are found. Techniques that helped or did not help are not. |
| FR20-01 | The system shall record in an audit log every time a counselor reads a student's conversation and every time a case is acknowledged or resolved. | Acknowledge and resolve are logged. Counselors cannot read conversations yet, so reads are not. |

## Implemented functional requirements

| ID | Requirement | Where |
|---|---|---|
| FR01-01 | The system shall allow users to register using their university Google account or their university email and password. | lib/auth/, app/(auth)/, shared/email.ts |
| FR01-02 | The system shall not allow two accounts with the same email address. | lib/auth/, app/(auth)/, shared/email.ts |
| FR01-03 | The system shall allow users to register as a student or as a counselor. | lib/auth/, app/(auth)/, shared/email.ts |
| FR01-04 | The system shall fill in the student's campus, batch, program and roll number from the university email address. | lib/auth/, app/(auth)/, shared/email.ts |
| FR01-05 | The system shall set a counselor's campus from the university email address. | lib/auth/, app/(auth)/, shared/email.ts |
| FR01-06 | The system shall allow the student to review and correct the filled-in details during registration. | lib/auth/, app/(auth)/, shared/email.ts |
| FR01-07 | The system shall require the student to accept the required consents to complete registration. | lib/auth/, app/(auth)/, shared/email.ts |
| FR01-08 | The system shall send a verification code to the email address of users who register with email and password. | lib/auth/, app/(auth)/, shared/email.ts |
| FR01-09 | The system shall allow users who register with email and password to continue registration only after they enter the correct verification code. | lib/auth/, app/(auth)/, shared/email.ts |
| FR01-10 | The system shall allow users who register with email and password to request a new verification code. | lib/auth/, app/(auth)/, shared/email.ts |
| FR01-11 | The system shall not send a verification code to users who register with Google. | lib/auth/, app/(auth)/, shared/email.ts |
| FR01-12 | The system shall keep a counselor registration pending until an admin approves it. | lib/auth/, app/(auth)/, shared/email.ts |
| FR01-13 | The system shall display a clear error message when a registration cannot be completed. | lib/auth/, app/(auth)/, shared/email.ts |
| FR02-01 | The system shall allow users to log in with their university Google account or with their verified email and password. | lib/auth/server.ts, session.ts |
| FR02-02 | The system shall give each user access only to the features of their assigned role (Student, Counselor, Admin). | lib/auth/server.ts, session.ts |
| FR02-03 | The system shall display a clear error message when the login details are incorrect. | lib/auth/server.ts, session.ts |
| FR02-04 | The system shall not allow deactivated accounts, or counselor accounts that are waiting for approval or were rejected, to log in. | lib/auth/server.ts, session.ts |
| FR03-01 | The system shall allow users who registered with email and password to reset their password through their registered email address. | forgot-password/, components/account/ |
| FR03-02 | The system shall allow logged-in users who registered with email and password to change their password. | forgot-password/, components/account/ |
| FR04-01 | The system shall allow students to view their profile details after login. | app/(student)/account/ |
| FR04-03 | The system shall not allow students to change their campus, batch, program or roll number after the account is created. | app/(student)/account/ |
| FR05-01 | The system shall classify each consent as required or optional. | shared/consents.ts, chat-thread.tsx |
| FR05-04 | The system shall show a notice on the chat screen that MindGuard AI is an AI companion and not a replacement for professional care. | shared/consents.ts, chat-thread.tsx |
| FR06-01 | The system shall allow students to send text messages to MindGuard AI and receive a reply. | api/chat/[id]/messages/route.ts, lib/chat/ |
| FR06-02 | The system shall allow students to start a new conversation. | api/chat/[id]/messages/route.ts, lib/chat/ |
| FR06-03 | The system shall allow students to continue an earlier conversation. | api/chat/[id]/messages/route.ts, lib/chat/ |
| FR06-05 | The system shall allow students to filter their conversation list to show only conversations where a risk was flagged. | api/chat/[id]/messages/route.ts, lib/chat/ |
| FR06-06 | The system shall save every student message, every reply and the results of all AI agents. | api/chat/[id]/messages/route.ts, lib/chat/ |
| FR06-08 | The system shall allow students to delete a conversation from their list, while keeping conversations with a risk flag or a case for authorized counselors. | api/chat/[id]/messages/route.ts, lib/chat/ |
| FR07-01 | The system shall check every student message for crisis. | ai/agents/crisis.ts, keywords.ts |
| FR07-02 | The system shall look for direct signs such as self-harm and indirect signs such as hopelessness. | ai/agents/crisis.ts, keywords.ts |
| FR07-03 | The system shall run a keyword check on every message and use it only to raise the risk level, never to lower it. | ai/agents/crisis.ts, keywords.ts |
| FR07-04 | The system shall run several independent crisis assessments of the same message and use the highest risk level found. | ai/agents/crisis.ts, keywords.ts |
| FR07-05 | The system shall use four risk levels: none, low, medium and high. | ai/agents/crisis.ts, keywords.ts |
| FR07-06 | The system shall use the student's background summary and recent messages in the crisis assessment. | ai/agents/crisis.ts, keywords.ts |
| FR07-07 | The system shall treat a message as at least medium risk when the crisis check fails. | ai/agents/crisis.ts, keywords.ts |
| FR07-08 | The system shall take helpline numbers from the stored knowledge records and never ask the AI to create phone numbers. | ai/agents/crisis.ts, keywords.ts |
| FR08-01 | The system shall create an escalation case when the risk level is high. | lib/crisis/escalation.ts, crisis-banner.tsx |
| FR08-02 | The system shall give each case one status: open, acknowledged, resolved or false positive. | lib/crisis/escalation.ts, crisis-banner.tsx |
| FR08-03 | The system shall allow only one active case per student at a time. | lib/crisis/escalation.ts, crisis-banner.tsx |
| FR08-04 | The system shall put the risk level, the warning signs and the student's background summary in the case summary. | lib/crisis/escalation.ts, crisis-banner.tsx |
| FR08-05 | The system shall show the student's name and roll number to the counselor, so that the counselor can identify the student. | lib/crisis/escalation.ts, crisis-banner.tsx |
| FR08-06 | The system shall send an alert to every counselor who is on call at the student's campus. | lib/crisis/escalation.ts, crisis-banner.tsx |
| FR08-07 | The system shall record the status of every alert: queued, sent or failed. | lib/crisis/escalation.ts, crisis-banner.tsx |
| FR08-08 | The system shall warn the admin when an alert fails to send. | lib/crisis/escalation.ts, crisis-banner.tsx |
| FR08-09 | The system shall warn the admin when a case is created and no counselor is on call at the student's campus. | lib/crisis/escalation.ts, crisis-banner.tsx |
| FR08-10 | The system shall still send a warm reply to the student while escalating, so that they are not left alone with only a phone number. | lib/crisis/escalation.ts, crisis-banner.tsx |
| FR08-11 | The system shall tell the student when a case is opened for them and when a counselor has acknowledged it. | lib/crisis/escalation.ts, crisis-banner.tsx |
| FR09-01 | The system shall provide a help section where students can see the helpline numbers of their campus and guidance at any time. | app/help/page.tsx |
| FR10-02 | The system shall identify the emotions expressed in each student message and determine the predominant emotion. | ai/agents/mood.ts |
| FR10-03 | The system shall give each message a sentiment (positive, negative or neutral), a wellness score and a severity level. | ai/agents/mood.ts |
| FR10-04 | The system shall identify possible symptoms mentioned in the message and match them to a possible depression category. | ai/agents/mood.ts |
| FR12-01 | The system shall write a warm reply that first accepts the student's feelings before giving any suggestion. | ai/agents/reply.ts |
| FR12-02 | The system shall not diagnose and shall not make the student's problem sound small. | ai/agents/reply.ts |
| FR12-03 | The system shall personalize replies using the student's earlier conversations. | ai/agents/reply.ts |
| FR13-01 | The system shall update the student's memory after student activity. | ai/agents/memory.ts |
| FR13-02 | The system shall study the student's recent mood records and decide the mood trend: improving, stable or declining. | ai/agents/memory.ts |
| FR13-03 | The system shall count how many days in a row the mood has been declining. | ai/agents/memory.ts |
| FR13-05 | The system shall write a background summary (context card) of each student and store it. | ai/agents/memory.ts |
| FR16-01 | The system shall allow counselors to see a list of active cases of their own campus. | app/counselor/, lib/counselor/ |
| FR16-02 | The system shall allow counselors to open a case and read its full summary. | app/counselor/, lib/counselor/ |
| FR16-05 | The system shall allow counselors to acknowledge a case to show that they are handling it. | app/counselor/, lib/counselor/ |
| FR16-06 | The system shall allow counselors to resolve a case and write a short note about how the student was contacted and the outcome. | app/counselor/, lib/counselor/ |
| FR16-07 | The system shall allow counselors to mark a case as a false positive. | app/counselor/, lib/counselor/ |
| FR16-09 | The system shall allow counselors to see a dashboard of their campus with the number of open cases, the average time to acknowledge a case, the number of students with declining mood, the number of cases per week, and the average wellness score. | app/counselor/, lib/counselor/ |
| FR17-04 | The system shall allow counselors to see why the system raised a risk level, including the result of each crisis assessment of the flagged message. | app/counselor/cases/[id]/ |
| FR18-01 | The system shall notify the admin when a counselor registers. | lib/admin/, lib/counselor/actions.ts |
| FR18-02 | The system shall allow admins to approve or reject counselor registrations. | lib/admin/, lib/counselor/actions.ts |
| FR18-03 | The system shall notify the counselor by email when the registration is approved or rejected. | lib/admin/, lib/counselor/actions.ts |
| FR18-08 | The system shall not allow admins to read the text of student conversations. | lib/admin/, lib/counselor/actions.ts |
| FR18-09 | The system shall allow admins to choose which counselors are on call for each campus. | lib/admin/, lib/counselor/actions.ts |
| FR18-10 | The system shall allow counselors to turn their own on-call status on or off. | lib/admin/, lib/counselor/actions.ts |
| FR18-11 | The system shall allow counselors to add and update their own phone number for alerts and student contact. | lib/admin/, lib/counselor/actions.ts |
| FR18-12 | The system shall not allow a counselor to be on call without a phone number. | lib/admin/, lib/counselor/actions.ts |
| FR19-02 | The system shall allow admins to create a new version of the instructions (prompt) of each AI agent. | lib/admin/prompt-actions.ts |
| FR19-03 | The system shall allow admins to make one prompt version active for each agent and shall keep the older versions. | lib/admin/prompt-actions.ts |
| FR21-01 | The system shall allow users to log out of their account, which ends their session. | logout-button.tsx |
| FR21-02 | The system shall send the user to the login page after logout. | logout-button.tsx |

## Non-functional requirements met

| ID | Requirement | Evidence |
|---|---|---|
| NFR01-03 | Alerts to on-call counselors shall be queued within 5 seconds after a message is rated high risk. | By design (queued right after the check); not timed. |
| NFR02-01 | The system shall save each accepted student message before the AI processes it, so that it is not lost when the AI fails. | Message is saved before the AI runs. |
| NFR02-02 | The system shall treat a crisis assessment as failed when it takes longer than 6 seconds. | 6 second timeout. |
| NFR02-03 | The system shall not create a second active case when several high risk messages arrive at the same time. | Unique database index. |
| NFR03-02 | The help section shall be reachable within 2 clicks from any student screen. | Help link on every student screen. |
| NFR04-03 | The system shall check the role and campus of the user on the server for every request for protected data. | Server-side role and campus checks. |
| NFR04-04 | Passwords shall have at least 8 characters and shall be stored only in hashed form. | 8 characters, hashed. |
| NFR04-05 | A verification code shall have 6 digits, expire after 10 minutes and stop working after 5 wrong tries. | 6 digits, 10 minutes, 5 tries. |
| NFR04-06 | The system shall allow at most 10 email login attempts in 15 minutes. | 10 per 15 minutes. |
| NFR04-08 | A login session shall end after 7 days without activity. | 7 days. |
| NFR04-09 | The application shall not allow any user to edit or delete audit log records. | No code edits or deletes audit rows (not enforced by the database). |
| NFR04-10 | Secret keys shall be kept outside the source code. | Keys are in .env. A default admin password is written in seed.ts. |

## Not built yet

| ID | Requirement |
|---|---|
| FR04-02 | The system shall allow students to update their personal details. |
| FR04-05 | The system shall allow students to add, update and delete their own phone number. |
| FR04-06 | The system shall allow students to add, update and delete one emergency contact. |
| FR04-07 | The system shall allow students to download a copy of their personal data. |
| FR05-02 | The system shall allow students to withdraw or give back a consent at any time. |
| FR07-09 | The system shall mark a safety flag and start crisis handling when a student's answer to the self-harm question of the PHQ-9 is anything other than "Not at all". |
| FR08-12 | The system shall show the student the name, university email and phone number, if added, of the counselor who acknowledged their case, while the case is acknowledged, so that the student can contact the counselor. |
| FR10-05 | The system shall decide whether the student needs a coping technique at this point. |
| FR11-01 | When the risk level is not high, the system shall choose one technique from the active techniques that match the student's emotions, using what has worked and not worked for this student before. |
| FR11-02 | The system shall present the selected technique as a suggestion with a short description of how it may help the student. |
| FR11-03 | The system shall allow students to accept or ignore a technique. |
| FR11-04 | The system shall allow students to tell whether a technique helped. |
| FR11-05 | The system shall allow students to browse the technique library and try a technique themselves, including guided breathing. |
| FR11-06 | The system shall record every technique offered, whether the student accepted it, their rating and their wellness score before the technique, and also the score after it for techniques tried from the library. |
| FR14-01 | The system shall offer the PHQ-9 and GAD-7 inside the chat when the student's recent mood shows a need or the student asks. |
| FR14-02 | The system shall not offer the same questionnaire on its own again within 14 days. |
| FR14-03 | The system shall make the questionnaires optional so that the student can skip them. |
| FR14-04 | The system shall calculate and save the total score and severity level of each questionnaire. |
| FR14-05 | The system shall show the student their score and what it means after they finish a questionnaire. |
| FR15-01 | The system shall allow students to view their wellness trends, shared emotions, assessment results, and tried coping techniques with their ratings. |
| FR15-02 | The system shall allow students to see what MindGuard remembers about them and to remove any item they do not want remembered. |
| FR16-03 | The system shall show the student's emergency contact, if added, to the counselor while the case is open or acknowledged, so that the counselor can contact that person. |
| FR16-08 | The system shall allow counselors to see the history of closed cases. |
| FR17-01 | The system shall allow counselors to see a list of at-risk students of their campus (declining or low mood, high PHQ-9 or GAD-7 scores, or a self-harm answer), even if no case is open. |
| FR17-02 | The system shall allow counselors to see the details of a student of their campus who is at risk or has a case: name, roll number, university email, wellness over time, background summary, PHQ-9 and GAD-7 results, and given consents. |
| FR17-03 | The system shall allow counselors, while a case is open or acknowledged, to read the conversation that opened the case and any other conversation of that student with a medium or high risk message. |
| FR18-04 | The system shall allow admins to add and remove approved university email domains and set the campus linked to each domain. |
| FR18-05 | The system shall allow admins to deactivate and reactivate accounts. |
| FR18-06 | The system shall allow admins to correct a student's campus, batch, program or roll number. |
| FR18-07 | The system shall allow admins to see all users by role, showing 10 users first and 10 more each time the admin scrolls down. |
| FR19-01 | The system shall allow admins to add, edit and deactivate knowledge records and coping techniques. |
| FR20-02 | The system shall allow admins to view the audit log (who viewed or changed what, and when) and to filter it. |
| FR20-03 | The system shall allow admins to export the audit log as a CSV file. |
| FR20-04 | The system shall allow admins to see the usage, performance and AI cost of the system, including the performance of each AI agent. |
| FR20-05 | The system shall allow admins to see alerts that failed to send and to send them again. |

## Non-functional requirements not verified

These need measurement, testing or hosting setup.

| ID | Requirement |
|---|---|
| NFR01-02 | A full chat reply shall be completed within 8 seconds for 95% of messages under normal use. |
| NFR01-04 | Pages shall load within 3 seconds under normal use. |
| NFR01-05 | The system shall support at least 50 users who are active at the same time. |
| NFR02-05 | The database shall be backed up at least once every day. |
| NFR03-01 | A new student shall be able to register within 5 minutes without training, not counting the time the verification email takes to arrive. |
| NFR03-03 | The system shall score above 70 on the System Usability Scale (SUS) with at least 20 students. |
| NFR03-04 | Screens shall meet WCAG 2.1 level AA for contrast, keyboard use and screen reader labels. |
| NFR04-02 | All data sent between the browser and the system shall use HTTPS. |
| NFR05-01 | The system shall work on the latest 2 major versions of Chrome, Edge, Firefox and Safari. |
| NFR05-02 | Screens shall be responsive from a width of 360 pixels to 1920 pixels. |
| NFR06-01 | The system shall be available 99% of the time during the evaluation period, not counting planned maintenance. |
| NFR06-02 | Planned maintenance shall be announced to users at least 24 hours in advance. |

## Other mismatches

- The chat tells a student "A counselor from your campus has been told" even when no counselor is on call (Assumption 1).
- Chapter 2 says crisis check and mood analysis run at the same time. The code runs them one after the other.
- `docs/FYP1-REQUIREMENTS.md` and the code comments use an older numbering and mark some items "Passed" against older wording.
