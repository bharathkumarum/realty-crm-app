/**
 * ==========================================================================
 *  REAL ESTATE CRM — Mobile App + Team Call Log + Site Visit Calendar
 * ==========================================================================
 *  One Google Sheet + this script = a full CRM app for you and your team.
 *
 *  - Mobile app (Android & iPhone browser, "Add to Home screen")
 *  - Customers with Type, Hot/Warm/Cold, custom labels, notes, follow-ups
 *  - Automatic call logging from Android phones (MacroDroid)
 *  - Call recordings uploaded and attached to each call
 *  - Site visits -> Google Calendar invites + reminders to employees
 *  - WhatsApp messages with one tap
 *  - Owner/Admin sees everything, employees see only their customers
 *
 *  SETUP (see the setup guide for screenshots-level detail):
 *   1. Fill in APP_NAME and EMPLOYEES below.
 *   2. Project Settings (gear) -> Time zone -> (GMT+05:30) India Standard Time
 *   3. Run "setupSheets" once and allow permissions.
 *   4. Deploy > New deployment > Web app (Execute as: Me, Access: Anyone)
 *   5. Open the Web app URL on the phone -> Add to Home screen.
 *  After ANY change to this script: Deploy > Manage deployments > Edit (pencil)
 *  > Version: New version > Deploy. (The URL stays the same.)
 * ==========================================================================
 */

// ======================= EDIT THIS PART =======================
const APP_NAME = 'Realty CRM';

// One secret key per person. The key is their app password.
// Use only letters, numbers and dashes in keys (e.g. ravi-7392).
// role: 'admin' sees everything. 'employee' sees only their own customers.
const EMPLOYEES = {
  'owner-key-111': { name: 'Bharath', email: 'bharath@gmail.com', role: 'admin' },
  'ravi-key-222':  { name: 'Ravi',    email: 'ravi@gmail.com',    role: 'employee' },
  'priya-key-333': { name: 'Priya',   email: 'priya@gmail.com',   role: 'employee' }
};

const DEFAULT_VISIT_MINUTES = 60;

// Company phone shown on property brochures you share with customers (10 digits)
const COMPANY_PHONE = '9876543210';

// Read new leads from 99acres / MagicBricks / Housing.com emails in this Gmail (true/false)
const PORTAL_IMPORT = true;

// Who gets new portal & website leads: 'round-robin' (employees take turns) or one name, e.g. 'Bharath'
const NEW_LEAD_ASSIGN = 'round-robin';

// Email the assigned person when a new portal / website lead arrives (true/false)
const EMAIL_NEW_LEADS = true;

// Daily report email to admins at this hour (24-hour clock, 20 = 8 PM). Use -1 to turn off.
const DAILY_REPORT_HOUR = 20;

// Secret code for your website enquiry form (only needed if you connect your website)
const WEBSITE_FORM_KEY = 'web-form-123';
// ==============================================================

const ALL_CALLS = 'All Calls';
const CUSTOMERS = 'Customers';
const SUMMARY   = 'Team Summary';
const VISITS    = 'Site Visits';
const PROPERTIES = 'Properties';
const PHOTO_FOLDER = 'CRM Property Photos';
const EMP_PREFIX = 'Calls - ';
const REC_FOLDER = 'CRM Call Recordings';

const TYPES = ['Seller', 'Buyer', 'Landlord', 'Tenant', 'Builder', 'Investor', 'Agent'];
const TEMPS = ['Hot', 'Warm', 'Cold'];
const STATUSES = ['New', 'Contacted', 'Interested', 'Site Visit', 'Negotiation', 'Closed', 'Lost'];
const PRIORITIES = ['High', 'Medium', 'Low'];
const REQUIREMENTS = ['Buy', 'Rent', 'Sell', 'Rent Out'];
const CATEGORIES = ['Residential', 'Commercial', 'Land / Plot', 'Industrial', 'Agricultural'];
const SUBTYPES = ['Apartment / Flat', 'Independent House', 'Villa', 'Row House', 'Residential Plot',
                  'Commercial Plot', 'Agricultural Land', 'Office Space', 'Shop / Showroom',
                  'Warehouse / Godown', 'Factory', 'PG / Hostel', 'Other'];
const BHKS = ['1 RK', '1 BHK', '2 BHK', '3 BHK', '4 BHK', '5+ BHK'];
const AREA_UNITS = ['Sq Ft', 'Cent', 'Acre', 'Sq Yd', 'Ground'];
const PROPERTY_STATUSES = ['Available', 'On Hold', 'Sold', 'Rented', 'Withdrawn'];
const PROPERTY_FOR = ['Sale', 'Rent'];
const CONSTRUCTION = ['Ready to Move', 'Under Construction'];
const FURNISHING = ['Unfurnished', 'Semi-furnished', 'Fully furnished'];
const SOURCES = ['99acres', 'MagicBricks', 'Housing.com', 'Facebook', 'Instagram', 'Website',
                 'Referral', 'Walk-in', 'Phone Call', 'Board / Banner', 'Other'];
const VISIT_STATUSES = ['Scheduled', 'Done', 'Rescheduled', 'Cancelled', 'No Show'];
const DEFAULT_LABELS = ['New Lead', 'Urgent', 'NRI', 'Loan Needed', 'Ready to Buy',
                        'Price Negotiable', 'Documents Pending', 'Do Not Call'];

const CUSTOMER_HEADERS = [
  'Customer ID', 'Name', 'Phone', 'Type', 'Temperature', 'Labels', 'Locality', 'Budget',
  'Property Details', 'Source', 'Status', 'Assigned To', 'Last Contact', 'Last Contacted By',
  'Last Call Direction', 'Total Calls', 'Missed Calls', 'Next Follow-up', 'Follow-up Task',
  'Notes', 'Created On', 'Created By',
  // added in version 2 (kept at the end so old data stays in place)
  'Priority', 'Alt Phone', 'Email', 'Requirement', 'Property Category', 'Property Subtype',
  'BHK', 'Min Price', 'Max Price', 'Min Area', 'Max Area', 'Area Unit', 'Enquiry Count', 'Closed On'
];

const PROPERTY_HEADERS = [
  'Property ID', 'Title', 'For', 'Category', 'Subtype', 'BHK', 'Price', 'Area', 'Area Unit',
  'Locality', 'Address', 'Google Maps Link', 'Facing', 'Furnishing', 'Construction',
  'Description', 'Photos', 'Status', 'Owner Customer ID', 'Owner Name', 'Owner Phone',
  'Assigned To', 'Created On', 'Created By'
];

const CALL_HEADERS = [
  'Call ID', 'Timestamp', 'Date', 'Time', 'Employee', 'Direction', 'Who Called', 'Phone',
  'Contact Name', 'Duration (sec)', 'Customer ID', 'Customer Name (CRM)', 'Customer Type',
  'Temperature', 'Call Notes', 'Recording', 'Logged By'
];

const VISIT_HEADERS = [
  'Visit ID', 'Visit Date', 'Start Time', 'Duration (min)', 'Customer ID', 'Customer Name',
  'Customer Phone', 'Property / Location', 'Google Maps Link', 'Assigned To', 'Status',
  'Customer Feedback', 'WhatsApp Customer', 'Calendar Event ID', 'Sync Info'
];

/* =====================================================================
 *  SETUP
 * ===================================================================== */

