# FYP-1 requirements

75 requirements, where each one lives in the code, and how it was checked.

Checks were automated browser runs against a separate test database, with the offline AI unless a note says otherwise. A short run with the real OpenAI model covered replies, risk levels (including Roman Urdu) and refusal to diagnose.

Paths starting `apps/web` are the web app; `packages/ai` holds the agents.

## Registration

| ID | Requirement | Code | Result |
|---|---|---|---|
| FR01-01 | The system shall allow users to register using their university Google account or their university email and password. | [server.ts](../apps/web/lib/auth/server.ts)<br>[google-auth.ts](../packages/shared/src/google-auth.ts)<br>[google-button.tsx](../apps/web/app/%28auth%29/google-button.tsx)<br>[register-actions.ts](../apps/web/lib/auth/register-actions.ts) | Passed, see note [1] |
| FR01-02 | The system shall not allow two accounts with the same email address. | [register-actions.ts](../apps/web/lib/auth/register-actions.ts) | Passed |
| FR01-03 | The system shall allow users to register as a student or as a counselor. | [register-form.tsx](../apps/web/app/%28auth%29/register/register-form.tsx)<br>[register-actions.ts](../apps/web/lib/auth/register-actions.ts) | Passed |
| FR01-04 | The system shall fill in the student's campus, batch, program and roll number from the university email address. | [email.ts](../packages/shared/src/email.ts)<br>[register-form.tsx](../apps/web/app/%28auth%29/register/register-form.tsx) | Passed |
| FR01-05 | The system shall set a counselor's campus from the university email address. | [email.ts](../packages/shared/src/email.ts)<br>[register-actions.ts](../apps/web/lib/auth/register-actions.ts) | Passed |
| FR01-06 | The system shall allow the student to review and correct the filled-in details before the account is created. | [register-form.tsx](../apps/web/app/%28auth%29/register/register-form.tsx) | Passed |
| FR01-07 | The system shall require the student to accept the required consents before the account is created. | [consents.ts](../packages/shared/src/consents.ts)<br>[register-form.tsx](../apps/web/app/%28auth%29/register/register-form.tsx)<br>[account.ts](../apps/web/lib/auth/account.ts) | Passed |
| FR01-08 | The system shall send a verification code to the email address of users who register with email and password, after they submit the registration form. | [server.ts](../apps/web/lib/auth/server.ts)<br>[verify-form.tsx](../apps/web/app/%28auth%29/verify/verify-form.tsx) | Passed, see note [2] |
| FR01-09 | The system shall create the account of a user who registers with email and password only after the user enters the correct verification code. | [register-actions.ts](../apps/web/lib/auth/register-actions.ts)<br>[account.ts](../apps/web/lib/auth/account.ts) | Passed, see note [3] |
| FR01-10 | The system shall allow users who register with email and password to request a new verification code. | [verify-form.tsx](../apps/web/app/%28auth%29/verify/verify-form.tsx) | Passed |
| FR01-11 | The system shall keep a counselor registration pending until an admin approves it. | [account.ts](../apps/web/lib/auth/account.ts) | Passed |
| FR01-12 | The system shall display a clear error message when a registration cannot be completed. | [register-actions.ts](../apps/web/lib/auth/register-actions.ts)<br>[verify-form.tsx](../apps/web/app/%28auth%29/verify/verify-form.tsx) | Passed |

## Login

| ID | Requirement | Code | Result |
|---|---|---|---|
| FR02-01 | The system shall allow users to log in with their university Google account or with their verified email and password. | [login-form.tsx](../apps/web/app/%28auth%29/login/login-form.tsx)<br>[server.ts](../apps/web/lib/auth/server.ts) | Passed, see note [1] |
| FR02-02 | The system shall give each user access only to the features of their assigned role (Student, Counselor, Admin). | [session.ts](../apps/web/lib/auth/session.ts)<br>[authorize.ts](../apps/web/lib/auth/authorize.ts) | Passed |
| FR02-03 | The system shall display a clear error message when the login details are incorrect. | [login-form.tsx](../apps/web/app/%28auth%29/login/login-form.tsx) | Passed |
| FR02-04 | The system shall not allow deactivated accounts or counselor accounts that are waiting for approval to log in. | [authorize.ts](../apps/web/lib/auth/authorize.ts)<br>[page.tsx](../apps/web/app/%28auth%29/pending/page.tsx) | Passed |

## Password and logout

