# Role & Power Distribution

Captured directly from project specification notes.

---

## 1. Admin
- **Directory Management (Current Phase — reflects on Home Page):**
  1. Edit **Student Council** info
  2. Edit **Complaint Contacts** info
  3. Edit **Hostel Staff** info
- **Ticket Resolution (Next Phase — Feed):**
  - Mark a ticket as **Resolved**.

---

## 2. Super Admin
- Inherits **all Admin powers** (full directory editing + mark ticket resolved).
- **Role Management (Current Phase):**
  - **Make anyone an Admin** (promote/manage admin roles).
- **Moderation (Next Phase — Feed):**
  - **Delete any post / ticket**.

---

## 3. Student — Ticket Raiser *(Next Phase: Feed Page)*
- Can post / raise a ticket (**limit: max 2 tickets per day**).
- Can **edit** their own ticket.
- Can **delete** their own raised ticket.
- **Status Lock Rule:** Can edit or delete their own ticket **only while its status is `Open` or `Reopen`** — once `Closed` / `Resolved`, editing and deleting are **locked**.
- **Reject / Reopen Rule:** Can **reject** an Admin's resolution on their own ticket if the issue is not actually resolved (reopening it; FAQ notes up to 2 reopens / 24h auto-close window if unconfirmed).

---

## 4. Student — Viewer *(Next Phase: Feed Page)*
- Can **upvote** a ticket (**1 time** per ticket per student).
- Can **view the student profile** of the student who raised the ticket.