/** Run ONCE (and again after changing EMPLOYEES). Safe to re-run. */
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const names = employeeNames_();

  makeSheet_(ss, CUSTOMERS, CUSTOMER_HEADERS);
  makeSheet_(ss, ALL_CALLS, CALL_HEADERS);
  names.forEach(n => makeSheet_(ss, EMP_PREFIX + n, CALL_HEADERS));
  const visits = makeSheet_(ss, VISITS, VISIT_HEADERS);

  const cust = ss.getSheetByName(CUSTOMERS);
  setDropdown_(cust, 'Type', TYPES);
  setDropdown_(cust, 'Temperature', TEMPS);
  setDropdown_(cust, 'Status', STATUSES);
  setDropdown_(cust, 'Source', SOURCES);
  setDropdown_(cust, 'Assigned To', names);
  const cc = headerMap_(cust);
  cust.getRange(2, cc['Next Follow-up'], 2000, 1).setNumberFormat('dd-mm-yyyy');
  cust.getRange(2, cc['Phone'], 2000, 1).setNumberFormat('@');

  const vc = headerMap_(visits);
  visits.getRange(2, vc['Visit Date'], 2000, 1)
    .setDataValidation(SpreadsheetApp.newDataValidation().requireDate().build())
    .setNumberFormat('dd-mm-yyyy');
  visits.getRange(2, vc['Start Time'], 2000, 1).setNumberFormat('@');
  setDropdown_(visits, 'Start Time', timeSlots_());
  setDropdown_(visits, 'Duration (min)', ['30', '45', '60', '90', '120']);
  setDropdown_(visits, 'Assigned To', names);
  setDropdown_(visits, 'Status', VISIT_STATUSES);

  const props = makeSheet_(ss, PROPERTIES, PROPERTY_HEADERS);
  setDropdown_(props, 'For', PROPERTY_FOR);
  setDropdown_(props, 'Category', CATEGORIES);
  setDropdown_(props, 'Subtype', SUBTYPES);
  setDropdown_(props, 'BHK', BHKS);
  setDropdown_(props, 'Area Unit', AREA_UNITS);
  setDropdown_(props, 'Status', PROPERTY_STATUSES);
  setDropdown_(props, 'Assigned To', names);
  setDropdown_(cust, 'Priority', PRIORITIES);
  setDropdown_(cust, 'Requirement', REQUIREMENTS);
  setDropdown_(cust, 'Property Category', CATEGORIES);
  setDropdown_(cust, 'BHK', BHKS);
  setDropdown_(cust, 'Area Unit', AREA_UNITS);
  cust.getRange(2, headerMap_(cust)['Alt Phone'], 2000, 1).setNumberFormat('@');

  buildSummary_(ss);

  const triggers = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction());
  if (triggers.indexOf('onSiteVisitEdit') < 0) ScriptApp.newTrigger('onSiteVisitEdit').forSpreadsheet(ss).onEdit().create();
  if (PORTAL_IMPORT && triggers.indexOf('importPortalLeads') < 0) {
    ScriptApp.newTrigger('importPortalLeads').timeBased().everyMinutes(10).create();
  }
  if (DAILY_REPORT_HOUR >= 0 && triggers.indexOf('sendDailyReport') < 0) {
    ScriptApp.newTrigger('sendDailyReport').timeBased().everyDays(1).atHour(DAILY_REPORT_HOUR).create();
  }
  getPhotoFolder_();
  if (PORTAL_IMPORT) GmailApp.getUserLabelByName('CRM Imported'); // asks for Gmail permission now

  getRecordingFolder_(); // creates the Drive folder
  CalendarApp.getDefaultCalendar(); // asks for calendar permission now
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('CRM')
    .addItem('Sync Site Visits to Calendar', 'syncSiteVisits')
    .addItem('Rebuild Team Summary', 'rebuildSummary')
    .addItem('Import portal leads now', 'importPortalLeads')
    .addItem('Send daily report now', 'sendDailyReport')
    .addToUi();
}

function rebuildSummary() { buildSummary_(SpreadsheetApp.getActiveSpreadsheet()); }

/* =====================================================================
 *  WEB ENTRY: app page OR MacroDroid call log
 * ===================================================================== */

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.brochure) return brochurePage_(p.brochure);           // public property page
  if (p.src === 'website') return handleWebsiteLead_(p);      // website enquiry form
  if (p.type || p.number) return handleCallLog_(p);          // Android call log
  const t = HtmlService.createTemplateFromFile('App');
  t.appName = APP_NAME;
  t.presetKey = EMPLOYEES[p.k] ? p.k : '';   // the Android app passes the key here
  return t.evaluate()
    .setTitle(APP_NAME)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.src === 'website') return handleWebsiteLead_(p);
  return handleCallLog_(p);
}

function handleCallLog_(p) {
  const me = EMPLOYEES[p.key];
  if (!me) return ContentService.createTextOutput('Wrong key');
  withLock_(() => recordCall_(me, {
    phone: cleanPhone_(p.number),
    contactName: (p.name || '').trim(),
    direction: normaliseDirection_(p.type),
    duration: Number(p.duration) || 0,
    when: Number(p.when) || 0,          // exact call time sent by the Android app
    notes: '',
    source: p.when ? 'Auto (CRM App)' : 'Auto (MacroDroid)'
  }));
  return ContentService.createTextOutput('OK');
}

/* =====================================================================
 *  APP API  (called from App.html with google.script.run)
 *  Every function takes the user's key first.
 * ===================================================================== */

function api_login(key) {
  const me = auth_(key);
  return { name: me.name, role: me.role, appName: APP_NAME };
}

function api_getData(key) {
  const me = auth_(key);
  const isAdmin = me.role === 'admin';
  const tz = tz_();

  const custAll = readTable_(CUSTOMERS).rows;
  const visitsAll = readTable_(VISITS).rows;
  const callsAll = readTable_(ALL_CALLS).rows;

  const customers = custAll.filter(c => isAdmin || c['Assigned To'] === me.name);
  const myIds = {};
  customers.forEach(c => myIds[c['Customer ID']] = true);
  const visits = visitsAll.filter(v => isAdmin || v['Assigned To'] === me.name || myIds[v['Customer ID']]);
  const calls = callsAll.filter(c => isAdmin || c['Employee'] === me.name || myIds[c['Customer ID']])
                        .slice(-500).reverse();
  // Property inventory is shared with the whole team
  const properties = readTable_(PROPERTIES).rows;

  const labelSet = {};
  DEFAULT_LABELS.forEach(l => labelSet[l] = true);
  custAll.forEach(c => String(c['Labels'] || '').split(',').forEach(l => { l = l.trim(); if (l) labelSet[l] = true; }));

  return clean_({
    me: { name: me.name, role: me.role },
    appName: APP_NAME,
    customers: customers.map(r => toClient_(r, tz)),
    visits: visits.map(r => toClient_(r, tz)),
    calls: calls.map(r => toClient_(r, tz)),
    properties: properties.map(r => toClient_(r, tz)),
    labels: Object.keys(labelSet).sort(),
    employees: employeeNames_(),
    lists: { types: TYPES, temps: TEMPS, statuses: STATUSES, sources: SOURCES,
             visitStatuses: VISIT_STATUSES, timeSlots: timeSlots_(),
             priorities: PRIORITIES, requirements: REQUIREMENTS, categories: CATEGORIES,
             subtypes: SUBTYPES, bhks: BHKS, areaUnits: AREA_UNITS, propertyStatuses: PROPERTY_STATUSES,
             propertyFor: PROPERTY_FOR, construction: CONSTRUCTION, furnishing: FURNISHING },
    brochureBase: ScriptApp.getService().getUrl() + '?brochure=',
    companyPhone: COMPANY_PHONE,
    team: isAdmin ? computeTeam_(custAll, visitsAll, callsAll, tz) : null,
    today: Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd')
  });
}