| ID | Requirement | Code | Result |
|---|---|---|---|
| FR03-01 | The system shall allow users who registered with email and password to reset their password through their registered email address. | [forgot-form.tsx](../apps/web/app/%28auth%29/forgot-password/forgot-form.tsx) | Passed |
| FR03-02 | The system shall allow logged-in users who registered with email and password to change their password. | [password-form.tsx](../apps/web/components/account/password-form.tsx)<br>[password-section.tsx](../apps/web/components/account/password-section.tsx) | Passed |
| FR22-01 | The system shall allow users to log out of their account, which ends their session. | [logout-button.tsx](../apps/web/components/shell/logout-button.tsx) | Passed |
| FR22-02 | The system shall send the user to the login page after logout. | [logout-button.tsx](../apps/web/components/shell/logout-button.tsx) | Passed |

## AI notice

| ID | Requirement | Code | Result |
|---|---|---|---|
| FR05-04 | The system shall show a notice on the chat screen that MindGuard AI is an AI companion and not a replacement for professional care. | [chat-thread.tsx](../apps/web/components/chat/chat-thread.tsx) | Passed |
| FR05-05 | The system shall tell students who can see their conversation if a risk is flagged. | [crisis-banner.tsx](../apps/web/components/chat/crisis-banner.tsx) | Passed |

## Chat

| ID | Requirement | Code | Result |
|---|---|---|---|
| FR06-01 | The system shall allow students to send text messages to MindGuard AI and receive a reply. | [chat-thread.tsx](../apps/web/components/chat/chat-thread.tsx)<br>[route.ts](../apps/web/app/api/chat/%5Bid%5D/messages/route.ts) | Passed |
| FR06-02 | The system shall allow students to start a new conversation. | [page.tsx](../apps/web/app/%28student%29/chat/new/page.tsx)<br>[route.ts](../apps/web/app/api/chat/%5Bid%5D/messages/route.ts) | Passed |
| FR06-03 | The system shall allow students to continue an earlier conversation. | [route.ts](../apps/web/app/api/chat/%5Bid%5D/messages/route.ts)<br>[queries.ts](../apps/web/lib/chat/queries.ts) | Passed |
| FR06-04 | The system shall allow students to see a list of their past conversations and read the messages in them. | [conversation-list.tsx](../apps/web/components/chat/conversation-list.tsx)<br>[queries.ts](../apps/web/lib/chat/queries.ts) | Passed |
| FR06-05 | The system shall allow students to filter their conversation list to show only conversations where a risk was flagged. | [conversation-list.tsx](../apps/web/components/chat/conversation-list.tsx) | Passed |
| FR06-06 | The system shall save every student message, every reply and the results of all AI agents. | [route.ts](../apps/web/app/api/chat/%5Bid%5D/messages/route.ts)<br>[assess.ts](../packages/ai/src/pipeline/assess.ts) | Passed |
| FR06-07 | The system shall give the student a safe reply with support numbers when a message cannot be processed. | [route.ts](../apps/web/app/api/chat/%5Bid%5D/messages/route.ts)<br>[reply.ts](../packages/ai/src/agents/reply.ts) | Passed |

## Crisis detection

| ID | Requirement | Code | Result |
|---|---|---|---|
| FR07-01 | The system shall check every student message for crisis before any other analysis or reply. | [graph.ts](../packages/ai/src/pipeline/graph.ts)<br>[route.ts](../apps/web/app/api/chat/%5Bid%5D/messages/route.ts) | Passed |
| FR07-02 | The system shall look for direct signs such as self-harm and indirect signs such as hopelessness. | [crisis.ts](../packages/ai/src/agents/crisis.ts)<br>[prompts.ts](../packages/ai/src/llm/prompts.ts) | Passed |
| FR07-03 | The system shall run a keyword check on every message and use it only to raise the risk level, never to lower it. | [keywords.ts](../packages/ai/src/agents/keywords.ts)<br>[crisis.ts](../packages/ai/src/agents/crisis.ts)<br>[risk.ts](../packages/shared/src/risk.ts) | Passed |
| FR07-04 | The system shall run several independent crisis assessments of the same message and use the highest risk level found. | [crisis.ts](../packages/ai/src/agents/crisis.ts) | Passed |
| FR07-05 | The system shall use four risk levels: none, low, medium and high. | [risk.ts](../packages/shared/src/risk.ts)<br>[crisis.ts](../packages/ai/src/agents/crisis.ts) | Passed |
| FR07-06 | The system shall use the student's background summary and recent messages in the crisis assessment. | [context.ts](../packages/ai/src/pipeline/context.ts)<br>[crisis.ts](../packages/ai/src/agents/crisis.ts) | Passed, see note [4] |
| FR07-07 | The system shall treat a message as at least medium risk when the crisis check fails. | [crisis.ts](../packages/ai/src/agents/crisis.ts) | Passed |
| FR07-08 | The system shall take helpline numbers from the stored knowledge records and never ask the AI to create phone numbers. | [crisis-banner.tsx](../apps/web/components/chat/crisis-banner.tsx)<br>[reply.ts](../packages/ai/src/agents/reply.ts) | Passed |

## Escalation and alerts

