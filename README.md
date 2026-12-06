# KABARANGAY resident portal

React + Vite, JSX, Tailwind CSS, React Router, Lucide React, Axios, and React Context. The resident portal uses an orange/cream theme based on the supplied palette and Barangay San Jose logo.

## Run

Run these commands to use the hosted API:

```powershell
npm.cmd install
npm.cmd run dev -- --configLoader runner
npm.cmd run build
npm.cmd test
```

The default API base is `/api`. Vite dev and preview forward those requests to `https://kabarangay-api.runasp.net`, keeping browser requests same-origin for session and CSRF cookies. The build uses Vite's runner config loader because this Windows environment restricts parent-directory access during config bundling.

## Account and profile flow

- A fresh unauthenticated visit opens /login. Login uses username or email plus password.
- /signup initially collects exactly username, email, and password. The API sends a 6-digit email OTP through Brevo. The account is created only after successful verification; the resident then logs in.
- The verification screen supports a 10-minute expiry, a server-enforced 60-second resend cooldown, and Change signup details. Codes and passwords are never stored in browser storage. A refresh loses the in-progress verification screen; unverified reservations expire.
- /register redirects to /signup for compatibility with old links.
- After login, the backend's profileComplete value determines whether to open /setup-profile or the dashboard at /.
- Profile setup reuses the four-step personal information, address, documents, and review form. Required supporting documents and the information-matching declaration are retained. It does not require admin approval.
- The account email is supplied from the server and is read-only during profile setup.
- AuthContext restores the current account through GET /api/auth/me. A valid session survives page refresh; no username/password/token is saved in browser storage.
- Profile completion is persisted by the API, not a local boolean. The profile screen shows saved information and retrieves private document previews through an authorized backend request.
- Log out is available from the sidebar, profile page, and profile setup screen.

## Resident and Admin integration

The catalog now comes from GET /api/document-types (backend/Data/document-types.json). Requests, history, statuses, and notifications are persisted by the API, with no mock fallback. Residents can submit forms, search their saved requests, inspect private requirements, upload additional requirements, and resubmit Incomplete requests. The local catalog file remains a test fixture; update the server catalog for live changes. Provisional form flags are preserved.

Admin routes: /admin/login, /admin, /admin/residents, /admin/residents/:residentId, /admin/requests, /admin/requests/:requestId, and /admin/reports. Dashboard counters, searchable resident details/private reference documents, request review/status/remarks, and date-filtered reports/CSV use the real API. Account registration requires no Admin approval. Create a dedicated Admin with the backend provisioning command; see the backend README. No default credentials are supplied.

Account signup/login, email verification, and profile setup retain their real backend integration. Signup needs working Brevo SMTP and a verified sender. Browser tests use explicit mocks and do not prove email delivery. Cohabitation, Barangay Clearance, Indigency, Barangay Certification, and Residency requests have a shared browser print editor based on the supplied barangay samples; other layouts still await their templates.

## Uploads and reusable data

Selected JPG/JPEG/PNG/PDF files stay in temporary React memory until profile setup is submitted. Validation enforces a 5 MB per-file limit, format checks, required combinations A/B/C, and a resident self-declaration. TIN ID is excluded. File byte signatures check format only; no OCR or automatic identity verification is claimed.

The API receives multipart form data through residentService and stores documents privately. File objects and preview URLs never go into localStorage or sessionStorage. Temporary blob URLs are revoked when preview components are replaced or unmounted.

ResidentDetailsPanel and ResidentDocumentList are reusable displays for resident information and supporting documents. They are reused in the Admin resident and request details screens with authorized private-file loaders. No public document URL is added. data/mockResidents.js and buildResidentProfile() remain fictional fixtures/review helpers, not the authentication source or proof that an upload was persisted.

The server derives document ownership from its session. Frontend routing alone is not a security boundary. See the backend README for authorization, storage, and API details.

## Validation

- npm test: catalog, form, document combination, file-validation, declaration, and metadata tests.
- npm run build: production bundle.
- node tests/registration.browser.cjs: responsive browser flow using an **explicit API mock**. Checks three-field signup, login routing, setup validation, previews, edit/declaration behavior, saved-profile display, logout, account-state isolation, and restored sessions. This does not verify the live C# API/database.

The browser smoke test requires a locally installed Chrome and a running Vite server. It defaults to the Windows Chrome install and http://127.0.0.1:5173; override CHROME_PATH or PORTAL_URL if needed. All test data is fictional.

