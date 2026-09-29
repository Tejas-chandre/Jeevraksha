JeevRaksha Laboratory Role Frontend

This folder is designed to match the structure used by the Para-veterinary role:
- One top header per page (no duplicate page-title card).
- Dashboard greeting appears only on the dashboard.
- Metric cards are clickable and show a green selected state.
- Lists/tables and summary blocks are clickable where they lead to a workflow.
- Laboratory logo is bundled locally as assets/jeevraksha-logo.svg.
- Data is read/written through ../../services/laboratoryDataService via laboratoryStorage.js.

Expected route paths:
/laboratory/dashboard
/laboratory/sample-management
/laboratory/sample-testing
/laboratory/results-reports
/laboratory/sample-tracking
/laboratory/alerts-notifications
/laboratory/profile-settings


Latest UI corrections:
- Alerts & Notifications is no longer shown in the laboratory sidebar.
- Alerts & Notifications is opened only from the bell button in the top header.
- The profile dropdown contains only Profile & Settings.
- Profile & Settings now navigates to /laboratory/profile-settings.
- The sidebar profile card also opens /laboratory/profile-settings.
- The bundled JeevRaksha logo remains connected from assets/jeevraksha-logo.svg.
- Header sizing was tightened so long laboratory officer names do not overflow the header.
- Non-dashboard pages use a single page header; duplicate inner title cards are not included.