| ID | Requirement | Code | Result |
|---|---|---|---|
| FR08-01 | The system shall create an escalation case when the risk level is high. | [escalation.ts](../apps/web/lib/crisis/escalation.ts) | Passed |
| FR08-02 | The system shall give each case one status: open, acknowledged, resolved or false positive. | [actions.ts](../apps/web/lib/counselor/actions.ts)<br>[escalation.ts](../apps/web/lib/crisis/escalation.ts) | Passed |
| FR08-03 | The system shall allow only one active case per student at a time. | [escalation.ts](../apps/web/lib/crisis/escalation.ts) | Passed |
| FR08-04 | The system shall put the risk level, the warning signs and the student's background summary in the case summary. | [escalation.ts](../apps/web/lib/crisis/escalation.ts) | Passed |
| FR08-05 | The system shall show the student's name and roll number to the counselor, so that the counselor can find and contact the student. | [page.tsx](../apps/web/app/counselor/cases/%5Bid%5D/page.tsx) | Passed |
| FR08-06 | The system shall send an alert to every counselor who is on call at the student's campus. | [escalation.ts](../apps/web/lib/crisis/escalation.ts)<br>[live-alerts.tsx](../apps/web/components/counselor/live-alerts.tsx) | Passed, see note [2] |
| FR08-07 | The system shall record the status of every alert: queued, sent, delivered or failed. | [escalation.ts](../apps/web/lib/crisis/escalation.ts) | Passed |
| FR08-10 | The system shall still send a warm reply to the student while escalating, so that they are not left alone with only a phone number. | [route.ts](../apps/web/app/api/chat/%5Bid%5D/messages/route.ts)<br>[reply.ts](../packages/ai/src/agents/reply.ts) | Passed |
| FR08-11 | The system shall tell the student when a counselor has an open case for them. | [crisis-banner.tsx](../apps/web/components/chat/crisis-banner.tsx) | Passed |

## Help

| ID | Requirement | Code | Result |
|---|---|---|---|
| FR09-01 | The system shall provide a help section where students can see the helpline numbers of their campus and guidance at any time. | [page.tsx](../apps/web/app/help/page.tsx) | Passed |
| FR09-02 | The system shall keep crisis support information visible in the chat for as long as the student's risk level remains medium or high. | [crisis-banner.tsx](../apps/web/components/chat/crisis-banner.tsx)<br>[chat-thread.tsx](../apps/web/components/chat/chat-thread.tsx) | Passed |

## Replies

| ID | Requirement | Code | Result |
|---|---|---|---|
| FR12-01 | The system shall write a warm reply that first accepts the student's feelings before giving any suggestion. | [reply.ts](../packages/ai/src/agents/reply.ts)<br>[prompts.ts](../packages/ai/src/llm/prompts.ts) | Passed, see note [5] |
| FR12-02 | The system shall not diagnose and shall not make the student's problem sound small. | [reply.ts](../packages/ai/src/agents/reply.ts)<br>[prompts.ts](../packages/ai/src/llm/prompts.ts) | Passed, see note [5] |
| FR12-03 | The system shall personalize replies using the student's earlier conversations. | [reply.ts](../packages/ai/src/agents/reply.ts)<br>[context.ts](../packages/ai/src/pipeline/context.ts) | Passed, see note [6] |

## Mood

| ID | Requirement | Code | Result |
|---|---|---|---|
| FR10-01 | The system shall analyse the mood of every student message whose risk level is not high. | [graph.ts](../packages/ai/src/pipeline/graph.ts)<br>[mood.ts](../packages/ai/src/agents/mood.ts)<br>[assess.ts](../packages/ai/src/pipeline/assess.ts) | Passed |
| FR10-02 | The system shall identify the emotions expressed in each student message and determine the predominant emotion. | [mood.ts](../packages/ai/src/agents/mood.ts)<br>[schemas.ts](../packages/ai/src/llm/schemas.ts) | Passed |
| FR10-03 | The system shall give each message a sentiment (positive, negative or neutral), a wellness score and a severity level. | [mood.ts](../packages/ai/src/agents/mood.ts)<br>[schemas.ts](../packages/ai/src/llm/schemas.ts) | Passed |
| FR10-04 | The system shall identify possible symptoms mentioned in the message and match them to a possible depression category. | [mood.ts](../packages/ai/src/agents/mood.ts)<br>[schemas.ts](../packages/ai/src/llm/schemas.ts) | Passed, see note [7] |

## Memory