When deploying `dist`, forward `/api/*` to `https://kabarangay-api.runasp.net`, preserving the `/api` prefix. Configure an `index.html` fallback for React Router routes. Keep database credentials and secrets out of Vite environment variables.

- node tests/admin.browser.cjs: explicit API mock for Admin navigation, details, request actions, reports, resident route denial, and responsive overflow. Requires Vite; set PORTAL_URL to its address.

Admin Document Requests includes per-document navigation and pending-count badges. Counts come from the database, remain after viewing/refreshing, and change only when request status changes (including returning to Pending after resubmission). Badges refresh after an Admin update, on navigation/window focus, and every 30 seconds. Failed refreshes retain the last counts.

Resident /profile now has My information, Edit profile, and Account management sections. Profile edits and username/password changes call the real backend. The saved supporting files stay attached; edits require a fresh information-matching declaration. Account updates require the current password, and changing a password returns the resident to login. Verified email remains read-only. Logout is outside the information/form cards in a separate session-actions area, with the shared loading state.

Forgot Password is available from login at /forgot-password, with email, OTP, new-password, and success screens using the existing responsive auth layout/animations. Forms include cooldown/expiry displays, resend, password confirmation, and loading/error states. Codes, reset tokens, and passwords remain in temporary React state; page refresh restarts recovery. API endpoints are documented in the backend README. The signup OTP component remains separate. Run node tests/recovery.browser.cjs with Vite for the explicit-mock browser checks at 320, 390, 768, and 1280px. Live email delivery remains unverified in this environment.

Certificate of Cohabitation printing: Admin request details includes Prepare print preview for documentId cohabitation. The editor starts from saved request fields and allows the partner birthdate, children, certificate remarks, CTC/OR information, issue date, and current signatory names to be completed. Edits apply only to that printout and are not saved as issuance records or substituted into submitted requests. No real sample names, signatures, thumbprints, receipt numbers, or seals are prefilled. Ages are calculated as of the selected issue date. Browser Print / Save as PDF uses an isolated sandboxed iframe with escaped data, no remote resources, CSS Letter 8.5 x 11 inch pages, and empty signature/thumb-mark spaces. Unapproved requests remain draft previews; printing requires a reviewed complete certificate and a fresh authorized request/version check. Overflow blocks printing to avoid silently spilling onto a second page. The printer dialog should use Letter, 100% scale, and disabled browser headers/footers. Printing does not change approval/release status. Server-side PDF storage and issuance auditing remain future work.

Run node tests/certificate.browser.cjs with Vite for the fictional four-child certificate test, responsive editor, stale-request print denial, and a one-page 612 x 792 point PDF check. Unit tests cover date/age boundaries, required fields, child validation, and escaped HTML.

Barangay Clearance printing is now available in the same Admin print editor for documentId clearance. It maps full name, address, birthdate, birthplace, and purpose from the submitted request, with separate public remarks and blank CTC/OR/signatory fields. It follows the supplied Clearance layout, with no partner/children or Secretary section. The short Letter size, unsigned output, draft/review gate, overflow check, and live request/version check are shared with Cohabitation. Print edits remain temporary and do not change resident/request records. Test Clearance PDF layout with CERTIFICATE_KIND=clearance and node tests/certificate.browser.cjs; the default checks Cohabitation.

Certificate of Indigency now has its supplied paragraph layout in the Admin print editor for documentId indigency: addressee/name, optional position and organization, certified resident/address, purpose, issue date, Punong Barangay, and Noted by / Barangay Secretary. The certified name is mapped from beneficiaryName, not requesterName. No birthdate, CTC/OR, thumb-mark, or applicant-signature fields are added to this layout because they are absent from the supplied sample. Signatures and names from the photo are not copied. The validity note defaults to the sample's 45 days and is staff-editable before review. Print edits remain temporary and do not modify request data/status. Set CERTIFICATE_KIND=indigency and run node tests/certificate.browser.cjs for responsive layout, required fields/review, stale-request denial, and a one-page Letter PDF check.

