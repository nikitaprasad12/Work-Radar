# WorkRadar · Team workspace

Light, topographic-contour team app led by **Nikita Prasad** (Team Lead, admin).
Check-ins, Goals, Meetings, Action Items, Reports, Team Directory, Projects, Recognition, Settings.

## Run
Open `index.html` in a browser. No server or install needed.
Or build from source: `python3 build.py` (joins `src/*` into `dist/index.html`).

## Sign in
12 demo accounts, password `workradar`. Nikita Prasad (`nikita@workradar.demo`) is admin; everyone else is a member.
Anyone can also create an account from the sign-up screen.

## Honest limits
- Accounts and data live only in this browser (localStorage). Passwords are salted and hashed, but this is a prototype, not real server security.
- Google Calendar, Slack and GitHub are placeholders labelled "Not connected".