/** Create or update a customer. Returns fresh data + id. */
function api_saveCustomer(key, c) {
  const me = auth_(key);
  const isAdmin = me.role === 'admin';
  let savedId;
  withLock_(() => {
    const t = readTable_(CUSTOMERS);
    const phone = cleanPhone_(c['Phone']);
    if (!String(c['Name'] || '').trim()) throw new Error('Please enter the customer name');
    if (phone && phone.length < 10) throw new Error('Please enter a 10-digit phone number');

    const dup = phone && t.rows.find(r => cleanPhone_(r['Phone']) === phone && r['Customer ID'] !== c['Customer ID']);
    if (dup) throw new Error('This number is already saved as "' + dup['Name'] + '" (assigned to ' + (dup['Assigned To'] || '-') + ')');

    const fields = {
      'Name': String(c['Name']).trim(),
      'Phone': phone ? "'" + phone : '',
      'Type': c['Type'] || '',
      'Temperature': c['Temperature'] || '',
      'Labels': c['Labels'] || '',
      'Locality': c['Locality'] || '',
      'Budget': c['Budget'] || '',
      'Property Details': c['Property Details'] || '',
      'Source': c['Source'] || '',
      'Status': c['Status'] || 'New',
      'Next Follow-up': parseDate_(c['Next Follow-up']),
      'Follow-up Task': c['Follow-up Task'] || '',
      'Priority': c['Priority'] || 'Medium',
      'Alt Phone': cleanPhone_(c['Alt Phone']) ? "'" + cleanPhone_(c['Alt Phone']) : '',
      'Email': String(c['Email'] || '').trim(),
      'Requirement': c['Requirement'] || '',
      'Property Category': c['Property Category'] || '',
      'Property Subtype': c['Property Subtype'] || '',
      'BHK': c['BHK'] || '',
      'Min Price': num_(c['Min Price']),
      'Max Price': num_(c['Max Price']),
      'Min Area': num_(c['Min Area']),
      'Max Area': num_(c['Max Area']),
      'Area Unit': c['Area Unit'] || ''
    };

    if (c['Customer ID']) {
      const row = t.rows.find(r => r['Customer ID'] === c['Customer ID']);
      if (row && fields['Status'] === 'Closed' && row['Status'] !== 'Closed') fields['Closed On'] = new Date();
      if (!row) throw new Error('Customer not found');
      if (!isAdmin && row['Assigned To'] !== me.name) throw new Error('This customer is not assigned to you');
      if (isAdmin && c['Assigned To']) fields['Assigned To'] = c['Assigned To'];
      updateObj_(t, row._row, fields);
      savedId = row['Customer ID'];
    } else {
      savedId = newId_('C');
      Object.assign(fields, {
        'Customer ID': savedId,
        'Assigned To': isAdmin ? (c['Assigned To'] || me.name) : me.name,
        'Total Calls': 0, 'Missed Calls': 0, 'Enquiry Count': 1,
        'Closed On': fields['Status'] === 'Closed' ? new Date() : '',
        'Notes': c['Notes'] ? stampNote_(me.name, c['Notes']) : '',
        'Created On': new Date(), 'Created By': me.name
      });
      appendObj_(t, fields);
    }
  });
  return { data: api_getData(key), id: savedId };
}

function api_deleteCustomer(key, id) {
  const me = auth_(key);
  if (me.role !== 'admin') throw new Error('Only the admin can delete customers');
  withLock_(() => {
    const t = readTable_(CUSTOMERS);
    const row = t.rows.find(r => r['Customer ID'] === id);
    if (row) t.sheet.deleteRow(row._row);
  });
  return api_getData(key);
}

function api_addNote(key, id, text) {
  const me = auth_(key);
  if (!String(text || '').trim()) throw new Error('Note is empty');
  withLock_(() => {
    const t = readTable_(CUSTOMERS);
    const row = mustOwnCustomer_(me, t, id);
    const notes = stampNote_(me.name, text) + (row['Notes'] ? '\n' + row['Notes'] : '');
    updateObj_(t, row._row, { 'Notes': notes });
  });
  return api_getData(key);
}

/** Mark follow-up done, optionally set the next one. */
function api_followUpDone(key, id, nextDate, nextTask) {
  const me = auth_(key);
  withLock_(() => {
    const t = readTable_(CUSTOMERS);
    const row = mustOwnCustomer_(me, t, id);
    const done = '✔ Follow-up done: ' + (row['Follow-up Task'] || 'follow-up');
    updateObj_(t, row._row, {
      'Notes': stampNote_(me.name, done) + (row['Notes'] ? '\n' + row['Notes'] : ''),
      'Next Follow-up': parseDate_(nextDate),
      'Follow-up Task': nextDate ? (nextTask || 'Follow-up call') : ''
    });
  });
  return api_getData(key);
}

/** Log a call by hand (iPhone, landline, or to add notes). */
function api_logCall(key, d) {
  const me = auth_(key);
  let callId;
  withLock_(() => {
    const t = readTable_(CUSTOMERS);
    const row = mustOwnCustomer_(me, t, d.customerId);
    callId = recordCall_(me, {
      phone: cleanPhone_(row['Phone']),
      contactName: row['Name'],
      direction: normaliseDirection_(d.direction),
      duration: Math.round((Number(d.minutes) || 0) * 60),
      notes: d.notes || '',
      source: 'Manual (App)'
    });
  });
  return { data: api_getData(key), callId: callId };
}

function api_updateCallNotes(key, callId, notes) {
  const me = auth_(key);
  withLock_(() => updateCallEverywhere_(me, callId, { 'Call Notes': notes || '' }));
  return api_getData(key);
}

/** Upload a recording (base64) and attach it to a call. */
function api_uploadRecording(key, callId, fileName, mimeType, base64) {
  const me = auth_(key);
  const call = readTable_(ALL_CALLS).rows.find(r => r['Call ID'] === callId);
  if (!call) throw new Error('Call not found');
  if (me.role !== 'admin' && call['Employee'] !== me.name) throw new Error('This call is not yours');

  const blob = Utilities.newBlob(Utilities.base64Decode(base64), mimeType || 'audio/mpeg',
    (call['Customer Name (CRM)'] || call['Phone']) + ' - ' + call['Date'] + ' ' + call['Time'] + ' - ' + fileName);
  const file = getRecordingFolder_().createFile(blob);
  // Let the employee who made the call and the admins open it
  const viewers = [];
  Object.values(EMPLOYEES).forEach(e => {
    if (e.email && (e.role === 'admin' || e.name === call['Employee'])) viewers.push(e.email);
  });
  viewers.forEach(v => { try { file.addViewer(v); } catch (err) {} });

  withLock_(() => updateCallEverywhere_(me, callId, { 'Recording': file.getUrl() }));
  return api_getData(key);
}

/** Create or update a site visit, then sync it to Google Calendar. */
function api_saveVisit(key, v) {
  const me = auth_(key);
  const isAdmin = me.role === 'admin';
  withLock_(() => {
    const ct = readTable_(CUSTOMERS);
    const cust = mustOwnCustomer_(me, ct, v['Customer ID']);
    if (!v['Visit Date']) throw new Error('Please choose the visit date');
    if (!v['Start Time']) throw new Error('Please choose the visit time');

    const t = readTable_(VISITS);
    const fields = {
      'Visit Date': parseDate_(v['Visit Date']),
      'Start Time': v['Start Time'],
      'Duration (min)': v['Duration (min)'] || DEFAULT_VISIT_MINUTES,
      'Customer ID': cust['Customer ID'],
      'Customer Name': cust['Name'],
      'Customer Phone': "'" + cleanPhone_(cust['Phone']),
      'Property / Location': v['Property / Location'] || '',
      'Google Maps Link': v['Google Maps Link'] || '',
      'Assigned To': isAdmin ? (v['Assigned To'] || me.name) : me.name,
      'Status': v['Status'] || 'Scheduled',
      'Customer Feedback': v['Customer Feedback'] || ''
    };

    if (v['Visit ID']) {
      const row = t.rows.find(r => r['Visit ID'] === v['Visit ID']);
      if (!row) throw new Error('Visit not found');
      if (!isAdmin && row['Assigned To'] !== me.name) throw new Error('This visit is not assigned to you');
      if (!isAdmin) fields['Assigned To'] = row['Assigned To'];
      updateObj_(t, row._row, fields);
    } else {
      fields['Visit ID'] = newId_('V');
      appendObj_(t, fields);
      if (['New', 'Contacted', ''].indexOf(cust['Status']) > -1) {
        updateObj_(ct, cust._row, { 'Status': 'Site Visit' });
      }
    }
    if (fields['Status'] === 'Done' && v['Customer Feedback']) {
      const fresh = readTable_(CUSTOMERS).rows.find(r => r['Customer ID'] === cust['Customer ID']);
      updateObj_(ct, fresh._row, {
        'Notes': stampNote_(me.name, '🏠 Site visit feedback: ' + v['Customer Feedback']) +
                 (fresh['Notes'] ? '\n' + fresh['Notes'] : '')
      });
    }
  });
  syncSiteVisits();
  return api_getData(key);
}