Barangay Certification (Good Moral Character) is a separate catalog service with id barangay-certification, based on the supplied sample. Its request form collects the resident name/address/contact and purpose, and its Admin print layout includes the supplied paragraphs, CTC/OR, thumb-mark box, applicant signature line, Punong Barangay, Noted by / Secretary, and default 45-day validity. Signatures, official names, and receipt values from the sample are not copied. Final printing requires staff review of the resident identity and records supporting the statements, in addition to the existing request approval/review/version checks. No automatic character or political-affiliation verification is implemented. Reviewed print fields are now stored in private, Admin-authorized print-job records. The server catalog has a new entry, so restart the API to load it. Existing records and database tables remain unchanged. Set CERTIFICATE_KIND=barangay-certification to run its browser/PDF test.

Cohabitation also supports a second, paragraph-format template based on the later supplied sample. In its Admin print preview, choose Cohabitation layout > Paragraph format - living together since. It uses the two partner names/ages, shared full address, actual cohabitation start year, issue date, CTC/OR, Punong Barangay, Noted by / Secretary, and the sample's fixed 45-day validity. Ages are editable and must be checked as of the issue date; a known birthdate can prefill the initial age. The paragraph version uses the generic legal-purpose sentence from the sample, without disclosing the original request purpose or children. It omits the thumb box, applicant-signature line, and office-heading line that were absent from this sample. The original detailed/children layout remains available, and changing formats keeps draft inputs but resets staff confirmation. Both are layouts for the existing cohabitation document type; no new service/table/backend change is introduced. Test it with CERTIFICATE_KIND=cohabitation-paragraph and node tests/certificate.browser.cjs.

Residency Verification printing is now linked to the existing residency document type. The printed heading follows the supplied BARANGAY CERTIFICATION sample; it is separate from Good Moral Character. The layout includes name, complete address, birthdate, birthplace, public remarks, the formatted RESIDENCY VERIFICATION (SINCE [YEAR] UP TO PRESENT) purpose, ordinance wording, issue date, CTC/OR, blank thumb/applicant-signature areas, Punong Barangay, Issued by / Secretary, and default fixed 45-day validity. Staff must supply/confirm the actual residency starting year and any missing birthplace; the year is not inferred from birthdate or approximate years of residency. The original request purpose stays unchanged. The resident form remains provisional until the barangay confirms its final request fields. No catalog entry or database table is added. Set CERTIFICATE_KIND=residency and run node tests/certificate.browser.cjs for its responsive editor and one-page Letter PDF checks.


Admin-assigned scheduling: /admin/scheduling now lets Admin select a Ready-for-Pickup request, assign/change its claim date, add claim instructions, and withdraw a date with a reason. Residents use /schedule or request details only to view their assigned claim date; there are no date/slot pickers, booking, rescheduling, or cancellation actions on the Resident side. Claim dates display without a clock time. Date changes trigger in-app notifications, and active schedules become Claimed when the request is Released. The earlier appointment dates are retained through migration 008. Restart the backend to activate the revised API and block old resident booking endpoints.

node tests/scheduling.browser.cjs verifies Admin assignment/change/withdrawal and read-only Resident page/detail, including zero resident scheduling POSTs or booking controls, date-only display, and responsive 320/390/768/1280px layouts with an explicit API mock. The backend README documents separate real database/live HTTP checks. The original Help page is still available through existing links and /help.

## Current claim and print flow

Ready to Print replaces the pickup-ready label. Admin scheduling shows the fixed reschedule deadline and enforces it through the backend; resident scheduling remains read-only. In Admin request details, save claimant arrival and the payment requirement. Paid requests require confirmed amount and official receipt before final printing. Open the print editor, review the details, print, then explicitly confirm the actual printout before marking Released. Cancelled print dialogs must not be confirmed. Issue date and 45-day validity come from the server; reprints keep the original issue date. Reviewed print fields are now stored by the private Admin print-authorization API, superseding older temporary-only print-editor notes above.

Cohabitation asks for the declared couple type: same-sex defaults to paragraph, opposite-sex to detailed, with staff layout override. No name-based inference is used. Documents without an in-app template use the barangay's existing printing process with the same arrival/payment and actual-print confirmation gates. Migration 009 and an API restart are required. See backend README for the current 45-day anchor policy.

## Barangay ID request-specific requirements

New and renewal forms now include a separate upload section driven by uploadRequirements in the document catalog. Current policy assumption: at least one of Voter's Certificate, Electricity Bill, HOA Certification, or Valid ID showing a Barangay San Jose address. requiredTypes/minimumFiles can define a stricter combination when confirmed. No document authenticity or address matching is automated.

