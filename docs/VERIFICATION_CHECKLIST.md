# Referly: verification checklist

Work through this top to bottom before deploying. Tick each box only when you saw the expected result.
Use the sample resumes and accounts from `referly-test-kit.zip` (password for every test account: `Test@1234`).
Use one normal browser window and one incognito window, so you can be an employee and a student at the same time.

If something fails, note the step number and what you saw, then send it to me.

---

## 0. Setup

- [ ] **0.1** Backend: `npm install`, then `npm run dev`. Terminal shows "Server running on port 5000" and "MongoDB connected".
- [ ] **0.2** In the backend folder run `npm run check`. Expected: "12 checks passed".
- [ ] **0.3** Run `node scripts/testGemini.js`. Expected: "SUCCESS. Gemini replied: working". (If FAILED, fix the key before testing resumes.)
- [ ] **0.4** Frontend: `npm install`, then `npm run dev`. Open http://localhost:5173. The landing page loads with the animated score ring.
- [ ] **0.5** Open http://localhost:5000/api/health. Expected: `{"status":"ok", ...}`.

## 1. Accounts and access control

- [ ] **1.1** Register the employee: Daniel Carter, TechNova Solutions, Backend Engineer. Lands on the employee dashboard.
- [ ] **1.2** Log out. Register 3 students (Aarav, Riya, Kabir). Each lands on the student dashboard.
- [ ] **1.3** Register again with an existing email. Expected: "An account with this email already exists".
- [ ] **1.4** Log in with a wrong password. Expected: "Invalid email or password".
- [ ] **1.5** Logged out, type `/student` in the address bar. Expected: sent to the login page.
- [ ] **1.6** Logged in as a student, type `/employee/jobs` in the address bar. Expected: sent back to the home page.
- [ ] **1.7** Logged in as the employee, type `/student`. Expected: sent back to the home page.
- [ ] **1.8** Refresh the page while logged in. Expected: you stay logged in.

## 2. Student: profile and resume

- [ ] **2.1** Profile page: fill skills, a project, an internship, certification, LinkedIn. Click Save. Expected: "Profile saved...". Refresh: the data is still there.
- [ ] **2.2** Dashboard: upload a sample PDF. Expected: spinner, then a score ring that counts up, a summary, Strengths, Weaknesses, Suggestions, Missing keywords. The summary must NOT say "Heuristic analysis".
- [ ] **2.3** Below the analysis, the **Referral readiness** panel shows a score with "What builds trust" and "What may make them hesitate".
- [ ] **2.4** Upload Riya's keyword-stuffed resume and Sam's honest one. Expected: Riya's readiness is clearly lower than her ATS score, and lower than Sam's readiness.
- [ ] **2.5** Try a non-PDF file (choose "All files" in the file picker). Expected: an error saying only PDF files are allowed.
- [ ] **2.6** Click **Tailor this resume with AI**. Expected: an editable draft appears; **Copy** and **Download .txt** both work. Bracketed text like `[X%]` appears where no real number exists.
- [ ] **2.7** Stat tiles show Resumes analyzed, Average ATS score, Best score, Referrals sent. After 2 or more uploads a **Score trend** line appears.
- [ ] **2.8** History: **View analysis** on an old resume re-opens its full analysis at the top.
- [ ] **2.9** Trash icon on a resume that was never used in a referral: confirm, and it disappears.

## 3. Employee: openings and candidates

- [ ] **3.1** Openings > **+ New opening**: post Backend Developer (skills `Node.js, Express.js, MongoDB, REST API`, min experience 0.5, a future deadline). It appears in the list as **Open**.
- [ ] **3.2** Post Data Analyst (`Python, SQL, Power BI, Excel`) and Frontend Developer (`React, JavaScript, Tailwind CSS`).
- [ ] **3.3** **Close** an opening: label changes to Closed and it looks faded. **Reopen** brings it back.
- [ ] **3.4** Post an opening with yesterday's date as the deadline. Expected: it shows **Expired**.
- [ ] **3.5** **Find candidates** on Backend Developer: tabs All / High / Medium / Low / Incomplete with counts; students ranked by score. Aarav ranks first with a High match. A student with no resume is in Incomplete.
- [ ] **3.6** Matched skills are green, missing skills struck through, and skill names use your spelling (`Node.js`, not `node.js`).
- [ ] **3.7** Click a student's name: the **Candidate profile** opens with skills, projects, internships, certifications, ATS and readiness scores, and **View resume PDF** opens the PDF in a new tab.
- [ ] **3.8** In the Contact section of that profile: it says email and LinkedIn are shared only after acceptance. **No email is visible.**
- [ ] **3.9** Employee **Profile**: edit company/title/LinkedIn and save.

## 4. Matching (student view)

- [ ] **4.1** As Kabir, **Jobs** page: Data Analyst is ~96% High; Backend ~25% and Frontend ~18% Low.
- [ ] **4.2** The closed and expired openings do **not** appear on the student's Jobs page.
- [ ] **4.3** **Why this score?** shows the breakdown (Skills /60, Evidence /15, Experience /15, Profile /10) and the missing skills.
- [ ] **4.4** Change Kabir's profile skills (remove Python), save, reload Jobs. Expected: the Data Analyst score drops.
- [ ] **4.5** A student who writes `Node` and `Express` still matches a job asking for `Node.js` and `Express.js`.