/* =====================================================================
 *  CALL RECORDING CORE (shared by MacroDroid + app)
 * ===================================================================== */

function recordCall_(me, d) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tz = tz_();
  const now = d.when ? new Date(d.when) : new Date();

  // Same call sent twice (e.g. network retry)? Ignore the duplicate.
  const autoId = d.when ? 'A' + Number(d.when).toString(36).toUpperCase() + String(d.phone).slice(-4) : '';
  if (autoId && readTable_(ALL_CALLS).rows.some(r => r['Call ID'] === autoId)) return autoId;

  const ct = readTable_(CUSTOMERS);

  let cust = d.phone ? ct.rows.find(r => cleanPhone_(r['Phone']) === d.phone) : null;
  if (!cust) {
    cust = {
      'Customer ID': newId_('C'),
      'Name': d.contactName || 'Unknown ' + d.phone,
      'Phone': "'" + d.phone,
      'Labels': 'New Lead', 'Source': 'Phone Call', 'Status': 'New',
      'Assigned To': me.name, 'Total Calls': 0, 'Missed Calls': 0,
      'Created On': now, 'Created By': me.name + ' (auto)'
    };
    cust._row = appendObj_(ct, cust);
  }

  const upd = {
    'Last Contact': now,
    'Last Contacted By': me.name,
    'Last Call Direction': d.direction,
    'Total Calls': (Number(cust['Total Calls']) || 0) + 1
  };
  if (d.direction === 'Missed') {
    upd['Missed Calls'] = (Number(cust['Missed Calls']) || 0) + 1;
    upd['Next Follow-up'] = parseDate_(Utilities.formatDate(now, tz, 'yyyy-MM-dd'));
    upd['Follow-up Task'] = 'Call back — missed call (' + me.name + ')';
  } else if (cust['Status'] === 'New' && d.duration > 0) {
    upd['Status'] = 'Contacted';
  }
  updateObj_(ct, cust._row, upd);

  const callId = autoId || newId_('K');
  const call = {
    'Call ID': callId,
    'Timestamp': now,
    'Date': Utilities.formatDate(now, tz, 'dd-MM-yyyy'),
    'Time': Utilities.formatDate(now, tz, 'hh:mm a'),
    'Employee': me.name,
    'Direction': d.direction,
    'Who Called': d.direction === 'Outgoing' ? me.name : 'Customer',
    'Phone': "'" + d.phone,
    'Contact Name': d.contactName,
    'Duration (sec)': d.duration,
    'Customer ID': cust['Customer ID'],
    'Customer Name (CRM)': cust['Name'],
    'Customer Type': cust['Type'] || '',
    'Temperature': cust['Temperature'] || '',
    'Call Notes': d.notes || '',
    'Recording': '',
    'Logged By': d.source
  };
  appendObj_(readTable_(ALL_CALLS), call);
  let emp = ss.getSheetByName(EMP_PREFIX + me.name);
  if (!emp) makeSheet_(ss, EMP_PREFIX + me.name, CALL_HEADERS);
  appendObj_(readTable_(EMP_PREFIX + me.name), call);
  return callId;
}

function updateCallEverywhere_(me, callId, fields) {
  const all = readTable_(ALL_CALLS);
  const row = all.rows.find(r => r['Call ID'] === callId);
  if (!row) throw new Error('Call not found');
  if (me.role !== 'admin' && row['Employee'] !== me.name) throw new Error('This call is not yours');
  updateObj_(all, row._row, fields);
  const empName = row['Employee'];
  if (SpreadsheetApp.getActiveSpreadsheet().getSheetByName(EMP_PREFIX + empName)) {
    const et = readTable_(EMP_PREFIX + empName);
    const er = et.rows.find(r => r['Call ID'] === callId);
    if (er) updateObj_(et, er._row, fields);
  }
}

/* =====================================================================
 *  SITE VISITS -> GOOGLE CALENDAR
 * ===================================================================== */

function onSiteVisitEdit(e) {
  if (!e || !e.range) return;
  if (e.range.getSheet().getName() !== VISITS) return;
  if (e.range.getRow() < 2) return;
  syncSiteVisits();
}

function syncSiteVisits() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const t = readTable_(VISITS);
    const cal = CalendarApp.getDefaultCalendar();
    const tz = tz_();

    t.rows.forEach(row => {
      const date = row['Visit Date'];
      const rawTime = row['Start Time'];
      const timeText = rawTime instanceof Date ? Utilities.formatDate(rawTime, tz, 'h:mm a') : String(rawTime || '');
      const employee = String(row['Assigned To'] || '');
      if (!(date instanceof Date) || !timeText || !employee) return;

      if (!row['Visit ID']) updateObj_(t, row._row, { 'Visit ID': newId_('V') });

      const customer = String(row['Customer Name'] || '');
      const status = String(row['Status'] || 'Scheduled');
      const mins = Number(row['Duration (min)']) || DEFAULT_VISIT_MINUTES;
      const phone = cleanPhone_(row['Customer Phone']);
      const place = String(row['Property / Location'] || '');
      const maps = String(row['Google Maps Link'] || '');
      const eventId = String(row['Calendar Event ID'] || '');

      const start = combineDateTime_(date, timeText);
      if (!start) { updateObj_(t, row._row, { 'Sync Info': 'Check the Start Time' }); return; }
      const end = new Date(start.getTime() + mins * 60000);

      const info = [start.getTime(), mins, employee, customer, phone, place, maps, status].join('|');
      if (info === String(row['Sync Info'] || '')) return;

      const email = employeeEmail_(employee);
      const title = 'Site Visit: ' + (customer || 'Customer') + ' — ' + (place || 'Property') + ' (' + employee + ')';
      const desc = ['Customer: ' + customer, 'Phone: ' + phone, 'Property: ' + place,
                    maps ? 'Map: ' + maps : '', 'Assigned to: ' + employee, 'Status: ' + status]
                   .filter(Boolean).join('\n');

      let ev = null;
      if (eventId) { try { ev = cal.getEventById(eventId); } catch (err) { ev = null; } }
      const upd = { 'Sync Info': info };

      if (status === 'Cancelled') {
        if (ev) ev.deleteEvent();
        upd['Calendar Event ID'] = '';
      } else if (!ev) {
        ev = cal.createEvent(title, start, end, {
          description: desc, location: maps || place, guests: email, sendInvites: true
        });
        setReminders_(ev);
        upd['Calendar Event ID'] = ev.getId();
      } else {
        ev.setTitle(title);
        ev.setTime(start, end);
        ev.setDescription(desc);
        ev.setLocation(maps || place);
        ev.getGuestList().forEach(g => { if (g.getEmail() !== email) ev.removeGuest(g.getEmail()); });
        if (email && !ev.getGuestByEmail(email)) ev.addGuest(email);
        setReminders_(ev);
      }

      if (phone && status !== 'Cancelled') {
        const msg = 'Hello ' + customer + ', your site visit for ' + (place || 'the property') +
          ' is confirmed on ' + Utilities.formatDate(start, tz, 'dd MMM yyyy') +
          ' at ' + Utilities.formatDate(start, tz, 'hh:mm a') +
          '. Our executive ' + employee + ' will meet you there.' + (maps ? ' Location: ' + maps : '');
        const url = 'https://wa.me/91' + phone + '?text=' + encodeURIComponent(msg);
        upd['WhatsApp Customer'] = '=HYPERLINK("' + url.replace(/"/g, '""') + '","Send WhatsApp")';
      }
      updateObj_(t, row._row, upd);
    });
  } finally {
    lock.releaseLock();
  }
}