The existing POST /api/requests accepts JSON for other services and multipart for these ID requests: payload contains the existing JSON request, files and documentTypes are paired by order. Server validates catalog requirements, file signatures and the 5 MB per-file limit before creating the request. Request and attachment metadata commit together; failed writes roll back the request and remove files created by that attempt. Files use the existing private storage and authenticated owner/Admin attachment retrieval. No new database table or migration is required. Admin approval of an ID request also checks that a qualifying request attachment exists; registration still has no Admin approval requirement. Restart the API to load the updated catalog and endpoint.

## Current release confirmation and daily limits (migration 010)

This replaces the previous per-resident scheduling workflow. Scheduling routes are no longer mapped; old appointment/history rows are retained. Resident /schedule redirects to /requests; Admin /admin/scheduling redirects to /admin/settings.

New status writes follow Approved -> Ready for Release -> Released. Approval shows release preparation/awaiting Admin confirmation to the resident. Only explicit Admin Ready for Release confirmation sends the ready-to-pick-up notification, with a snapshot of the default release schedule. Existing Ready to Print / Ready for Pickup records remain readable and can complete their release; new transitions to those old statuses are rejected. Arrival/payment/actual-print confirmation gates still apply before printing and final release. There is no personal date booking or rescheduling.

Admin Settings contains a default pickup schedule/instructions text and per-document daily limits. These are NOT automatic approval timers or email/SMS reminders. The resident receives a persisted in-app notification, polled every 30 seconds, and a visible unread pickup alert. Until actual release hours are entered, the fallback asks the resident to contact the barangay office; no office hours are invented. Later setting changes do not silently change an already communicated request's schedule.

Blank daily limit = unlimited; 0 = closed to new requests; positive integer = maximum new requests per Philippine calendar day. Each accepted submission counts, including later-rejected requests. Existing request corrections do not consume a new slot. A per-document transactional row lock serializes concurrent submissions before counting/inserting, and failed uploads roll back without consuming quota. Lowering a limit does not delete existing requests. Admin settings writes require live Admin authorization, CSRF and the current settings version. Endpoints: GET/POST /api/admin/settings.

Migration 010 has been applied locally and appended to schema.sql. Restart the API. Real MariaDB checks cover concurrent limits, day boundaries, zero/unlimited, settings validation/authorization/conflicts and ready-notification behavior without overwriting the current service settings. The current browser regression is tests/release-settings.browser.cjs (explicit API mock), replacing the retired scheduling browser scenario.

## Claim expiration (migration 011)

Admin Settings now includes claimWindowDays (1?365, initial default 45). When Admin explicitly confirms Ready for Release / Ready to Pick Up, the API snapshots the setting, confirmation timestamp and exact UTC deadline into that request. The period is elapsed 24-hour days from confirmation, displayed in Philippine time. Approval alone does not start it. Staff notes and later Settings changes do not reset existing deadlines. This claim period is separate from an issued certificate's existing validity rules.

Unreleased requests past the deadline become Expired, receive one persisted in-app notification, and cannot be paid/authorized for printing/confirmed printed/released through the API. A resident must submit a new request; the resident detail page offers Request this document again. Expired requests cannot be reactivated. Released requests never expire through this process. All history/documents are retained. Request pages quietly refresh every 30 seconds. Notifications suppress old pickup alerts for expired/released requests.

PickupExpiryWorker runs every 30 seconds while the API is running; read paths also reconcile due requests, and write gates check the exact deadline regardless of worker timing. Per-request locking prevents release/expiry races and duplicate expiry history or notifications. Expiration history is labeled System. The worker resumes after an API restart and processes missed deadlines.

Migration 011 is applied locally and included in schema.sql. Existing ready requests intentionally receive no retroactive deadline. Admin can explicitly start an older request's claim period using Start claim period & notify resident; legacy ready statuses can be confirmed into Ready for Release. Restart the API to enable the worker and updated settings. Real MariaDB tests use only fictional fixture requests and cover confirmation-only clocks, no reset, expired write denial, concurrent idempotent expiry, new requests and released/legacy protections.

## Request status email and visible history (migration 012)

Status history is persisted in request_history in the same transaction as status changes; existing local requests were confirmed to have matching current-status events. No historical rows were invented or rewritten. The Admin history panel is now above the submitted details, includes transitions/staff/timestamps, has a refresh button and immediately receives the complete saved API response. Polling ignores older request versions, and actor retrieval uses a left join so a missing actor cannot hide an event.

