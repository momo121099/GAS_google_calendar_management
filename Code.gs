// Google Sheet to Calendar Sync App

// Configuration
const SHEET_NAME = 'Events';
const TIMEZONE = 'America/New_York'; // Change this to your timezone
const CALENDAR_NAME = ''; // Empty = each person uses their own default calendar

/**
 * Runs when the spreadsheet is opened - sets up menu and permissions
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('Calendar Sync')
    .addItem('Setup Sheet', 'setupSheet')
    .addItem('Install Sync Trigger', 'installTrigger')
    .addItem('Open Web Interface', 'showWebInterface')
    .addSeparator()
    .addItem('Grant Calendar Permissions', 'requestCalendarPermission')
    .addToUi();

  // Auto-setup sheet if it doesn't exist
  setupSheet();
}

/**
 * Sets up the sheet with headers and data validation
 */
function setupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  // Set up headers
  const headers = ['Event Name', 'Event Date', 'Timezone', 'Start Time', 'End Time', 'Action', 'Status', 'Event ID'];
  const headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setValues([headers]);
  headerRange.setFontWeight('bold').setBackground('#4285F4').setFontColor('#FFFFFF');
  sheet.setFrozenRows(1);

  // Set column widths
  sheet.setColumnWidth(1, 200); // Event Name
  sheet.setColumnWidth(2, 120); // Event Date
  sheet.setColumnWidth(3, 80);  // Timezone
  sheet.setColumnWidth(4, 100); // Start Time
  sheet.setColumnWidth(5, 100); // End Time
  sheet.setColumnWidth(6, 100); // Action
  sheet.setColumnWidth(7, 150); // Status
  sheet.setColumnWidth(8, 250); // Event ID (hidden later)

  // CLEAR ALL existing data validation first to remove old rules
  sheet.getRange('A2:H1000').clearDataValidations();

  // Add data validation for Timezone column (column C)
  const timezoneRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['ET', 'CT', 'MT', 'PT', 'AKT', 'HT'], true)
    .setAllowInvalid(false)
    .setHelpText('ET=Eastern, CT=Central, MT=Mountain, PT=Pacific, AKT=Alaska, HT=Hawaii')
    .build();

  const timezoneRange = sheet.getRange('C2:C1000');
  timezoneRange.setDataValidation(timezoneRule);

  // Add data validation for Action column (column F)
  const actionRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['Sync', 'Remove'], true)
    .setAllowInvalid(false)
    .build();

  const actionRange = sheet.getRange('F2:F1000');
  actionRange.setDataValidation(actionRule);

  // Hide Event ID column (now column 8)
  sheet.hideColumns(8);

  // Add sample data if sheet is empty
  if (sheet.getLastRow() === 1) {
    const sampleData = [
      ['Team Meeting', '2025-12-20', 'ET', '10:00', '11:00', '', '', ''],
      ['Lunch with Client', '2025-12-21', 'PT', '12:00', '13:30', '', '', ''],
      ['Project Review', '2025-12-22', 'ET', '14:00', '15:30', '', '', '']
    ];
    sheet.getRange(2, 1, sampleData.length, sampleData[0].length).setValues(sampleData);
  }

  SpreadsheetApp.getActiveSpreadsheet().toast('Sheet setup complete! Use the Action dropdown to Sync or Remove events.', 'Setup Complete', 5);
}

/**
 * Installs the edit trigger (run this once to enable auto-sync)
 */