function setReminders_(ev) {
  ev.removeAllReminders();
  ev.addPopupReminder(60);
  ev.addPopupReminder(15);
}

/* =====================================================================
 *  TEAM STATS
 * ===================================================================== */

function computeTeam_(custAll, visitsAll, callsAll, tz) {
  const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const month = today.slice(0, 7);
  const ymd = d => d instanceof Date ? Utilities.formatDate(d, tz, 'yyyy-MM-dd') : '';
  return employeeNames_().map(name => {
    const calls = callsAll.filter(c => c['Employee'] === name);
    const todayCalls = calls.filter(c => ymd(c['Timestamp']) === today);
    const visits = visitsAll.filter(v => v['Assigned To'] === name && v['Status'] !== 'Cancelled');
    const custs = custAll.filter(c => c['Assigned To'] === name);
    return {
      name: name,
      callsToday: todayCalls.length,
      incoming: todayCalls.filter(c => c['Direction'] === 'Incoming').length,
      outgoing: todayCalls.filter(c => c['Direction'] === 'Outgoing').length,
      missed: todayCalls.filter(c => c['Direction'] === 'Missed').length,
      talkMin: Math.round(todayCalls.reduce((s, c) => s + (Number(c['Duration (sec)']) || 0), 0) / 6) / 10,
      callsMonth: calls.filter(c => ymd(c['Timestamp']).slice(0, 7) === month).length,
      customers: custs.length,
      hot: custs.filter(c => c['Temperature'] === 'Hot').length,
      overdue: custs.filter(c => ymd(c['Next Follow-up']) && ymd(c['Next Follow-up']) < today).length,
      dueToday: custs.filter(c => ymd(c['Next Follow-up']) === today).length,
      visitsToday: visits.filter(v => ymd(v['Visit Date']) === today).length,
      visitsUpcoming: visits.filter(v => ymd(v['Visit Date']) > today && v['Status'] === 'Scheduled').length,
      visitsDoneMonth: visits.filter(v => v['Status'] === 'Done' && ymd(v['Visit Date']).slice(0, 7) === month).length,
      closedMonth: custs.filter(c => c['Status'] === 'Closed').length
    };
  });
}

/** Team Summary tab in the Sheet (live formulas). */
function buildSummary_(ss) {
  let sh = ss.getSheetByName(SUMMARY);
  if (!sh) sh = ss.insertSheet(SUMMARY, 0);
  sh.clear();
  const headers = ['Employee', 'Calls Today', 'Incoming', 'Outgoing', 'Missed',
                   'Talk Time Today (min)', 'Calls This Month', 'Customers Assigned',
                   'Site Visits Today', 'Upcoming Site Visits', 'Visits Done (Month)'];
  sh.getRange(1, 1, 1, headers.length).setValues([headers])
    .setFontWeight('bold').setBackground('#1f4e79').setFontColor('#ffffff');
  sh.setFrozenRows(1);

  const col = (sheetName, header) => {
    const s = ss.getSheetByName(sheetName);
    const L = colLetter_(headerMap_(s)[header]);
    return "'" + sheetName + "'!" + L + ':' + L;
  };
  const cDate = col(ALL_CALLS, 'Date'), cEmp = col(ALL_CALLS, 'Employee'),
        cDir = col(ALL_CALLS, 'Direction'), cDur = col(ALL_CALLS, 'Duration (sec)');
  const vDate = col(VISITS, 'Visit Date'), vEmp = col(VISITS, 'Assigned To'), vStat = col(VISITS, 'Status');
  const kEmp = col(CUSTOMERS, 'Assigned To');
  const today = 'TEXT(TODAY(),"dd-mm-yyyy")';
  const month = '"*-"&TEXT(TODAY(),"mm-yyyy")';

  const rows = employeeNames_().map((name, i) => {
    const n = 'A' + (i + 2);
    return [
      name,
      `=COUNTIFS(${cDate},${today},${cEmp},${n})`,
      `=COUNTIFS(${cDate},${today},${cEmp},${n},${cDir},"Incoming")`,
      `=COUNTIFS(${cDate},${today},${cEmp},${n},${cDir},"Outgoing")`,
      `=COUNTIFS(${cDate},${today},${cEmp},${n},${cDir},"Missed")`,
      `=ROUND(SUMIFS(${cDur},${cDate},${today},${cEmp},${n})/60,1)`,
      `=COUNTIFS(${cDate},${month},${cEmp},${n})`,
      `=COUNTIF(${kEmp},${n})`,
      `=COUNTIFS(${vDate},TODAY(),${vEmp},${n},${vStat},"<>Cancelled")`,
      `=COUNTIFS(${vDate},">"&TODAY(),${vEmp},${n},${vStat},"Scheduled")`,
      `=COUNTIFS(${vDate},">="&EOMONTH(TODAY(),-1)+1,${vDate},"<="&EOMONTH(TODAY(),0),${vEmp},${n},${vStat},"Done")`
    ];
  });
  if (rows.length) sh.getRange(2, 1, rows.length, headers.length).setValues(rows);
  sh.autoResizeColumns(1, headers.length);
}

/* =====================================================================
 *  SHEET HELPERS
 * ===================================================================== */

function readTable_(name) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sheet) throw new Error('Tab "' + name + '" is missing. Run setupSheets first.');
  const lastCol = sheet.getLastColumn();
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const last = sheet.getLastRow();
  const values = last > 1 ? sheet.getRange(2, 1, last - 1, lastCol).getValues() : [];
  const rows = [];
  values.forEach((v, i) => {
    if (v.every(x => x === '' || x === null)) return;
    const o = { _row: i + 2 };
    headers.forEach((h, j) => o[h] = v[j]);
    rows.push(o);
  });
  return { sheet: sheet, headers: headers, rows: rows };
}

function appendObj_(t, obj) {
  const row = t.headers.map(h => (obj[h] === undefined ? '' : obj[h]));
  t.sheet.appendRow(row);
  return t.sheet.getLastRow();
}

function updateObj_(t, rowNum, obj) {
  t.headers.forEach((h, j) => {
    if (obj[h] !== undefined) t.sheet.getRange(rowNum, j + 1).setValue(obj[h]);
  });
}

function toClient_(r, tz) {
  const o = {};
  Object.keys(r).forEach(k => {
    if (k === '_row') return;
    let v = r[k];
    if (v instanceof Date) {
      if (k === 'Visit Date' || k === 'Next Follow-up') v = Utilities.formatDate(v, tz, 'yyyy-MM-dd');
      else if (k === 'Start Time') v = Utilities.formatDate(v, tz, 'h:mm a');
      else v = Utilities.formatDate(v, tz, "yyyy-MM-dd'T'HH:mm:ss");
    }
    o[k] = v;
  });
  return o;
}

function clean_(o) { return JSON.parse(JSON.stringify(o)); }

function auth_(key) {
  const me = EMPLOYEES[key];
  if (!me) throw new Error('Wrong key. Please log in again.');
  return me;
}

function mustOwnCustomer_(me, t, id) {
  const row = t.rows.find(r => r['Customer ID'] === id);
  if (!row) throw new Error('Customer not found');
  if (me.role !== 'admin' && row['Assigned To'] !== me.name) throw new Error('This customer is not assigned to you');
  return row;
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function stampNote_(name, text) {
  return '[' + Utilities.formatDate(new Date(), tz_(), 'dd MMM yyyy, hh:mm a') + ' · ' + name + '] ' + String(text).trim();
}

function num_(v) {
  const n = Number(String(v == null ? '' : v).replace(/[^0-9.]/g, ''));
  return n > 0 ? n : '';
}

function parseDate_(s) {
  if (!s) return '';
  if (s instanceof Date) return s;
  const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : '';
}

function newId_(prefix) {
  return prefix + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 1296).toString(36).toUpperCase();
}

function tz_() { return SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(); }