New request submissions and status transitions now queue branded HTML/plain-text emails using the existing Brevo SMTP configuration. Pickup confirmation includes release instructions and the claim deadline; expiration explains that a new request is needed. Ordinary staff notes do not generate additional mail. In-app notifications remain available. Existing historical requests are not bulk-emailed by this migration.

request_status_emails is a transactional outbox keyed uniquely to a request_history event. The worker checks every five seconds while the API runs, sends outside database transactions, uses delivery leases and retries transient failures up to five attempts. Abandoned leases resume after restart. Already-expired or released requests suppress obsolete pickup emails. A sent state means SMTP accepted the message, not confirmed inbox delivery. SMTP and database cannot provide exactly-once inbox delivery if the process stops between send acceptance and saving its result.

Admin request details include delivery status and a Retry email action for failed notifications. GET /api/admin/requests/{id}/email-notifications returns sanitized metadata only; POST /api/admin/requests/{id}/email-notifications/{notificationId}/retry is Admin-only, CSRF-protected and audited. No attachments, passwords or SMTP secrets are emailed or logged.

Migration 012 is applied locally and included in schema.sql. Restart the API. Tests use a fake SMTP sender and fictional requests to verify queue/history atomicity, failure retries, preserved statuses, obsolete-pickup suppression, expiration content, exclusive/recoverable leases and HTML escaping. Actual external inbox delivery has not been verified by these tests.

## Guided review and pickup fee notice (migration 013)

Admin Review & Update now uses large action cards, bilingual helper text and a Review change -> Confirm & save step. Approved requests automatically show the pickup action and a mandatory payment/no-payment question. Admin enters the actual fee to bring when payment is required; no official fee is invented. Approval alone still does not mean pickup is confirmed. The final pickup confirmation starts the claim window and queues the resident notification/email with the fee or explicit no-payment message.

RequestActionInput now accepts paymentRequired, expectedFee and confirmPickup. Server-side pickup confirmation requires an explicit payment decision and a positive two-decimal amount when paid. Fees are snapshotted as request metadata, distinct from actual payment received. Claimant arrival, actual amount paid and official receipt are still confirmed separately at the office. The claim-payment form uses the announced requirement, and the backend rejects changing it or confirming a different amount. Failed/invalid pickup confirmation does not start the countdown or create the pickup notice.

Staff notes do not start an older request's claim window or change an announced fee. An older ready request without a deadline requires the explicit Start claim period action (confirmPickup=true). Existing ready requests keep their original, possibly unspecified payment metadata; no fee is guessed retrospectively.

Migration 013 has been applied locally and included in schema.sql. Restart the API. Real MariaDB checks cover required choices, invalid amounts, saved paid/free instructions, email content and actual payment matching. Browser checks cover action-card approval, pickup fee selection, review-before-notifying, refreshed claim form state, resident fee display and responsive Admin layouts. SMTP delivery itself is not asserted by these tests.

## Current payment policy: awareness only

The fee decision belongs only to Ready for Release confirmation. Payment required plus the amount to bring, or No payment required, is saved on the request and included in the resident notice/email. It is an awareness notice, not a payment transaction.

The separate Claimant & Payment component and its POST /fulfillment recording endpoint have been removed. The API no longer requires claimant-arrival declarations, actual payment confirmation, paid amounts or receipt numbers to print or release. Print authorizations create their print record lazily and do not fabricate payment/arrival confirmations. GET /fulfillment now exposes print metadata only. Existing historical financial fields/rows are retained without modification. No schema migration is needed for this correction.

Status/version/role/claim-expiry checks, print review and actual-print confirmation remain in place. The print editor no longer asks for an official receipt number; existing supplied template receipt lines stay blank. The earlier README instructions requiring actual payment/receipt capture are superseded by this policy. Restart the API to use these changes. Database tests verify paid/free notice content and printing without financial records; browser/PDF tests confirm the removed controls and preserved print/release flow.

## Admin report export formats

Admin Reports now has an Export format dropdown: Excel (.xlsx), Word / Docs (.docx), and PDF. Excel and Word are native OOXML ZIP packages generated locally without extra packages; labels are escaped, spreadsheet strings use inline text cells, and counts remain numeric. The Excel workbook has Overview, Request activity, Request status summary, Most requested documents and Released documents sheets. Word includes the report metadata and matching tables.