## 5. Referral request, contact privacy, and the inbox

- [ ] **5.1** As Kabir, Jobs > Data Analyst > **Request referral**. The form shows the job and "(96% match)" and has no employee/company fields. Send it.
- [ ] **5.2** Student **Referrals** page: the request shows **Pending**, a progress line, and "Their email and LinkedIn unlock when they accept your request." **No employee email is visible.**
- [ ] **5.3** The employee's bell shows a new notification within 30 seconds (or after a refresh).
- [ ] **5.4** Employee **Referrals** (the Smart Referral Inbox): the request appears under the right tab, with match %, matched/missing skills, and the **Referral readiness** panel (tap to expand). **No student email is visible.**
- [ ] **5.5** Requests with no job attached land in **Incomplete** with the note "No job attached".
- [ ] **5.6** Click **Accept**. Status becomes **Accepted**, and the **Referral request accepted ✓** card shows the student's email and a LinkedIn "View Profile" link.
- [ ] **5.7** Student side: a green "🎉 Your referral request has been accepted!" card with employee name, company, position, email, LinkedIn.
- [ ] **5.8** Open the candidate profile again as the employee: the Contact section now shows the email.

## 6. Status tracking

- [ ] **6.1** Employee: **Mark as referred**. Then the buttons change to In progress / Interview / Selected / Not selected.
- [ ] **6.2** Move to **Interview**, then **Selected**. After Selected there are no more buttons.
- [ ] **6.3** The progress line on both sides fills in with green ticks and the card heading changes ("🎉 Congratulations, you were selected!" for the student).
- [ ] **6.4** Make another request and **Decline** it. The student's line ends in a red **Declined**, and contact details stay hidden.
- [ ] **6.5** Make a third request, accept, refer, then choose **Not selected**. The line ends in a red "Not selected"; contact details remain visible.
- [ ] **6.6** Employee dashboard tiles: Pending, Total received, Referred, Selected count correctly.

## 7. Notifications

- [ ] **7.1** The student's bell shows a red count after each employee action (accepted, referred, interview, selected, declined).
- [ ] **7.2** Open the bell: newest first, unread ones highlighted. Click one: it opens the right page and its highlight goes away; the count drops by 1.
- [ ] **7.3** **Mark all as read** clears the count.
- [ ] **7.4** Click outside the dropdown. It closes.

## 8. Invitations

- [ ] **8.1** Employee: Find candidates > a student > **Invite to connect**, type a message, **Send invitation**. The button becomes "Invitation sent, waiting for a reply".
- [ ] **8.2** The student's bell shows the invitation, and the dashboard shows "You have 1 invitation waiting for your reply".
- [ ] **8.3** Student **Invitations** page: employee, company, job, match %, message, and **Accept / Decline**. No employee email yet.
- [ ] **8.4** Click **Accept**. Expected: "🎉 You are now connected!" card with the employee's email and LinkedIn, plus a **Request a referral for this job** link.
- [ ] **8.5** Employee **Invitations** page shows the invitation as Accepted with the student's email and LinkedIn; the employee's bell has a notification.
- [ ] **8.6** Invite again for the same job while one is pending or accepted. Expected: "You have already invited this student for this job."
- [ ] **8.7** A second invitation: the student **Declines**. The employee sees Declined and the button changes to **Invite again**.
- [ ] **8.8** A third invitation: the employee **Withdraws** it while pending. The student no longer gets Accept/Decline buttons.
- [ ] **8.9** Invite a student who already sent a referral request for that job. Expected: an error saying they already sent a request.

## 9. Privacy: check the server, not just the screen

- [ ] **9.1** As a student with a **pending** request, open DevTools (F12) > Network > the `mine` request under `referrals`. In the response, `employee` must contain **no `email` and no `linkedin`**.
- [ ] **9.2** As the employee with a pending request, the `student` object in that response has **no email / linkedin**.
- [ ] **9.3** After accepting, both now appear.
- [ ] **9.4** Student Jobs page and the "Request referral" form never list employee emails.

## 10. Admin

- [ ] **10.1** `node scripts/seedAdmin.js` in the backend folder, then log in as `admin@example.com` / `ChangeMe123!`. Lands on the admin panel.
- [ ] **10.2** Stat tiles show correct student, employee, resume and referral counts.
- [ ] **10.3** The user table lists everyone; **Verify** works on an employee; **Delete** works on a test student (after a confirmation).
- [ ] **10.4** Admin has no notification bell and cannot open `/student`.

## 11. Look and feel

- [ ] **11.1** Buttons pop slightly on hover; cards lift on hover.
- [ ] **11.2** Resize the browser to phone width. Pages are readable and nothing overflows (the top bar may be tight; note it if so).
- [ ] **11.3** Empty states are friendly (new accounts with no resumes, jobs, requests, invitations).

---

## Sign-off before deploying

Do not deploy until:
- [ ] Section 0, 1, 2, 5, 6 and 9 are fully ticked. (These are the core flow and privacy.)
- [ ] Sections 3, 4, 7, 8 and 10 have no failures.
- [ ] You have your real values ready: MongoDB Atlas connection string, Gemini API key, a long random `JWT_SECRET`.