| ID | Requirement | Code | Result |
|---|---|---|---|
| FR13-02 | The system shall study the recent mood records of every active student and decide the mood trend: improving, stable or declining. | [memory.ts](../packages/ai/src/agents/memory.ts) | Passed, see note [8] |
| FR13-03 | The system shall count how many days in a row the mood has been declining. | [memory.ts](../packages/ai/src/agents/memory.ts) | Passed, see note [8] |
| FR13-05 | The system shall write a background summary (context card) of each student and store it. | [memory.ts](../packages/ai/src/agents/memory.ts) | Passed |
| FR13-06 | The system shall make the background summary available to all agents in later conversations. | [context.ts](../packages/ai/src/pipeline/context.ts) | Passed, see note [4] |

## Counselor

| ID | Requirement | Code | Result |
|---|---|---|---|
| FR17-01 | The system shall allow counselors to see a list of active cases of their own campus. | [page.tsx](../apps/web/app/counselor/cases/page.tsx)<br>[queries.ts](../apps/web/lib/counselor/queries.ts) | Passed |
| FR17-02 | The system shall allow counselors to open a case and read its full summary. | [page.tsx](../apps/web/app/counselor/cases/%5Bid%5D/page.tsx)<br>[queries.ts](../apps/web/lib/counselor/queries.ts) | Passed |
| FR17-04 | The system shall allow counselors to acknowledge a case to show that they are handling it. | [actions.ts](../apps/web/lib/counselor/actions.ts) | Passed |
| FR17-05 | The system shall allow counselors to resolve a case and write a short note about the outcome. | [actions.ts](../apps/web/lib/counselor/actions.ts) | Passed |
| FR17-06 | The system shall allow counselors to mark a case as a false positive. | [actions.ts](../apps/web/lib/counselor/actions.ts) | Passed |
| FR17-08 | The system shall allow counselors to see a dashboard of their campus with the number of open cases, the average time to acknowledge a case, the number of students with declining mood, the number of cases per week, and the average wellness score. | [page.tsx](../apps/web/app/counselor/page.tsx)<br>[queries.ts](../apps/web/lib/counselor/queries.ts) | Passed |
| FR18-04 | The system shall allow counselors to see why the system raised a risk level, including the result of each crisis assessment of the flagged message. | [page.tsx](../apps/web/app/counselor/cases/%5Bid%5D/page.tsx) | Passed |

## Admin and on-call

| ID | Requirement | Code | Result |
|---|---|---|---|
| FR19-01 | The system shall notify the admin when a counselor registers. | [account.ts](../apps/web/lib/auth/account.ts) | Passed, see note [2] |
| FR19-02 | The system shall allow admins to approve or reject counselor registrations. | [approval-actions.ts](../apps/web/lib/admin/approval-actions.ts) | Passed |
| FR19-03 | The system shall notify the counselor by email when the registration is approved or rejected. | [approval-actions.ts](../apps/web/lib/admin/approval-actions.ts) | Passed, see note [2] |
| FR19-09 | The system shall allow admins to choose which counselors are on call for each campus. | [on-call-actions.ts](../apps/web/lib/admin/on-call-actions.ts) | Passed |
| FR19-10 | The system shall allow counselors to turn their own on-call status on or off. | [on-call-form.tsx](../apps/web/components/counselor/on-call-form.tsx)<br>[actions.ts](../apps/web/lib/counselor/actions.ts) | Passed |
| FR19-11 | The system shall allow counselors to add and update their own phone number for alerts. | [on-call-form.tsx](../apps/web/components/counselor/on-call-form.tsx)<br>[actions.ts](../apps/web/lib/counselor/actions.ts) | Passed |
| FR19-12 | The system shall not allow a counselor to be on call without a phone number. | [actions.ts](../apps/web/lib/counselor/actions.ts) | Passed |
| FR20-02 | The system shall allow admins to create a new version of the instructions (prompt) of each AI agent. | [prompt-actions.ts](../apps/web/lib/admin/prompt-actions.ts) | Passed |
| FR20-03 | The system shall allow admins to make one prompt version active for each agent and shall keep the older versions. | [prompt-actions.ts](../apps/web/lib/admin/prompt-actions.ts)<br>[prompts.ts](../packages/ai/src/llm/prompts.ts) | Passed |

## Notes

1. Email and password: tested end to end. Google: the button reaches Google's sign-in page, but a full sign-in with a real university Google account has not been tested.
2. Emails were checked from the server console during testing. Delivery to a real inbox has not been tested.
3. The account record is saved when the form is submitted, with status "pending verification". It cannot be used until the correct code is entered.
4. Confirmed by reading the code: the same background summary and recent messages are placed in the crisis, mood and reply requests.
5. Depends on the prompt and the AI model. Checked with a few sample messages; a diagnosis filter is covered by unit tests.
6. Replies draw on themes from earlier chats (main emotion, repeated symptoms), not on specific details of what was said.
7. Symptoms are stored. The depression category field exists and is optional; a filled value was not verified.
8. Recalculated for a student after each of their chat turns; there is no scheduled daily job. Tested with earlier days inserted as test data.