PDF opens the browser print dialog: choose Save as PDF, then Save. The printable Letter layout repeats table headers and supports multiple pages. All formats use the loaded API report snapshot, including grouping/date filters and the Philippine-time release timestamps. Report basis is stated: submission dates for request statistics, release dates for released documents. No backend, database or authorization changes were needed. Checks: npm test includes OOXML container/CRC/content and HTML escaping tests; tests/report-export.browser.cjs checks actual download blobs, filtered filenames, print output and responsive controls with an explicit API mock.

## Bulk daily-limit editing

Admin Settings now has document selection checkboxes, Select all/Clear selection, one shared limit editor (numeric, Unlimited or Pause), and a pending-change preview. Apply stages the chosen value only on selected documents; Save settings persists the changes. Multiple groups can be staged with different values. Discard limit changes restores the saved limits without discarding pickup-instruction edits. Unapplied selections block Save to avoid silently ignoring an intended bulk edit.

The existing settings endpoint now accepts a unique subset of document limits (including an empty array for pickup-only changes), rather than requiring every catalog type. Only submitted document rows are updated. Existing Admin authorization, numeric validation, transaction/version-conflict checks and daily request enforcement remain. No date-based limit scheduling or schema migration was introduced; daily quotas still reset at midnight in Asia/Manila. Claim days remain one global setting for future pickup confirmations.

Spacing, larger checkbox cards, grouped pickup/claim panels and a separate save bar improve desktop/mobile usability. Browser checks cover selected-only payloads, multiple groups, unlimited/pause, select all, discard, unapplied guards, and unchanged document limits. Restart the API to enable partial settings updates.

## Compact Settings: separate save actions

The Settings page now uses compact checkbox rows with current-limit labels instead of large document cards. Daily limits are edited directly: select documents, choose the new limit/unlimited/pause, then Update selected limits. There is no Apply/staging step or shared Save settings button.

Pickup instructions and claim days have their own Save pickup settings button. Limit updates send updatePickupSettings=false, so the backend preserves saved pickup fields even if unsaved pickup drafts exist in the browser. Pickup saves send an empty limit patch. Both actions share the settings version and reject conflicting changes. No database migration is required; restart the API for the added request flag. Browser checks verify the separate save scopes, preserved unsaved pickup drafts, selected-only limits and responsive layouts.

## Direct release confirmation

Ready for Release requests can now be marked Released by an authorized Admin without a separate print-record confirmation. The legacy RequireRelease print-record gate has been removed. Recording an actual printout is optional and does not control release eligibility. The UI asks the Admin to confirm that the resident received the document; it no longer asks for claimant/payment/receipt/print confirmation as a prerequisite.

Server-side Admin role, allowed status transition, current version and claim-expiration checks remain. Released timestamps, status history, in-app notification and queued email are still persisted atomically. A real MariaDB regression verifies direct release with no document_fulfillment row, plus wrong-role/stale-version denial. Earlier README print-confirmation prerequisites are superseded. Restart/rebuild the running API to load this correction.

## Resident notification center (migration 014)

The resident bell now shows a full unread count and a compact, scrollable notification panel. Initial load displays the newest ten notifications; Load more uses a timestamp-plus-ID cursor for stable older pages. Mark all as read covers every visible/non-cleared notification for the authenticated resident, including unloaded pages. Individual mark-as-read/clear and Clear all are available. Clear soft-hides notifications by cleared_at_utc; requests, status history and emails are preserved. New notifications still appear after clearing.

GET /api/notifications now returns {items,total,unreadCount,hasMore,nextCursor}; optional cursor loads the next ten. POST /api/notifications/read-all and /clear apply only to the signed-in account. POST /api/notifications/{id}/read and /{id}/clear reject cross-owner IDs. Existing cookie authentication/CSRF checks protect all writes. The panel supports Escape/outside click, loading/error/empty states, unread styling and viewport-safe mobile placement. Polling refreshes unread counts/recent alerts without collapsing an expanded list; reopen/refresh returns to the latest ten.

Migration 014 is applied locally and appended to schema.sql. Restart the API to enable the new paginated endpoint and bulk actions. Real MariaDB tests cover tied-timestamp pagination, counts, read/clear ownership and retained history. tests/notifications.browser.cjs verifies ten-item initial load, load-more, individual/all actions, unread badges and mobile/desktop bounds using an explicit API mock.

