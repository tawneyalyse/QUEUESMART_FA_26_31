# QueueSmart final project

## Run locally

Use Node.js 20 or newer, npm and a running MySQL-compatible database. Verification used MariaDB 11.8.9 and separate Chromium sessions.

1. For a fresh database, execute `sql-queries.txt` in MySQL Workbench or your SQL client. This creates the tables and five services. For an existing A4 database with that schema, keep its data and skip initialization.
2. Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` and `DB_NAME` for the application account, and set `SESSION_SECRET` to a private random string. Defaults for local development are localhost, 3306, root, an empty password and queuesmart. Set environment variables in the same terminal used to start the app.
3. Run `npm ci`, then `npm start`. Open http://localhost:3000 and register separate customer and administrator demo accounts. Registration creates a customer. In the database, promote your designated demo administrator with the statement below, substituting its registered email. Log in after the change.
4. Run `npm test -- --runInBand` to regenerate backend coverage. Open `coverage/lcov-report/index.html` for the HTML version.

~~~sql
UPDATE UserCredentials SET role = 'Administrator'
WHERE email = 'your-registered-admin@example.test';
~~~

## Team demo

1. **Administrator integration.** Sign in as an administrator, create a service with a ten-minute expected duration, and reload Manage Services. Open Queue Status to see the database-backed counts.
2. **Smart notification.** In separate customer sessions, join the same service twice using two different accounts. The second customer sees ten minutes and a join confirmation. Serve the first customer from Manage Queues. Open or refresh the second customer's Notifications page to see the five-minute alert. The threshold is inclusive. Joining or advancing a queue checks each applicable estimate, and the saved alert identifies its visit so later advances do not repeat it. Serve the second customer.
3. **Reports.** Open Reports, review the customers and visits, and download the CSV. It includes service details, visit outcomes, distinct customers served, visits served and average minutes from joining until called. The average uses served visits with recorded times. A customer who leaves is included in history. Sign out and back in to demonstrate that visits persist.

## Submission evidence

The demo folder contains a CSV downloaded from the administrator page using fictional accounts. Three demo visit timestamps were set six minutes earlier to illustrate the average. The coverage summary comes from the Jest run. Tests use database mocks, and the application was separately exercised with a running SQL database.

For Canvas, include the GitHub URL, actual member contributions and discussion notes, coverage, an example report and its explanation in the group's Word or PDF. Use the shared repository's real commit history. Each member should be prepared to demonstrate and explain their contribution.
