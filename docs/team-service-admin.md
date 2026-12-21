# Team and service administration

Sign in and open **Profile** to see your platform role and each team role. A user can lead Payments and observe Orders in the same session. Legacy incident permissions continue to govern incident actions.

## Teams

Open the member count to view a roster. A platform admin can appoint and remove leads. Leads can add, change and remove observers and responders on their own team. Nobody can edit their own membership. Inactive members can be removed, but they cannot receive a role.

The management roster and active-user picker use paged API searches. The picker checks the full team detail to avoid offering an existing member as a new grant. A rejected write refreshes the session and relevant lists. Team deletion requires an empty roster and no owner or supporter links.

## Services

A platform admin can filter **Unmapped** to review existing services. Choose **Ownership** to change the owner or supporters. Choosing a supporter as the owner automatically removes that team from the supporting list. A previous owner only remains a supporter if explicitly selected. Saving sends the complete selection, including an empty array when the last supporter is removed.

Creating a service requires an owner. Ordinary detail and health edits use separate endpoints. New ownership controls depend on both the current-user contract and a working admin report. The team API offers pagination without name search, so the client loads the team names in pages of 50 and shares one searchable directory across the service catalog. This trades an initial request per page for fast filtering and avoids per-service name lookups.

## Browser verification

Run from the frontend repository with Node.js 22 and npm.

```sh
npm ci
npx playwright install chromium
npm run test:admin
npm run build
```

If Chrome is already installed, PowerShell can use it instead of downloading Chromium.

```powershell
$env:PW_BROWSER_CHANNEL = 'chrome'
npm run test:admin
```

The suite starts Vite on loopback port 4188 and intercepts root API requests in a fresh browser context for each case. No credentials or running backend are needed. The synthetic fixtures cover the membership and ownership contracts and older API responses. Live backend verification remains separate.

The backend contracts are documented in the [team membership guide](https://github.com/Abdellah0x1/Incident-Management-Platform/blob/main/docs/team-memberships.md) and [service ownership guide](https://github.com/Abdellah0x1/Incident-Management-Platform/blob/main/docs/service-ownership.md).