Notification pagination compatibility fix: an older API returning a flat array now exposes its remaining returned items through local ten-item Load more pages instead of silently hiding everything after item ten. New APIs still use the server cursor for full history. The panel footer cannot shrink out of view. Tests cover exactly eleven items, all thirty returned legacy items and browser interactions with both API shapes. An older API may still cap its returned array; restart the updated backend for uncapped cursor pagination and bulk actions.

## Resident readability

Resident-only resident-readability.css is imported after the theme overrides. It darkens body text, labels, helper text and metadata, raises ordinary reading text to roughly 15?16 px, improves line spacing and enlarges navigation, cards, form inputs, tables, profile details and notifications. Login/signup/recovery gain the resident-auth scope; Admin login/workspace and generated certificate iframe styles keep their existing typography. Error/status colors remain distinct.

Browser checks cover dashboard, catalog, request forms/lists/details, profile/help and resident auth at 320/390/768/1280 px, including computed font sizes/darker text and no horizontal page overflow. Notification and ID-upload browser regressions also passed with the larger fonts. No backend or database changes are required.

## Barangay ID 1x1 picture upload

Both id-new and id-renewal now require a separate 1x1 ID Photo plus at least one of the existing four identity/residency proofs. The catalog uploadRequirements defines the required photo, minimum file count and per-type fileRules. Photo accepts JPG/JPEG/PNG only, max 5 MB; PDF remains allowed for the supporting proof. Square-photo guidance is shown, but physical print dimensions/authenticity are not automatically verified and originals are not cropped.

The shared DocumentUpload provides drag/drop, preview, remove/replace and configurable accept/MIME rules. The photo is included in request review and submitted atomically with the other private attachments. Authorized Admins use the existing attachment preview endpoint; no public photo URL, new table or migration is introduced. Correction uploads also enforce the photo MIME rule, and old ID request pages can select the newly added photo type. Request multipart limit is 26 MB to accommodate five 5 MB files plus form overhead. Restart the backend to load the updated catalog and validation. Database/browser checks cover mandatory photo+proof, PDF rejection for photo, image preview/review, private ownership and failure rollback.

## Admin request detail tabs

Request details are grouped into three horizontal sections: Submitted Information (including the document template and uploaded requirements), Review & Update (including the claim deadline), Status History. Only the selected panel is shown. Previous/Next buttons provide sequential navigation, and the tab strip scrolls horizontally on narrow screens. The section query parameter preserves the selected tab on refresh. Mounted panels preserve review drafts across tab changes; keyboard Left/Right/Home/End navigation and linked ARIA tab/panel IDs are supported. Admin review, history and certificate browser regressions passed. No backend changes are required.

## Individual staff logins

Administrators see **Manage Staff Accounts** at `/admin/staff`. They can create a Staff login (username, email and password), search the 20-row paginated list, reset a password, and disable/reactivate access after confirmation. Passwords are never persisted in browser storage or returned by the API. After successful creation, a dismissible success notice offers Copy credentials (login URL, username, email and password). Credentials remain in temporary React state only until the notice is dismissed, another account action opens, the page is left or refreshed. The password is hidden in the notice; a manual-copy textarea appears only if clipboard access fails. Copy success is announced. Share initial/reset passwords privately; this feature does not email credentials. Staff sign in at `/admin/login` and use the existing dashboard, resident records, requests, templates, service settings and reports. They cannot manage staff or administrators. Existing Admin accounts retain their role.

The backend uses live database authorization: the `Workspace` policy accepts active Admin/Staff accounts, while `AdminOnly` remains strictly Admin for all `/api/admin/staff` endpoints. GET lists staff; POST creates a staff account; POST `/{id}/access` enables/disables; POST `/{id}/password` resets the password. All mutations use the existing CSRF protection, password hashing and transactional audit records. Staff have their own account IDs in request history. Resident lists and counts exclude staff.

This feature reuses `accounts`, `account_roles` and `admin_audit`; no schema migration or existing account promotion is required. A Staff account retains its `Staff` role when disabled and receives a `StaffDisabled` marker. An internal `Session:` marker in `account_roles` rotates whenever access changes; it is excluded from public role responses. Cookie validation compares that marker and the existing password credential stamp on every authenticated request, so disabling and re-enabling cannot revive old sessions. Disabling keeps historical actions and the existing password. Administrator targets and resident targets cannot be changed through the staff-management API. Restart the backend after updating the source.