function installTrigger() {
  // Delete any existing triggers first
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(trigger => {
    if (trigger.getHandlerFunction() === 'onEditTrigger') {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  // Create new installable trigger
  ScriptApp.newTrigger('onEditTrigger')
    .forSpreadsheet(SpreadsheetApp.getActive())
    .onEdit()
    .create();

  SpreadsheetApp.getUi().alert(
    'Trigger Installed!',
    'The sync trigger has been installed successfully.\n\nNow when you select "Sync" or "Remove" from the Action dropdown, it will automatically sync with your calendar.',
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

/**
 * Installable trigger that runs when a cell is edited
 * This has full permissions unlike simple onEdit trigger
 */
function onEditTrigger(e) {
  const sheet = e.source.getActiveSheet();

  // Only process edits in the Events sheet
  if (sheet.getName() !== SHEET_NAME) {
    return;
  }

  const range = e.range;
  const row = range.getRow();
  const col = range.getColumn();

  // Only process edits in the Action column (column 6) and not the header row
  if (col !== 6 || row === 1) {
    return;
  }

  const action = e.value;

  if (action === 'Sync') {
    syncEvent(sheet, row);
  } else if (action === 'Remove') {
    removeEvent(sheet, row);
  }
}

/**
 * Syncs a single event to Google Calendar
 */
function syncEvent(sheet, row) {
  try {
    const eventName = sheet.getRange(row, 1).getValue();
    const eventDateValue = sheet.getRange(row, 2).getValue();
    const timezone = sheet.getRange(row, 3).getValue() || 'ET'; // Default to ET
    const startTime = sheet.getRange(row, 4).getValue();
    const endTime = sheet.getRange(row, 5).getValue();
    const existingEventId = sheet.getRange(row, 8).getValue();

    // Get display values to avoid timezone issues
    const eventDateDisplay = sheet.getRange(row, 2).getDisplayValue();
    const startTimeDisplay = sheet.getRange(row, 4).getDisplayValue();
    const endTimeDisplay = sheet.getRange(row, 5).getDisplayValue();

    // Validate required fields
    if (!eventName || !eventDateValue || !startTimeDisplay || !endTimeDisplay) {
      sheet.getRange(row, 7).setValue('Error: Missing fields');
      sheet.getRange(row, 6).clearContent(); // Clear action
      return;
    }

    // Check if already synced
    if (existingEventId) {
      sheet.getRange(row, 7).setValue('Already synced');
      sheet.getRange(row, 6).clearContent();
      SpreadsheetApp.getActiveSpreadsheet().toast('Event already synced. Use Remove first if you want to re-sync.', 'Already Synced', 3);
      return;
    }

    // Parse date using DISPLAY value to avoid timezone issues
    Logger.log(`Display value: ${eventDateDisplay}`);
    Logger.log(`Start time display: ${startTimeDisplay}`);
    Logger.log(`End time display: ${endTimeDisplay}`);

    // Parse date from display value or formatted string
    let year, month, day;

    // Try multiple date formats
    // Format: YYYY-MM-DD
    let dateParts = eventDateDisplay.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);

    // Format: MM/DD/YYYY or M/D/YYYY
    if (!dateParts) {
      dateParts = eventDateDisplay.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      if (dateParts) {
        month = parseInt(dateParts[1]) - 1; // Month is 0-indexed
        day = parseInt(dateParts[2]);
        year = parseInt(dateParts[3]);
        Logger.log(`Parsed MM/DD/YYYY: ${year}-${month+1}-${day}`);
      }
    } else {
      year = parseInt(dateParts[1]);
      month = parseInt(dateParts[2]) - 1; // Month is 0-indexed
      day = parseInt(dateParts[3]);
      Logger.log(`Parsed YYYY-MM-DD: ${year}-${month+1}-${day}`);
    }

    // Fallback: use Date object but extract components carefully
    if (!dateParts) {
      if (eventDateValue instanceof Date) {
        // Use UTC methods to avoid timezone shift
        year = eventDateValue.getUTCFullYear();
        month = eventDateValue.getUTCMonth();
        day = eventDateValue.getUTCDate();
        Logger.log(`Parsed from Date UTC: ${year}-${month+1}-${day}`);
      } else {
        throw new Error('Invalid date format');
      }
    }

    const localDate = new Date(year, month, day, 0, 0, 0, 0);
    Logger.log(`Base date created: ${localDate.toString()}`);

    // Parse times using DISPLAY values to get exactly what user typed
    const startDateTime = parseDateTime(localDate, startTimeDisplay);
    const endDateTime = parseDateTime(localDate, endTimeDisplay);

    Logger.log(`Original Start (${timezone}): ${startDateTime.toString()}`);
    Logger.log(`Original End (${timezone}): ${endDateTime.toString()}`);
    Logger.log(`Start hours: ${startDateTime.getHours()}, minutes: ${startDateTime.getMinutes()}`);
    Logger.log(`End hours: ${endDateTime.getHours()}, minutes: ${endDateTime.getMinutes()}`);
    Logger.log(`Start timestamp: ${startDateTime.getTime()}, End timestamp: ${endDateTime.getTime()}`);
    Logger.log(`Comparison: endDateTime (${endDateTime.getTime()}) <= startDateTime (${startDateTime.getTime()}) = ${endDateTime.getTime() <= startDateTime.getTime()}`);

    // Validate date and times
    if (isNaN(startDateTime.getTime()) || isNaN(endDateTime.getTime())) {
      sheet.getRange(row, 7).setValue('Error: Invalid date/time');
      sheet.getRange(row, 6).clearContent();
      return;
    }

    // Compare timestamps to see if end is after start
    if (endDateTime.getTime() <= startDateTime.getTime()) {
      const debugMsg = `Start: ${startDateTime.toString()}, End: ${endDateTime.toString()}`;
      Logger.log('VALIDATION FAILED: ' + debugMsg);
      sheet.getRange(row, 7).setValue('Error: End must be after start');
      sheet.getRange(row, 6).clearContent();
      return;
    }

    Logger.log('Time validation passed!');

    // Convert times from source timezone to script timezone (ET)
    const startET = convertToScriptTimezone(startDateTime, timezone);
    const endET = convertToScriptTimezone(endDateTime, timezone);

    Logger.log(`Converted Start (ET): ${startET.toString()}`);
    Logger.log(`Converted End (ET): ${endET.toString()}`);

    // Get the calendar (shared family calendar or default)
    let calendar;
    if (CALENDAR_NAME) {
      const calendars = CalendarApp.getCalendarsByName(CALENDAR_NAME);
      if (calendars.length > 0) {
        calendar = calendars[0];
      } else {
        throw new Error(`Calendar "${CALENDAR_NAME}" not found. Make sure it exists and is shared with you.`);
      }
    } else {
      calendar = CalendarApp.getDefaultCalendar();
    }

    // Create calendar event with converted times
    const event = calendar.createEvent(eventName, startET, endET);

    // Add timezone info to event description
    const originalTime = `${startDateTime.getHours()}:${String(startDateTime.getMinutes()).padStart(2, '0')} - ${endDateTime.getHours()}:${String(endDateTime.getMinutes()).padStart(2, '0')} ${timezone}`;
    const tzDisplay = `Entered as: ${originalTime}\nTimezone: ${getTimezoneName(timezone)}`;
    event.setDescription(tzDisplay);

    Logger.log(`Created event: ${originalTime} (will display in your calendar's timezone)`);

    // Store event ID and update status
    sheet.getRange(row, 8).setValue(event.getId());
    sheet.getRange(row, 7).setValue(`Synced ✓ (${timezone})`);
    sheet.getRange(row, 6).clearContent(); // Clear action dropdown

    SpreadsheetApp.getActiveSpreadsheet().toast(`Event "${eventName}" added to calendar in ${timezone}!`, 'Success', 3);

  } catch (error) {
    sheet.getRange(row, 7).setValue('Error: ' + error.message);
    sheet.getRange(row, 6).clearContent();
    SpreadsheetApp.getActiveSpreadsheet().toast('Error: ' + error.message, 'Sync Failed', 5);
  }
}

/**
 * Removes a single event from Google Calendar
 */
function removeEvent(sheet, row) {
  try {
    const eventId = sheet.getRange(row, 8).getValue();
    const eventName = sheet.getRange(row, 1).getValue();

    if (!eventId) {
      sheet.getRange(row, 7).setValue('Not synced yet');
      sheet.getRange(row, 6).clearContent();
      SpreadsheetApp.getActiveSpreadsheet().toast('This event has not been synced to calendar yet.', 'Not Synced', 3);
      return;
    }

    // Get the calendar (shared family calendar or default)
    let calendar;
    if (CALENDAR_NAME) {
      const calendars = CalendarApp.getCalendarsByName(CALENDAR_NAME);
      if (calendars.length > 0) {
        calendar = calendars[0];
      } else {
        calendar = CalendarApp.getDefaultCalendar();
      }
    } else {
      calendar = CalendarApp.getDefaultCalendar();
    }

    // Get and delete event
    const event = calendar.getEventById(eventId);

    if (event) {
      event.deleteEvent();
      sheet.getRange(row, 8).clearContent(); // Clear event ID
      sheet.getRange(row, 7).setValue('Removed from calendar');
      sheet.getRange(row, 6).clearContent(); // Clear action dropdown

      SpreadsheetApp.getActiveSpreadsheet().toast(`Event "${eventName}" removed from calendar!`, 'Removed', 3);
    } else {
      sheet.getRange(row, 7).setValue('Event not found in calendar');
      sheet.getRange(row, 8).clearContent(); // Clear invalid event ID
      sheet.getRange(row, 6).clearContent();
    }

  } catch (error) {
    sheet.getRange(row, 7).setValue('Error: ' + error.message);
    sheet.getRange(row, 6).clearContent();
    SpreadsheetApp.getActiveSpreadsheet().toast('Error: ' + error.message, 'Remove Failed', 5);
  }
}

/**
 * Parses a time string (HH:MM) or Date object and combines with date
 * Now with proper timezone handling
 */
function parseDateTime(baseDate, timeValue) {
  let hours, minutes;

  // Handle if timeValue is already a Date object (from Google Sheets time format)
  if (timeValue instanceof Date) {
    // Use UTC methods to avoid timezone conversion issues
    // Google Sheets stores times as UTC, so we extract them as UTC
    hours = timeValue.getUTCHours();
    minutes = timeValue.getUTCMinutes();

    Logger.log(`Parsed Date object (UTC) - Hours: ${hours}, Minutes: ${minutes}`);
  } else {
    // Convert to string and try to parse
    const timeStr = timeValue.toString().trim();
    Logger.log(`Parsing time string: "${timeStr}"`);

    // Try HH:MM format (24-hour)
    let timeParts = timeStr.match(/^(\d{1,2}):(\d{2})$/);

    // Try HH:MM AM/PM format
    if (!timeParts) {
      const ampmMatch = timeStr.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
      if (ampmMatch) {
        hours = parseInt(ampmMatch[1]);
        minutes = parseInt(ampmMatch[2]);
        const ampm = ampmMatch[3].toUpperCase();

        if (ampm === 'PM' && hours !== 12) {
          hours += 12;
        } else if (ampm === 'AM' && hours === 12) {
          hours = 0;
        }

        if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
          throw new Error('Invalid time. Hours must be 0-23, minutes 0-59');
        }

        // Create new date with explicit year, month, day
        const year = baseDate.getFullYear();
        const month = baseDate.getMonth();
        const day = baseDate.getDate();
        const dateTime = new Date(year, month, day, hours, minutes, 0, 0);

        Logger.log(`Created datetime: ${dateTime.toString()}`);
        return dateTime;
      }
    }

    if (!timeParts) {
      throw new Error('Invalid time format. Use HH:MM (e.g., 09:30 or 14:00) or format the cell as time');
    }

    hours = parseInt(timeParts[1]);
    minutes = parseInt(timeParts[2]);
  }

  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    throw new Error('Invalid time. Hours must be 0-23, minutes 0-59');
  }

  // Create new date with explicit year, month, day to avoid timezone issues
  const year = baseDate.getFullYear();
  const month = baseDate.getMonth();
  const day = baseDate.getDate();
  const dateTime = new Date(year, month, day, hours, minutes, 0, 0);

  Logger.log(`Final datetime: ${dateTime.toString()} (Y:${year} M:${month} D:${day} H:${hours} M:${minutes})`);

  return dateTime;
}

/**
 * Converts timezone abbreviation to full timezone name
 */
function getTimezoneName(tzAbbr) {
  const timezones = {
    'ET': 'America/New_York',
    'CT': 'America/Chicago',
    'MT': 'America/Denver',
    'PT': 'America/Los_Angeles',
    'AKT': 'America/Anchorage',
    'HT': 'Pacific/Honolulu'
  };
  return timezones[tzAbbr] || 'America/New_York';
}

/**
 * Gets the hour offset from ET (Eastern Time) - the script's timezone
 * Positive means ahead of ET, negative means behind
 */
function getTimezoneOffsetFromET(tzAbbr) {
  const offsets = {
    'ET': 0,    // ET is ET
    'CT': -1,   // CT is 1 hour behind ET
    'MT': -2,   // MT is 2 hours behind ET
    'PT': -3,   // PT is 3 hours behind ET
    'AKT': -4,  // AKT is 4 hours behind ET
    'HT': -5    // HT is 5 hours behind ET (note: HT doesn't observe DST)
  };
  return offsets[tzAbbr] || 0;
}

/**
 * Converts a datetime from source timezone to ET (script timezone)
 */
function convertToScriptTimezone(dateTime, sourceTZ) {
  const offsetHours = getTimezoneOffsetFromET(sourceTZ);

  // Add the offset to convert to ET
  // If source is PT (offset=-3), we add -3 hours (subtract 3) to get ET time
  // Example: 20:00 PT + (-3) = 17:00... wait that's wrong
  // Actually: 20:00 PT needs to become 23:00 ET (add 3 hours)
  // So we need to SUBTRACT the offset
  const etDateTime = new Date(dateTime);
  etDateTime.setHours(etDateTime.getHours() - offsetHours);

  return etDateTime;
}

/**
 * Simple function to authorize calendar access from script editor
 * Run this from the Apps Script editor to grant permissions
 */
function authorizeCalendar() {
  try {
    const calendar = CalendarApp.getDefaultCalendar();
    const calendarName = calendar.getName();
    Logger.log('Successfully authorized! Calendar name: ' + calendarName);
    return 'Authorization successful! Calendar: ' + calendarName;
  } catch (error) {
    Logger.log('Authorization failed: ' + error.message);
    throw error;
  }
}

/**
 * Requests calendar permission (helps with authorization)
 */
function requestCalendarPermission() {
  try {
    const calendar = CalendarApp.getDefaultCalendar();
    const calendarName = calendar.getName();
    SpreadsheetApp.getUi().alert(
      'Permission Granted',
      `Successfully connected to calendar: ${calendarName}\n\nYou can now use the Action dropdown to sync events.`,
      SpreadsheetApp.getUi().ButtonSet.OK
    );
  } catch (error) {
    SpreadsheetApp.getUi().alert(
      'Permission Required',
      'Please grant calendar access when prompted.\n\nError: ' + error.message,
      SpreadsheetApp.getUi().ButtonSet.OK
    );
  }
}

/**
 * Shows web interface (optional)
 */
function showWebInterface() {
  const html = HtmlService.createHtmlOutputFromFile('Index')
    .setWidth(600)
    .setHeight(400);
  SpreadsheetApp.getUi().showModalDialog(html, 'Calendar Sync Interface');
}

/**
 * Serves the HTML web app (for standalone deployment)
 */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Sheet to Calendar Sync')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Gets all events from the sheet (for web interface)
 */
function getEvents() {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);

    if (!sheet) {
      return {
        success: false,
        message: 'Events sheet not found. Please run setup first.'
      };
    }

    const data = sheet.getDataRange().getValues();

    if (data.length <= 1) {
      return {
        success: true,
        events: [],
        sheetUrl: SpreadsheetApp.getActiveSpreadsheet().getUrl()
      };
    }

    const headers = data[0];
    const events = data.slice(1).map((row, index) => {
      const event = {};
      headers.forEach((header, colIndex) => {
        event[header] = row[colIndex];
      });
      event.rowNumber = index + 2;
      return event;
    });

    return {
      success: true,
      events: events,
      sheetUrl: SpreadsheetApp.getActiveSpreadsheet().getUrl()
    };
  } catch (error) {
    return {
      success: false,
      message: 'Error getting events: ' + error.message
    };
  }
}

/**
 * Gets the Google Sheet URL
 */
function getSheetUrl() {
  try {
    return {
      success: true,
      url: SpreadsheetApp.getActiveSpreadsheet().getUrl()
    };
  } catch (error) {
    return {
      success: false,
      message: 'Error getting sheet URL: ' + error.message
    };
  }
}