function getRecordingFolder_() {
  const it = DriveApp.getFoldersByName(REC_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(REC_FOLDER);
}

function employeeNames_() { return Object.values(EMPLOYEES).map(e => e.name); }

function employeeEmail_(name) {
  const e = Object.values(EMPLOYEES).find(x => x.name === name);
  return e ? e.email : '';
}

function normaliseDirection_(t) {
  t = String(t || '').toLowerCase();
  if (t.indexOf('miss') > -1) return 'Missed';
  if (t.indexOf('out') > -1) return 'Outgoing';
  return 'Incoming';
}

// Last 10 digits, so +91 98765 43210 and 09876543210 match
function cleanPhone_(n) {
  const digits = String(n || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function combineDateTime_(date, timeText) {
  const m = String(timeText).trim().match(/^(\d{1,2}):(\d{2})\s*([AaPp][Mm])?$/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2]);
  const ap = (m[3] || '').toUpperCase();
  if (ap === 'PM' && h < 12) h += 12;
  if (ap === 'AM' && h === 12) h = 0;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, min);
}

function timeSlots_() {
  const out = [];
  for (let h = 7; h <= 21; h++) {
    [0, 30].forEach(m => {
      if (h === 21 && m === 30) return;
      const hh = h % 12 === 0 ? 12 : h % 12;
      out.push(hh + ':' + (m === 0 ? '00' : '30') + ' ' + (h < 12 ? 'AM' : 'PM'));
    });
  }
  return out;
}

function headerMap_(sheet) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const map = {};
  headers.forEach((h, i) => map[h] = i + 1);
  return map;
}

function colLetter_(n) {
  let s = '';
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

function makeSheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getMaxColumns() < headers.length) sh.insertColumnsAfter(sh.getMaxColumns(), headers.length - sh.getMaxColumns());
  sh.getRange(1, 1, 1, headers.length).setValues([headers])
    .setFontWeight('bold').setBackground('#1f4e79').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  return sh;
}

function setDropdown_(sheet, header, values) {
  const col = headerMap_(sheet)[header];
  const rule = SpreadsheetApp.newDataValidation().requireValueInList(values, true).build();
  sheet.getRange(2, col, 2000, 1).setDataValidation(rule);
}

/* =====================================================================
 *  PROPERTIES (inventory) — shared by the whole team
 * ===================================================================== */

function api_saveProperty(key, p) {
  const me = auth_(key);
  const isAdmin = me.role === 'admin';
  let savedId;
  withLock_(() => {
    const t = readTable_(PROPERTIES);
    if (!String(p['Title'] || '').trim()) throw new Error('Please enter a title, e.g. "3BHK Villa, Saravanampatti"');
    const fields = {
      'Title': String(p['Title']).trim(),
      'For': p['For'] || 'Sale',
      'Category': p['Category'] || '',
      'Subtype': p['Subtype'] || '',
      'BHK': p['BHK'] || '',
      'Price': num_(p['Price']),
      'Area': num_(p['Area']),
      'Area Unit': p['Area Unit'] || 'Sq Ft',
      'Locality': String(p['Locality'] || '').trim(),
      'Address': String(p['Address'] || '').trim(),
      'Google Maps Link': String(p['Google Maps Link'] || '').trim(),
      'Facing': p['Facing'] || '',
      'Furnishing': p['Furnishing'] || '',
      'Construction': p['Construction'] || '',
      'Description': String(p['Description'] || '').trim(),
      'Status': p['Status'] || 'Available'
    };
    // Owner = an existing customer (seller / landlord)
    if (p['Owner Customer ID']) {
      const owner = readTable_(CUSTOMERS).rows.find(r => r['Customer ID'] === p['Owner Customer ID']);
      if (owner) {
        fields['Owner Customer ID'] = owner['Customer ID'];
        fields['Owner Name'] = owner['Name'];
        fields['Owner Phone'] = "'" + cleanPhone_(owner['Phone']);
      }
    } else {
      fields['Owner Customer ID'] = ''; fields['Owner Name'] = ''; fields['Owner Phone'] = '';
    }
    if (p['Property ID']) {
      const row = t.rows.find(r => r['Property ID'] === p['Property ID']);
      if (!row) throw new Error('Property not found');
      if (!isAdmin && row['Assigned To'] !== me.name && row['Created By'] !== me.name) {
        throw new Error('Only the admin or the assigned person can edit this property');
      }
      if (isAdmin && p['Assigned To']) fields['Assigned To'] = p['Assigned To'];
      updateObj_(t, row._row, fields);
      savedId = row['Property ID'];
    } else {
      savedId = newId_('P');
      Object.assign(fields, {
        'Property ID': savedId, 'Photos': '',
        'Assigned To': isAdmin ? (p['Assigned To'] || me.name) : me.name,
        'Created On': new Date(), 'Created By': me.name
      });
      appendObj_(t, fields);
    }
  });
  return { data: api_getData(key), id: savedId };
}

function api_deleteProperty(key, id) {
  const me = auth_(key);
  if (me.role !== 'admin') throw new Error('Only the admin can delete properties');
  withLock_(() => {
    const t = readTable_(PROPERTIES);
    const row = t.rows.find(r => r['Property ID'] === id);
    if (row) t.sheet.deleteRow(row._row);
  });
  return api_getData(key);
}

/** Photos are public-by-link so customers can see them in the brochure. */
function api_uploadPropertyPhoto(key, id, fileName, mimeType, base64) {
  auth_(key);
  const blob = Utilities.newBlob(Utilities.base64Decode(base64), mimeType || 'image/jpeg', id + ' - ' + fileName);
  const file = getPhotoFolder_().createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  withLock_(() => {
    const t = readTable_(PROPERTIES);
    const row = t.rows.find(r => r['Property ID'] === id);
    if (!row) throw new Error('Property not found');
    const list = String(row['Photos'] || '').split(',').map(x => x.trim()).filter(Boolean);
    list.push(file.getId());
    updateObj_(t, row._row, { 'Photos': list.join(',') });
  });
  return api_getData(key);
}

function api_removePropertyPhoto(key, id, fileId) {
  auth_(key);
  withLock_(() => {
    const t = readTable_(PROPERTIES);
    const row = t.rows.find(r => r['Property ID'] === id);
    if (!row) throw new Error('Property not found');
    const list = String(row['Photos'] || '').split(',').map(x => x.trim()).filter(x => x && x !== fileId);
    updateObj_(t, row._row, { 'Photos': list.join(',') });
  });
  try { DriveApp.getFileById(fileId).setTrashed(true); } catch (e) {}
  return api_getData(key);
}

