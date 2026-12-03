# ShelfStack backend

## Seed local demo data

Demo seeding is disabled by default. With the `shelfstack` database available, enable it for a local backend startup in PowerShell:

```powershell
$env:SHELFSTACK_SEED_DEMO_DATA = "true"
.\mvnw.cmd spring-boot:run
```

The seed is idempotent: it creates the admin and five reader accounts, eight genres, thirteen books with the existing cover assets, three plans, and the sample memberships only when their records are missing. It assigns Student to `user1@gmail.com`, Reader to `user2@gmail.com`, Scholar to `user3@gmail.com` and `user4@gmail.com`, and leaves `user5@gmail.com` without a membership. New demo accounts use the password `123123`; the password is stored as a BCrypt hash.

The Student plan is free and activates immediately. Reader and Scholar plan selection uses Razorpay; configure `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` before selecting a paid plan. `FRONTEND_BASE_URL` can override the local payment callback base URL.

Run the frontend separately from `frontend\shelfstack-frontend` with `pnpm run dev`. Once the initial data has been seeded, unset `SHELFSTACK_SEED_DEMO_DATA` if you do not want demo setup enabled on later starts.
