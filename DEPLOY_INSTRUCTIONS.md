# Quick Deployment Guide - Starbucks Order System

## Method 1: Web Interface (EASIEST - No Command Line)

### Step 1: Go to Google Apps Script
Visit: **https://script.google.com/**

### Step 2: Create New Project
1. Click **"New Project"**
2. Rename to "Starbucks Group Order"

### Step 3: Add Backend Code (Code.gs)
1. The default file is named `Code.gs`
2. Delete the default code
3. Copy ALL content from `Code.gs` file (123 lines)
4. Paste into the editor
5. Save (Ctrl+S or Cmd+S)

### Step 4: Add HTML File
1. Click the **+** icon next to "Files"
2. Select **"HTML"**
3. Name it exactly: **Index** (case-sensitive, no extension)
4. Delete default content
5. Copy ALL content from `Index.html` file (507 lines)
6. Paste into the editor
7. Save

### Step 5: Create Spreadsheet
1. Go to **https://sheets.google.com/**
2. Click **"Blank"** to create a new spreadsheet
3. Rename it to "Starbucks Group Orders"
4. Copy the spreadsheet URL

### Step 6: Link Spreadsheet to Script
1. Go back to your Apps Script project
2. Click on "Project Settings" (gear icon) on the left
3. Scroll down to "Script Properties"
4. You can skip this - the script will auto-create the sheet!

### Step 7: Deploy as Web App
1. Click **"Deploy"** → **"New deployment"**
2. Click the gear icon ⚙️ next to "Select type"
3. Select **"Web app"**
4. Fill in:
   - **Description:** "Starbucks Order System v1"
   - **Execute as:** Me
   - **Who has access:** Anyone
5. Click **"Deploy"**
6. Click **"Authorize access"**
7. Choose your Google account
8. Click **"Advanced"** → **"Go to Starbucks Group Order (unsafe)"**
9. Click **"Allow"**
10. **COPY THE WEB APP URL** - This is your order form link!

### Step 8: Test It!
1. Click on the web app URL
2. Fill out an order
3. Submit
4. The script will create a "Starbucks Orders" sheet automatically
5. Check the Google Sheets to see your order!

### Step 9: Share with Your Group
Share the web app URL with everyone who needs to order!

---

## Method 2: Using CLASP (Command Line)

If you want to use CLASP instead:

### Prerequisites
```bash
# Already installed in this project
npm install -g @google/clasp
```

### Login
```bash
clasp login
```
Follow the browser prompts to authorize.

### Create Project
```bash
clasp create --type webapp --title "Starbucks Group Order"
```

### Push Code
```bash
clasp push
```

### Deploy
```bash
clasp deploy --description "Initial deployment"
```

### Get URL
```bash
clasp deployments
```

Or open in browser:
```bash
clasp open
```
Then go to Deploy → Manage deployments to get the URL.

---

## Troubleshooting

### "Index.html not found"
- Make sure the HTML file is named exactly **"Index"** (capital I)
- No file extension in the Apps Script editor

### "Cannot read property 'getActiveSpreadsheet'"
- The script will auto-create a spreadsheet on first use
- Or create a blank Google Sheet and run the script

### Authorization Issues
- Make sure you set "Who has access" to **"Anyone"**
- Re-authorize if needed

### Orders Not Saving
- Check the Apps Script execution logs (View → Executions)
- Make sure you authorized the script properly

---

## Files in This Project

- **Code.gs** - Backend (Google Apps Script)
- **Index.html** - Frontend (HTML/CSS/JS)
- **appsscript.json** - Configuration
- **.clasp.json** - CLASP config (for command-line deployment)
- **README.md** - Full documentation
- **DEPLOY_INSTRUCTIONS.md** - This file

---

## What Happens When Someone Orders?

1. User fills out the form
2. JavaScript sends data to Google Apps Script
3. Apps Script creates/finds the "Starbucks Orders" sheet
4. Order is added as a new row with timestamp
5. Success message shown to user
6. Sheet is accessible via the "Open Google Sheet" link

---

## Support

If you have issues:
1. Check Apps Script logs: View → Executions
2. Verify authorization settings
3. Make sure both files (Code.gs and Index.html) are properly saved
4. Test by clicking "Deploy" → "Test deployments"