function getPhotoFolder_() {
  const it = DriveApp.getFoldersByName(PHOTO_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(PHOTO_FOLDER);
}

/** Public brochure page for one property (no owner details are shown). */
function brochurePage_(id) {
  const row = readTable_(PROPERTIES).rows.find(r => r['Property ID'] === id);
  const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  if (!row || ['Sold', 'Rented', 'Withdrawn'].indexOf(row['Status']) > -1) {
    return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;padding:30px">This property is no longer available. Please contact us for similar options: ' + h(COMPANY_PHONE) + '</p>')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  const photos = String(row['Photos'] || '').split(',').map(x => x.trim()).filter(Boolean);
  const facts = [
    ['For', row['For']], ['Type', [row['BHK'], row['Subtype'] || row['Category']].filter(Boolean).join(' ')],
    ['Area', row['Area'] ? row['Area'] + ' ' + row['Area Unit'] : ''], ['Locality', row['Locality']],
    ['Facing', row['Facing']], ['Furnishing', row['Furnishing']], ['Status', row['Construction']]
  ].filter(f => f[1]);
  const wa = 'https://wa.me/91' + cleanPhone_(COMPANY_PHONE) + '?text=' +
    encodeURIComponent('Hi, I am interested in: ' + row['Title'] + ' (Ref ' + row['Property ID'] + ')');
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${h(row['Title'])}</title>
  <style>body{margin:0;font-family:-apple-system,Roboto,Arial,sans-serif;background:#f2f4f8;color:#18212d}
  .wrap{max-width:640px;margin:0 auto;background:#fff;min-height:100vh}
  .gal{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;background:#dfe5ee}
  .gal img{flex:none;width:100%;height:300px;object-fit:cover;scroll-snap-align:start}
  .noimg{height:160px;display:grid;place-items:center;color:#6b7686}
  .in{padding:18px}.price{font-size:28px;font-weight:800;color:#1f4e79}
  h1{font-size:21px;margin:6px 0 12px}.f{display:grid;grid-template-columns:110px 1fr;gap:8px;font-size:15px;margin:14px 0}
  .f div:nth-child(odd){color:#6b7686}.desc{white-space:pre-wrap;line-height:1.5}
  .btns{display:flex;gap:10px;padding:16px 18px 28px;position:sticky;bottom:0;background:#fff;border-top:1px solid #e4e8ef}
  .btns a{flex:1;text-align:center;padding:14px;border-radius:12px;font-weight:700;text-decoration:none;color:#fff}
  .call{background:#1f4e79}.wa{background:#1fae55}.hint{font-size:12px;color:#6b7686;padding:0 18px}</style></head>
  <body><div class="wrap">
  <div class="gal">${photos.length ? photos.map(p => `<img src="https://drive.google.com/thumbnail?id=${encodeURIComponent(p)}&sz=w1200" alt="Property photo">`).join('') : '<div class="noimg">Photos on request</div>'}</div>
  ${photos.length > 1 ? '<div class="hint">Swipe to see ' + photos.length + ' photos →</div>' : ''}
  <div class="in"><div class="price">${row['Price'] ? '₹ ' + h(inr_(row['Price'])) + (row['For'] === 'Rent' ? ' / month' : '') : 'Price on request'}</div>
  <h1>${h(row['Title'])}</h1>
  <div class="f">${facts.map(f => `<div>${h(f[0])}</div><div>${h(f[1])}</div>`).join('')}</div>
  ${row['Description'] ? `<div class="desc">${h(row['Description'])}</div>` : ''}
  ${row['Google Maps Link'] ? `<p><a href="${h(row['Google Maps Link'])}" target="_blank">📍 View location on map</a></p>` : ''}
  <p style="color:#6b7686;font-size:13px">Ref: ${h(row['Property ID'])} · ${h(APP_NAME)}</p></div>
  <div class="btns"><a class="call" href="tel:+91${h(cleanPhone_(COMPANY_PHONE))}" target="_top">Call us</a>
  <a class="wa" href="${h(wa)}" target="_blank">WhatsApp</a></div></div></body></html>`;
  return HtmlService.createHtmlOutput(html).setTitle(row['Title'])
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** 8500000 -> "85 L", 12500000 -> "1.25 Cr", 18000 -> "18,000" */
function inr_(n) {
  n = Number(n) || 0;
  const r = x => String(Math.round(x * 100) / 100);
  if (n >= 1e7) return r(n / 1e7) + ' Cr';
  if (n >= 1e5) return r(n / 1e5) + ' L';
  return n.toLocaleString('en-IN');
}

/* =====================================================================
 *  NEW LEADS: portals (Gmail) + website form
 * ===================================================================== */

/** Runs every 10 minutes. Reads lead emails from property portals in this Gmail. */
function importPortalLeads() {
  if (!PORTAL_IMPORT) return;
  const label = GmailApp.getUserLabelByName('CRM Imported') || GmailApp.createLabel('CRM Imported');
  const q = '(from:99acres.com OR from:magicbricks.com OR from:housing.com OR from:nobroker.in ' +
            'OR from:makaan.com OR from:commonfloor.com OR from:squareyards.com) newer_than:7d -label:"CRM Imported"';
  const threads = GmailApp.search(q, 0, 40);
  threads.forEach(th => {
    th.getMessages().forEach(m => {
      try {
        const lead = parsePortalEmail_(m);
        if (lead) withLock_(() => createLead_(lead));
      } catch (e) { console.error(e); }
    });
    th.addLabel(label);
  });
}

function parsePortalEmail_(msg) {
  const from = msg.getFrom().toLowerCase();
  const subject = msg.getSubject() || '';
  if (!/enquir|inquir|lead|response|interest|contact|query|buyer|tenant|owner|callback|call back/i.test(subject)) return null;
  const source = from.indexOf('99acres') > -1 ? '99acres' : from.indexOf('magicbricks') > -1 ? 'MagicBricks'
    : from.indexOf('housing') > -1 ? 'Housing.com' : from.indexOf('nobroker') > -1 ? 'NoBroker' : 'Other';
  const text = (msg.getPlainBody() || '').replace(/\r/g, '');
  const phone = findPhone_(text);
  if (!phone) return null;
  const name = labelValue_(text, ['Name', 'Buyer Name', 'Contact Name', 'Client Name', 'Customer Name', 'Sender Name', 'Tenant Name']);
  const emails = (text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig) || [])
    .filter(e => !/99acres|magicbricks|housing|nobroker|makaan|commonfloor|squareyards|noreply|no-reply/i.test(e));
  return {
    name: (name || '').slice(0, 60) || ('Lead from ' + source),
    phone: phone,
    email: emails[0] || '',
    source: source,
    message: subject + '\n' + text.replace(/\n{2,}/g, '\n').slice(0, 600)
  };
}

function findPhone_(text) {
  const own = {};
  own[cleanPhone_(COMPANY_PHONE)] = true;
  const mob = /(?:\+?91[\s-]?)?0?([6-9]\d{4})[\s-]?(\d{5})/;
  // 1) a number next to a label like "Mobile:" / "Phone:" / "Contact:"
  const lab = new RegExp('(?:mobile|phone|contact|mob|ph)[^\\n0-9+]{0,20}' + mob.source, 'i');
  const m1 = text.match(lab);
  if (m1 && !own[m1[1] + m1[2]]) return m1[1] + m1[2];
  // 2) otherwise the first mobile number in the email
  const all = text.match(new RegExp(mob.source, 'g')) || [];
  for (let i = 0; i < all.length; i++) {
    const d = cleanPhone_(all[i]);
    if (d.length === 10 && !own[d]) return d;
  }
  return '';
}

function labelValue_(text, labels) {
  for (let i = 0; i < labels.length; i++) {
    const m = text.match(new RegExp('^\\s*' + labels[i] + '\\s*[:\\-]\\s*(.+)$', 'im'));
    if (m && m[1].trim()) return m[1].trim();
  }
  return '';
}

/** Website enquiry form posts here (see setup guide). */
function handleWebsiteLead_(p) {
  if (p.formkey !== WEBSITE_FORM_KEY) return ContentService.createTextOutput('Wrong form key');
  const phone = cleanPhone_(p.phone);
  if (phone.length !== 10) return ContentService.createTextOutput('Please enter a valid 10-digit mobile number');
  withLock_(() => createLead_({
    name: String(p.name || '').slice(0, 60) || 'Website enquiry',
    phone: phone, email: String(p.email || '').slice(0, 80),
    source: 'Website', message: String(p.message || '').slice(0, 600)
  }));
  if (p.redirect && /^https?:\/\//.test(p.redirect)) {
    return HtmlService.createHtmlOutput('<script>window.top.location.href=' + JSON.stringify(String(p.redirect)) + ';</script>');
  }
  return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;padding:30px;font-size:18px">Thank you! We will call you shortly.</p>');
}

/** Adds a new lead, or marks a repeat enquiry if the number already exists. */
function createLead_(lead) {
  const tz = tz_();
  const today = parseDate_(Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'));
  const t = readTable_(CUSTOMERS);
  const existing = t.rows.find(r => cleanPhone_(r['Phone']) === lead.phone);
  if (existing) {
    updateObj_(t, existing._row, {
      'Enquiry Count': (Number(existing['Enquiry Count']) || 1) + 1,
      'Notes': stampNote_(lead.source, '🔁 Repeat enquiry: ' + lead.message) + (existing['Notes'] ? '\n' + existing['Notes'] : ''),
      'Next Follow-up': existing['Next Follow-up'] || today,
      'Follow-up Task': existing['Follow-up Task'] || 'Call back — repeat enquiry'
    });
    return { id: existing['Customer ID'], isNew: false };
  }
  const assignee = pickAssignee_();
  const id = newId_('C');
  appendObj_(t, {
    'Customer ID': id, 'Name': lead.name, 'Phone': "'" + lead.phone, 'Email': lead.email || '',
    'Labels': 'New Lead', 'Source': lead.source, 'Status': 'New', 'Priority': 'High',
    'Assigned To': assignee, 'Total Calls': 0, 'Missed Calls': 0, 'Enquiry Count': 1,
    'Next Follow-up': today, 'Follow-up Task': 'Call new lead from ' + lead.source,
    'Notes': stampNote_(lead.source, '📩 ' + lead.message),
    'Created On': new Date(), 'Created By': lead.source + ' (auto)'
  });
  if (EMAIL_NEW_LEADS) {
    const email = employeeEmail_(assignee);
    if (email) {
      try {
        MailApp.sendEmail(email, 'New lead: ' + lead.name + ' (' + lead.source + ')',
          'New lead assigned to you in ' + APP_NAME + '\n\nName: ' + lead.name + '\nPhone: ' + lead.phone +
          '\nSource: ' + lead.source + '\n\n' + lead.message + '\n\nPlease call them today.');
      } catch (e) {}
    }
  }
  return { id: id, isNew: true };
}

function pickAssignee_() {
  if (NEW_LEAD_ASSIGN !== 'round-robin') return NEW_LEAD_ASSIGN;
  const staff = Object.values(EMPLOYEES).filter(e => e.role !== 'admin').map(e => e.name);
  const pool = staff.length ? staff : employeeNames_();
  const props = PropertiesService.getScriptProperties();
  const i = (Number(props.getProperty('rr')) || 0) % pool.length;
  props.setProperty('rr', String(i + 1));
  return pool[i];
}

/* =====================================================================
 *  REPORTS: call analytics + daily email
 * ===================================================================== */

/** period: today | yesterday | 7d | month | lastmonth.  staff: '' = everyone (admin only) */
function api_getStats(key, period, staff) {
  const me = auth_(key);
  if (me.role !== 'admin') staff = me.name;
  return clean_(computeStats_(period, staff || ''));
}

function periodRange_(period) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let from = start, to = new Date(start.getTime() + 86400000);
  if (period === 'yesterday') { from = new Date(start.getTime() - 86400000); to = start; }
  else if (period === '7d') { from = new Date(start.getTime() - 6 * 86400000); }
  else if (period === 'month') { from = new Date(now.getFullYear(), now.getMonth(), 1); }
  else if (period === 'lastmonth') { from = new Date(now.getFullYear(), now.getMonth() - 1, 1); to = new Date(now.getFullYear(), now.getMonth(), 1); }
  return { from: from, to: to };
}

function computeStats_(period, staff) {
  const tz = tz_();
  const rg = periodRange_(period);
  const inR = d => d instanceof Date && d >= rg.from && d < rg.to;
  const ymd = d => d instanceof Date ? Utilities.formatDate(d, tz, 'yyyy-MM-dd') : '';
  const todayYmd = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const names = staff ? [staff] : employeeNames_();

  const calls = readTable_(ALL_CALLS).rows.filter(c => inR(c['Timestamp']) && names.indexOf(c['Employee']) > -1);
  const visits = readTable_(VISITS).rows.filter(v => inR(v['Visit Date']) && names.indexOf(v['Assigned To']) > -1);
  const custs = readTable_(CUSTOMERS).rows.filter(c => names.indexOf(c['Assigned To']) > -1);

  const summarise = (cl, vi, cu) => {
    const connected = cl.filter(c => c['Direction'] !== 'Missed' && Number(c['Duration (sec)']) > 0);
    const talk = connected.reduce((s, c) => s + (Number(c['Duration (sec)']) || 0), 0);
    const uniq = {};
    cl.forEach(c => { if (c['Customer ID']) uniq[c['Customer ID']] = true; });
    return {
      calls: cl.length,
      incoming: cl.filter(c => c['Direction'] === 'Incoming').length,
      outgoing: cl.filter(c => c['Direction'] === 'Outgoing').length,
      missed: cl.filter(c => c['Direction'] === 'Missed').length,
      connected: connected.length,
      talkSec: talk,
      avgSec: connected.length ? Math.round(talk / connected.length) : 0,
      customersCalled: Object.keys(uniq).length,
      newLeads: cu.filter(c => inR(c['Created On'])).length,
      visitsDone: vi.filter(v => v['Status'] === 'Done').length,
      visitsPlanned: vi.filter(v => v['Status'] !== 'Cancelled').length,
      closed: cu.filter(c => inR(c['Closed On'])).length,
      overdue: cu.filter(c => ymd(c['Next Follow-up']) && ymd(c['Next Follow-up']) < todayYmd).length
    };
  };

  // calls per day (for the chart)
  const days = [];
  for (let d = new Date(rg.from); d < rg.to && days.length < 62; d = new Date(d.getTime() + 86400000)) {
    const k = ymd(d);
    days.push({ date: k, calls: calls.filter(c => ymd(c['Timestamp']) === k).length });
  }

  return {
    period: period, staff: staff,
    from: ymd(rg.from), to: ymd(new Date(rg.to.getTime() - 1)),
    total: summarise(calls, visits, custs),
    perStaff: names.map(n => Object.assign({ name: n }, summarise(
      calls.filter(c => c['Employee'] === n), visits.filter(v => v['Assigned To'] === n),
      custs.filter(c => c['Assigned To'] === n)))),
    byDay: days
  };
}

/** Evening email to the admin(s) with today's numbers for every employee. */
function sendDailyReport() {
  const s = computeStats_('today', '');
  const mins = sec => Math.round(sec / 60) + ' min';
  const h = v => String(v).replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  const cell = (v, red, left) => `<td style="padding:8px 10px;border-bottom:1px solid #e4e8ef;text-align:${left ? 'left' : 'center'};color:${red ? '#e5484d' : 'inherit'}">${v}</td>`;
  const rows = s.perStaff.map(p => '<tr>' + cell('<b>' + h(p.name) + '</b>', false, true) + cell(p.calls) +
    cell(p.incoming + ' / ' + p.outgoing) + cell(p.missed, p.missed > 0) + cell(mins(p.talkSec)) +
    cell(p.newLeads) + cell(p.visitsDone) + cell(p.overdue, p.overdue > 0) + '</tr>').join('');
  const t = s.total;
  const html = `<div style="font-family:Arial,sans-serif;max-width:720px">
    <h2 style="color:#1f4e79;margin-bottom:4px">${APP_NAME} — Daily report</h2>
    <p style="color:#6b7686;margin-top:0">${s.from}</p>
    <p><b>${t.calls}</b> calls · <b>${mins(t.talkSec)}</b> talk time · <b>${t.missed}</b> missed ·
       <b>${t.newLeads}</b> new leads · <b>${t.visitsDone}</b> site visits done · <b>${t.closed}</b> deals closed</p>
    <table style="border-collapse:collapse;width:100%;font-size:14px">
    <tr style="background:#1f4e79;color:#fff"><th style="padding:8px;text-align:left">Employee</th><th>Calls</th><th>In / Out</th>
    <th>Missed</th><th>Talk</th><th>New leads</th><th>Visits done</th><th>Overdue F/U</th></tr>${rows}</table>
    <p style="color:#6b7686;font-size:12px">Sent automatically by your CRM.</p></div>`;
  Object.values(EMPLOYEES).filter(e => e.role === 'admin' && e.email).forEach(e => {
    MailApp.sendEmail({ to: e.email, subject: APP_NAME + ' daily report — ' + s.from, htmlBody: html });
  });
}
