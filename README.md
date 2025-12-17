# Google Sheet to Calendar Sync

An automated event synchronization system built with Google Apps Script (GAS) and deployed using CLASP. Events are managed via Google Sheets and synced to Google Calendar with a simple dropdown interface.

## Features

- Simple dropdown interface to sync/remove events
- Automatic event creation in Google Calendar
- Event deletion from calendar with one click
- Real-time status updates in Google Sheet
- Event ID tracking to prevent duplicates
- Beautiful web interface to view events
- Permission management through menu

## Prerequisites

- Google Account
- Node.js and npm installed
- CLASP CLI (already installed in this project)

## How It Works

### Sheet Structure

The system uses a Google Sheet with the following columns:

1. **Event Name** - Name of your event
2. **Event Date** - Date in YYYY-MM-DD format (or use date picker)
3. **Start Time** - Start time in HH:MM format (e.g., 09:30)
4. **End Time** - End time in HH:MM format (e.g., 14:00)
5. **Action** - Dropdown menu to select "Sync" or "Remove"
6. **Status** - Auto-updated status (Synced, Error, etc.)
7. **Event ID** - Hidden column storing calendar event ID

### Workflow

1. Add event details in the sheet
2. Select **"Sync"** from the Action dropdown to add the event to your calendar
3. Select **"Remove"** from the Action dropdown to delete the event from your calendar
4. Status column updates automatically
5. Event cannot be synced twice (protected by Event ID)

## Deployment Instructions

### Step 1: Login to CLASP

First, authenticate with your Google account:

```bash
cd GAS
clasp login
```

This will open a browser window for you to authorize CLASP with your Google account.

### Step 2: Create a New Apps Script Project

Create a new Google Apps Script project:

```bash
clasp create --type sheets --title "Calendar Sync"
```

This will:
- Create a new Apps Script project
- Create a Google Sheet automatically
- Update the `.clasp.json` file with your project's script ID

### Step 3: Push Your Code

Upload your code to Google Apps Script:

```bash
clasp push
```

### Step 4: Open the Spreadsheet

Open your Google Sheet:

```bash
clasp open --addon
```

This will open the Google Sheet in your browser. You should see:
- An "Events" sheet with sample data
- A "Calendar Sync" menu at the top

### Step 5: Grant Calendar Permissions

In the Google Sheet:
1. Click on "Calendar Sync" menu
2. Click "Grant Calendar Permissions"
3. Authorize the script to access your calendar
4. You're ready to sync events!

### Step 6: (Optional) Deploy as Web App

If you want a standalone web interface:

```bash
clasp deploy --description "Calendar sync web app"
```

Then in the Apps Script editor (run `clasp open`):
1. Click "Deploy" → "Manage deployments"
2. Click "Edit" on your deployment
3. Set "Execute as" to "Me"
4. Set "Who has access" to "Anyone"
5. Click "Deploy"
6. Copy the web app URL provided

## Usage

### Using the Google Sheet (Recommended)

1. Open your Google Sheet (use `clasp open --addon`)
2. Add event details in each row:
   - Event Name: "Team Meeting"
   - Event Date: 2025-12-20 (or use the date picker)
   - Start Time: 10:00
   - End Time: 11:00
3. In the **Action** column, click the dropdown
4. Select **"Sync"** to add the event to your calendar
5. The Status column will update to "Synced ✓"
6. To remove an event, select **"Remove"** from the Action dropdown

### Using the Web Interface

1. Deploy as web app (see Step 6 above)
2. Open the web app URL
3. Click "Open Google Sheet" to access your events
4. Click "View All Events" to see a formatted table of events

## Project Structure

```
GAS/
├── .clasp.json          # CLASP configuration
├── appsscript.json      # Apps Script manifest with Calendar API scope
├── Code.gs              # Backend logic (Google Apps Script)
├── Index.html           # Frontend interface (HTML/CSS/JS)
├── .gitignore          # Git ignore file
├── README.md           # This file
└── DEPLOY_INSTRUCTIONS.md
```

## Features Explained

### Dropdown Action Menu

The Action column has data validation that only allows two options:
- **Sync** - Creates the event in Google Calendar
- **Remove** - Deletes the event from Google Calendar

### Automatic Status Updates

The Status column updates automatically based on the action:
- `Synced ✓` - Event successfully added to calendar
- `Removed from calendar` - Event successfully removed
- `Already synced` - Trying to sync an event that's already in the calendar
- `Error: ...` - Various error messages (missing fields, invalid date/time, etc.)

### Event ID Tracking

The hidden Event ID column stores the Google Calendar event ID:
- Prevents duplicate events
- Allows precise event deletion
- Automatically managed by the system

### onEdit Trigger

The system uses an `onEdit` trigger that runs automatically when you:
- Select "Sync" or "Remove" from the dropdown
- No manual button clicking required
- Instant feedback via status updates and toast notifications

### Menu Functions

The "Calendar Sync" menu provides:
- **Setup Sheet** - Recreate the sheet structure if needed
- **Open Web Interface** - Launch the web UI in a modal dialog
- **Grant Calendar Permissions** - Initialize calendar access

## Updating the App

After making changes to your code:

```bash
clasp push
```

If you need to create a new deployment version:

```bash
clasp deploy --description "Description of changes"
```

## Troubleshooting

### Authentication Issues

If you have trouble logging in:
```bash
clasp logout
clasp login
```

### Permission Errors

If you get permission errors:
1. Open the sheet
2. Click "Calendar Sync" menu → "Grant Calendar Permissions"
3. Accept all permission prompts

### Checking Logs

View execution logs:
```bash
clasp logs
```

### Opening the Script Editor

```bash
clasp open
```

### Viewing Deployments

```bash
clasp deployments
```

### Event Not Syncing

Check for these common issues:
- Date format should be YYYY-MM-DD (e.g., 2025-12-20)
- Time format should be HH:MM (e.g., 14:00 for 2 PM)
- End time must be after start time
- All required fields must be filled

### Event Already Synced Error

If you need to modify an event:
1. Select "Remove" to delete it from the calendar
2. Wait for status to update
3. Modify the event details
4. Select "Sync" again

## Advanced Usage

### Changing Calendar

By default, events sync to your default Google Calendar. To use a different calendar:

1. Open Code.gs in the script editor
2. Find the `getCalendar()` function
3. Modify the calendar name or use a different calendar selection method

### Time Zone

The app uses the time zone specified in `appsscript.json` (default: America/Los_Angeles). To change:

1. Edit `appsscript.json`
2. Change `"timeZone"` to your timezone (e.g., "America/New_York", "Europe/London")
3. Run `clasp push`

## Sample Data

The system includes sample events:
- Team Meeting (2025-12-20, 10:00-11:00)
- Lunch with Client (2025-12-21, 12:00-13:30)
- Project Review (2025-12-22, 14:00-15:30)

## Support

For issues or questions:
1. Check the Status column for error messages
2. Review the Apps Script logs using `clasp logs`
3. Verify calendar permissions via the menu
4. Check that date/time formats are correct

## License

This project is open source and available for personal and commercial use.
