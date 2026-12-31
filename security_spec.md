# Security Spec — Ashok Jade & Sons Rajureshwar Jewellers

## 1. Data Invariants
1. Public visitors can read only `/rates/live`; they cannot list `/rates` or modify rates.
2. Only a verified shop owner (`email_verified == true` and email `p.ganeshkar8788@gmail.com`, or an existing doc in `/admins/{uid}`) can create/update `/rates/live`.
3. Any customer can submit a `/bookings/{bookingId}` document **only** with `status == 'Pending'`, server timestamps (`request.time`), strict field allowlist, and valid Indian mobile number (`^[6-9][0-9]{9}$`).
4. Nobody except a verified admin can `get`, `list`, `update`, or `delete` `/bookings/{bookingId}` (PII isolation for phone numbers & addresses).
5. Customers cannot spoof `phoneVerified: true` unless signed in with a Firebase Phone Auth token (`request.auth.token.phone_number != null`).
6. Booking immutable fields (`bookingCode`, `metal`, `weightGrams`, `customerMobile`, `createdAt`) cannot be altered during admin updates.
7. `/admins/{adminId}` is never writable by clients (prevents self-escalation).

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. Unauthenticated `update` on `/rates/live` -> `PERMISSION_DENIED`
2. Non-admin verified user `update` on `/rates/live` -> `PERMISSION_DENIED`
3. Spoofed unverified email matching owner (`email_verified: false`) writing `/rates/live` -> `PERMISSION_DENIED`
4. Shadow field (`extra: true`) injected on `/rates/live` -> `PERMISSION_DENIED`
5. Negative or zero gold rate on `/rates/live` -> `PERMISSION_DENIED`
6. Unauthenticated `list` on `/bookings` (PII scrape) -> `PERMISSION_DENIED`
7. Non-admin signed-in user `get` on `/bookings/b1` -> `PERMISSION_DENIED`
8. Customer creating booking with `status: 'Confirmed'` -> `PERMISSION_DENIED`
9. Customer creating booking with `phoneVerified: true` without phone auth -> `PERMISSION_DENIED`
10. Customer creating booking with invalid mobile `"12345"` -> `PERMISSION_DENIED`
11. Customer creating booking with spoofed client timestamp -> `PERMISSION_DENIED`
12. Signed-in user creating `/admins/{ownUid}` for privilege escalation -> `PERMISSION_DENIED`
