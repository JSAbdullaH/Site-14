# Portfolio Project - Project Closure (Stage 5)

## Introduction

Stage 5 is about closing the project. In this stage we document what the MVP delivered, compare it with the objectives we set in the Project Charter, reflect on the whole lifecycle from ideation to delivery, and present the journey and a live demo to stakeholders.

The value of this stage is that it turns six weeks of work into lessons the team can carry forward. Stage 4 recorded how we built the MVP sprint by sprint; this document steps back and looks at the project as a whole: what we achieved, where we fell short and why, and what we would do differently next time.

---
## Table of Contents
- [0. Results Summary](#0-results-summary)
- [1. Lessons Learned](#1-lessons-learned)
- [2. Team Retrospective](#2-team-retrospective)
- [3. Project Presentation](#3-project-presentation)
- [4. Live Demo](#4-live-demo)
- [5. Authors](#5-authors)
---

## 0. Results Summary

### 0.1 The MVP

SITE14 is an operations tracking platform for field service companies. A worker's phone, paired by QR code, sends location readings during working hours; the platform turns them into work sessions, zone events, alerts and a daily record, and managers export that record as verifiable PDF reports.

The MVP is made of three applications that share one API:

| Part | What it does |
|---|---|
| Web dashboard | Company sign-up, sites and zones, employees, live map, tasks, daily records, history, alerts and reports, in English and Arabic |
| Backend API | REST API on Node.js and Express with a PostgreSQL database, deployed on Cranl |
| Worker tracking app | iPhone app with an Apple Watch companion that pairs by QR code and shares location in the background |

### 0.2 Core Functionalities

| Feature | What it does |
|---|---|
| Accounts and roles | A company registers, verifies its email and invites site managers; users sign in with a password or a one-time code |
| Sites and zones | A company runs several sites at once, each with a boundary and work zones drawn on Google Maps |
| Employees | Managers add employees one by one or by CSV and record each worker's consent |
| Device pairing | A worker's phone or Apple Watch is paired with a QR code or a short link |
| Live map | Every worker on a site is shown on the map, coloured by status: on shift, outside a zone, offline or no consent |
| Work sessions | A shift opens when the worker arrives inside the site and closes when they leave, with no check-in button |
| Alerts and notifications | Zone exits, offline devices, working-hour limits and presence in outdoor zones during the midday ban raise alerts for the manager |
| Tasks | Managers assign tasks to a person or a crew and track their status |
| Daily record and corrections | Each worker's day is built from the readings; a correction is added on top with a reason and an author, and the original is never erased |
| History and replay | Managers review any past day and replay a worker's path on the map |
| Reports | Daily, weekly and monthly PDF reports, each with a reference number and a SHA-256 fingerprint so a client can verify it was not edited |


### 0.3 Results Against the Project Charter

We compared the MVP with the in-scope list in [Stage 2, Section 2](./Stage2.md#2-define-scope).

| Charter scope item | Status | Notes |
|---|---|---|
| IoT device integration | Changed | No wearable met our requirements within the MVP time and budget, so the worker's own phone became the tracking device, through the web tracker or our iPhone and Apple Watch app. The app is available on TestFlight and has not yet been approved on the App Store |
| Backend and API | Delivered | REST API that receives, validates and stores readings, deployed on Cranl |
| Database structure | Delivered | PostgreSQL with company isolation and append-only history enforced in the database |
| Multiple project sites per company | Delivered | |
| Task and workload assignment | Delivered | |
| Company registration and authentication | Delivered | Each company can only access its own data |
| Employee profiles and records | Delivered | Consent is recorded by the manager, not on the device |
| Live map | Delivered | |
| Geofencing | Delivered | Zone entry and exit are detected for every worker |
| Automated alerts | Delivered | Zone exits, working-hour limits and the midday outdoor work ban, completed in Sprint 6 |
| Movement logs and history | Delivered | Tamper-evident, with path replay |
| Reports and exports | Delivered | Daily, weekly and monthly PDF reports with a verifiable reference |
| Landing page | Delivered | |

**SMART objectives.** The three objectives in our Charter measure results for a client: weekly insight reports in the first month, 50% less time on manual reporting, and 10% fewer non-productive paid hours. They can only be measured once a pilot client uses SITE14 on real sites, so they are the first step after this stage rather than a result of it.

### 0.4 Key Outcomes

* **12 of 13** in-scope items delivered as planned, and **1** delivered in a changed form (the tracking device).
* **3 applications** working together: the web dashboard, the backend API and the iPhone app with its Apple Watch companion.
* **Mentor feedback addressed:** during testing, mentors asked us to add Arabic, improve how work-session times are calculated, and stop relying on long drop-down lists for choosing employees. All three were changed before this stage.

---

## 1. Lessons Learned

### 1.1 What Went Well

* **Regular updates and check-ins.** We shared progress often, so problems surfaced early and nobody worked blind.
* **Deep discussions about direction.** Big decisions, such as moving from a safety platform to an operations tracker or from a wearable to the worker's phone, were discussed as a team before we committed, and each was recorded with its reason.
* **Covering each other's gaps.** Each of us had weaker areas. Instead of leaving someone stuck, we offered help from our own strengths, which kept the whole product moving.
* **Rules in the database, not by convention.** Company isolation and append-only history are enforced by PostgreSQL itself, so they hold no matter which code path writes the data.

### 1.2 Challenges and How We Addressed Them

| Challenge | How we addressed it |
|---|---|
| **Time.** Building a product of this size in a few weeks, while each of us also had a job or university, was the hardest part of the project | One-week sprints kept each iteration small, and we cut work that did not serve the core journey, such as Docker, the CI pipeline and analytics dashboards |
| **Different readings of the same ticket.** We come from very different backgrounds, so the same user story meant different things to different people, and we often believed we agreed when we did not | Grooming sessions before each sprint to agree what a ticket asks for and what "done" means |
| **Front and back did not fit at merge.** The two halves of a feature were often built by different people | Merging early and reviewing together what each of us was working on |
| **The board did not show real progress.** Work was built but not moved to Done | A full status review on 21 November, and updating status at the stand-up |
| **The hardware decision came late** | The worker's phone became the tracking device, which also gave us the iPhone and Apple Watch app |

### 1.3 What We Would Do Differently

* **Agree on our terms first.** Write down what each key term means for the project, and walk through every user story together in grooming until each of us can explain it the same way.
* **Manage time from day one.** Plan around everyone's real availability outside the project, and protect the end date of each sprint.
* **Divide roles more clearly.** Give each feature one owner from frontend to backend, so fewer handovers happen at merge time.
* **Test the riskiest part first.** Prototype the hardware path in the first week instead of the fifth sprint.
* **Write the Arabic version as content, not translation.** Much of our thinking during the build was in English, and the Arabic interface reads like a translation. We want to rewrite it in language closer to how our clients speak.

---

## 2. Team Retrospective

At the end of the project the whole team met for a final retrospective. We discussed the hardest parts of the project, where there is room to develop new features, and how to improve the product. We used the three guiding questions below.

### What worked well as a team?

Regular updates and check-ins, deep discussions about the direction we wanted to take, and real cooperation: when one of us was weak in an area, the others stepped in with their strengths.

### What challenges did we face, and how were they resolved?

Time was the biggest challenge. Finishing a project of this size alongside jobs and university was daunting. We handled it with short sprints, by cutting work that did not serve the core journey, and by helping each other on whatever was blocking. The other challenges, from grooming to merging to tracking, are covered in [Section 1.2](#12-challenges-and-how-we-addressed-them) and in the [Stage 4 retrospectives](./Stage4.md#2-retrospectives).

### How can we improve collaboration in the future?

* Clarify our terminology and how we run grooming, because we come from very different backgrounds and can read the same feature in different ways while each believing we understand the others.
* Manage our time better.
* Divide roles more clearly.

### Ideas for the product

| Idea | Why |
|---|---|
| Rewrite the Arabic content | Make it sound like our clients, not like a translation |
| Run a pilot with a real client | Measure the SMART objectives from our Charter |
| Dedicated wearables | Hardware that runs our software and can be extended later |
| Analytics across sites | Trends built on the record SITE14 now keeps |

---

## 3. Project Presentation

**Link:** [SITE14 · Stage 5 Presentation (PDF)](./stage5-evidence/SITE14-Stage5-Presentation.pdf)

> **Note:** This version of the deck may still be in outline form. We are refining the delivery and making the presentation more interactive before the final session.

The deck follows the structure suggested for this stage:

| Part | What it covers |
|---|---|
| Introduction | The problem, the solution and the team |
| Project process | Ideation, planning, technical documentation and development, with the research behind our key decisions |
| Technical showcase | Tools, tech stack, architecture, database, backend, interface and mobile app, then each feature and how it works |
| Results | What we shipped, compared with the Charter |
| Bonus track | How our marketing demo on the Holberton floor pushed us |
| Lessons learned | Challenges, how we solved them, and what we would do differently |
| Conclusion and demo | Next steps and a live demonstration of the MVP |

---

## 4. Live Demo

**Link:** [SITE14 · MVP Demo Video](https://drive.google.com/file/d/1J9ZKBuJG7leuW5TT28tZqvRpNDjzX_io/view?usp=sharing)

The demo follows one worker's day from start to finish:

1. Sign in and open a site with its zones on the live map.
2. Pair a phone with a QR code and watch the worker appear.
3. Walk out of a zone and see the alert arrive.
4. Assign a task and mark it complete.
5. Open the daily record, add a correction and replay the path.
6. Generate the PDF report and show its reference.

---

## 5. Authors

* **Laila Khalid** — [GitHub](https://github.com/laila-khalid)
* **Abdullah Alzara** — [GitHub](https://github.com/JSAbdullaH)
* **Faisal Alshahrani** — [GitHub](https://github.com/call-me-prof)
* **Saad Alatar** — [GitHub](https://github.com/SaadTAr)
