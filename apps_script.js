/* =====================================================
   แบบบันทึกอุณหภูมิตู้เย็น | Google Apps Script
   เอกสาร FM-CL-00-045-04 | โรงพยาบาลศรีนครินทร์
   ===================================================== */

// ⚠️ แก้บรรทัดนี้: วาง ID ของ Google Spreadsheet
const SPREADSHEET_ID = '1lg7HczFBUG-rlzpTEcVC3-snDD6C3G6iFTUxYOOWwZU';

const TH_MONTHS = ["มกราคม","กุมภาพันธ์","มีนาคม","เมษายน","พฤษภาคม","มิถุนายน",
  "กรกฎาคม","สิงหาคม","กันยายน","ตุลาคม","พฤศจิกายน","ธันวาคม"];

/* ─── Custom Menu ─── */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🌡️ แบบบันทึกอุณหภูมิ')
    .addItem('ปรับเทมเพลตชีตปัจจุบัน (Rebuild Active Sheet)', 'rebuildActiveSheet')
    .addItem('ปรับเทมเพลตทุกชีต (Rebuild All Sheets)', 'rebuildAllSheets')
    .addSeparator()
    .addItem('ซ่อนชีตเดือนเก่า (Hide Past Month Sheets)', 'hidePastMonths')
    .addItem('แสดงชีตที่ซ่อนอยู่ทั้งหมด (Show All Sheets)', 'showAllSheets')
    .addSeparator()
    .addItem('ซ่อนแท็บตั้งค่า (__config__)', 'hideConfigSheet')
    .addItem('แสดงแท็บตั้งค่า (__config__)', 'showConfigSheet')
    .addToUi();
}

/* ─── Rebuild single sheet helper (preserves values & colors) ─── */
function rebuildSingleSheet(sh, fridge, month, year) {
  const days = new Date(year, month, 0).getDate();
  
  // สำรองข้อมูลอุณหภูมิและสีพื้นหลังที่บันทึกไว้
  const morningValues = sh.getRange(7, 3, 4, days).getValues();
  const morningBackgrounds = sh.getRange(7, 3, 4, days).getBackgrounds();
  const afternoonValues = sh.getRange(12, 3, 4, days).getValues();
  const afternoonBackgrounds = sh.getRange(12, 3, 4, days).getBackgrounds();
  
  // สำรอง corrective action rows 19-23
  const savedCorrect = sh.getRange(19, 1, 5, 33).getValues();

  // ล้างชีตทั้งหมดแล้วสร้างเทมเพลตใหม่
  sh.clear();
  sh.clearFormats();
  buildTemplate(sh, fridge, month, year);

  // คืนข้อมูลอุณหภูมิและสีพื้นหลัง
  sh.getRange(7, 3, 4, days).setValues(morningValues);
  sh.getRange(7, 3, 4, days).setBackgrounds(morningBackgrounds);
  sh.getRange(12, 3, 4, days).setValues(afternoonValues);
  sh.getRange(12, 3, 4, days).setBackgrounds(afternoonBackgrounds);
  
  // คืน corrective action
  sh.getRange(19, 1, 5, 33).setValues(savedCorrect);
}

/* ─── Rebuild template on active sheet ─── */
function rebuildActiveSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getActiveSheet();
  const name = sh.getName();
  const parts = name.split('_');
  
  if (parts.length < 3 || name === '__config__' || name === '__logs__') {
    SpreadsheetApp.getUi().alert('❌ ชีตนี้ไม่ใช่ชีตบันทึกอุณหภูมิ (ชื่อชีตต้องอยู่ในรูปแบบ: รหัสตู้_เดือน_ปี)');
    return;
  }

  const monthName = parts[parts.length - 2];
  const be        = parseInt(parts[parts.length - 1], 10);
  const monthIdx  = TH_MONTHS.indexOf(monthName);
  if (monthIdx === -1 || isNaN(be)) {
    SpreadsheetApp.getUi().alert('❌ ชื่อชีตมีเดือนหรือปีไม่ถูกต้อง');
    return;
  }

  const month = monthIdx + 1;
  const year  = be - 543;
  const fridgeId = parts.slice(0, parts.length - 2).join('_');
  
  const fridges = getFridges();
  const fridge   = fridges.find(function(f) { return String(f.id) === String(fridgeId); });
  if (!fridge) {
    SpreadsheetApp.getUi().alert('❌ ไม่พบรหัสตู้เย็น "' + fridgeId + '" ในแท็บ __config__');
    return;
  }

  const ui = SpreadsheetApp.getUi();
  const response = ui.alert('🌡️ ยืนยันปรับเทมเพลต', 'คุณต้องการปรับเทมเพลตสำหรับชีต "' + name + '" ใช่หรือไม่? (ข้อมูลเดิมและสีแจ้งเตือนจะไม่สูญหาย)', ui.ButtonSet.YES_NO);
  if (response !== ui.Button.YES) return;

  rebuildSingleSheet(sh, fridge, month, year);
  ui.alert('✅ ปรับเทมเพลตชีต "' + name + '" สำเร็จเรียบร้อยแล้ว!');
}

/* ─── Rebuild templates on ALL existing month sheets ─── */
// วิ่งฟังก์ชันนี้จาก Apps Script Editor เพื่อปรับหน้าตาชีตที่สร้างไว้ก่อนหน้า
function rebuildAllSheets() {
  const ss      = SpreadsheetApp.openById(SPREADSHEET_ID);
  const fridges = getFridges();
  let   count   = 0;

  ss.getSheets().forEach(function(sh) {
    const name = sh.getName();
    // ชื่อแท็บอยู่ในรูป "{fridgeId}_{เดือน}_{ปีพ.ศ.}" เช่น "555_มิถุนายน_2569"
    const parts = name.split('_');
    if (parts.length < 3) return;               // ไม่ใช่ชีตข้อมูล
    if (name === '__config__' || name === '__logs__') return;

    // ระบุเดือนและปี
    const monthName = parts[parts.length - 2];
    const be        = parseInt(parts[parts.length - 1], 10);
    const monthIdx  = TH_MONTHS.indexOf(monthName);
    if (monthIdx === -1 || isNaN(be)) return;

    const month = monthIdx + 1;
    const year  = be - 543;

    // ระบุ fridgeId (อาจมี _ ได้)
    const fridgeId = parts.slice(0, parts.length - 2).join('_');
    const fridge   = fridges.find(function(f) { return String(f.id) === String(fridgeId); });
    if (!fridge) return;

    rebuildSingleSheet(sh, fridge, month, year);
    count++;
  });

  SpreadsheetApp.getUi().alert('✅ ปรับเทมเพลตสำเร็จ ' + count + ' ชีต\nข้อมูลที่บันทึกไว้ยังคงอยู่ครบถ้วน');
}


/* ─── Entry Points ─── */
function doGet(e) {
  let result;
  try {
    const a = e.parameter.action || '';
    if      (a === 'ping')          result = { status: 'ok' };
    else if (a === 'getFridges')    result = { fridges: getFridges() };
    else if (a === 'getMonthData')  result = getMonthData(
        e.parameter.fridgeId, +e.parameter.month, +e.parameter.year);
    else result = { msg: 'Temp Logger v1.0' };
  } catch(ex) { result = { error: ex.message }; }
  return jsonOut(result);
}

function doPost(e) {
  let result;
  try {
    const d = JSON.parse(e.postData.contents);
    if      (d.action === 'recordTemp') result = recordTemp(d);
    else if (d.action === 'saveFridge') result = saveFridge(d);
    else if (d.action === 'deleteFridge') result = deleteFridge(d);
    else result = { error: 'Unknown action' };
  } catch(ex) { result = { error: ex.message }; }
  return jsonOut(result);
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ─── Config Sheet ─── */
function getConfigSheet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sh = ss.getSheetByName('__config__');
  if (!sh) {
    sh = ss.insertSheet('__config__');
    sh.getRange(1,1,1,11).setValues([[
      'id','name','equipmentId','brand','model',
      'location','freezerMin','freezerMax','fridgeMin','fridgeMax','type'
    ]]).setFontWeight('bold').setBackground('#e8f0fe');
    sh.setFrozenRows(1);
    sh.hideSheet(); // ซ่อนแท็บ config อัตโนมัติเมื่อสร้างใหม่
  }
  if (sh.getLastColumn() < 11) {
    sh.getRange(1, 11).setValue('type').setFontWeight('bold').setBackground('#e8f0fe');
  }
  return sh;
}

function getFridges() {
  const sh = getConfigSheet();
  const data = sh.getDataRange().getValues();
  return data.slice(1).filter(r => r[0]).map(r => ({
    id: String(r[0]),
    name: String(r[1]),
    equipmentId: String(r[2]),
    brand: String(r[3]),
    model: String(r[4]),
    location: String(r[5]),
    freezerMin: +r[6],
    freezerMax: +r[7],
    fridgeMin: +r[8],
    fridgeMax: +r[9],
    type: String(r[10] || 'both')
  }));
}

function saveFridge(d) {
  const sh = getConfigSheet();
  const rows = sh.getDataRange().getValues();
  const ids  = rows.map(r => String(r[0]).trim());
  const idx  = ids.indexOf(String(d.id).trim());
  const row  = [
    String(d.id),
    String(d.name),
    String(d.equipmentId || ''),
    String(d.brand || ''),
    String(d.model || ''),
    String(d.location || ''),
    +d.freezerMin,
    +d.freezerMax,
    +d.fridgeMin,
    +d.fridgeMax,
    String(d.type || 'both')
  ];
  if (idx > 0) sh.getRange(idx+1,1,1,row.length).setValues([row]);
  else         sh.appendRow(row);

  // Auto rebuild any existing month sheets for this fridge to sync headers and formatting!
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const fridge = {
      id: String(d.id),
      name: String(d.name),
      equipmentId: String(d.equipmentId || ''),
      brand: String(d.brand || ''),
      model: String(d.model || ''),
      location: String(d.location || ''),
      freezerMin: +d.freezerMin,
      freezerMax: +d.freezerMax,
      fridgeMin: +d.fridgeMin,
      fridgeMax: +d.fridgeMax,
      type: String(d.type || 'both')
    };
    
    ss.getSheets().forEach(function(s) {
      const name = s.getName();
      const parts = name.split('_');
      if (parts.length < 3) return;
      if (name === '__config__' || name === '__logs__') return;
      
      const fridgeId = parts.slice(0, parts.length - 2).join('_');
      if (String(fridgeId).trim() === String(d.id).trim()) {
        const monthName = parts[parts.length - 2];
        const be        = parseInt(parts[parts.length - 1], 10);
        const monthIdx  = TH_MONTHS.indexOf(monthName);
        if (monthIdx !== -1 && !isNaN(be)) {
          const month = monthIdx + 1;
          const year  = be - 543;
          rebuildSingleSheet(s, fridge, month, year);
        }
      }
    });
  } catch (ex) {
    console.error('Error rebuilding sheets in saveFridge: ' + ex.message);
  }

  return { status: 'ok' };
}

function deleteFridge(d) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sh = getConfigSheet();
  const rows = sh.getDataRange().getValues();
  const ids  = rows.map(r => String(r[0]).trim());
  const idx  = ids.indexOf(String(d.id).trim());
  if (idx > 0) {
    sh.deleteRow(idx + 1);
  }

  // Delete all existing month sheets for this fridge!
  try {
    ss.getSheets().forEach(function(s) {
      const name = s.getName();
      const parts = name.split('_');
      if (parts.length < 3) return;
      if (name === '__config__' || name === '__logs__') return;
      
      const fridgeId = parts.slice(0, parts.length - 2).join('_');
      if (String(fridgeId).trim() === String(d.id).trim()) {
        ss.deleteSheet(s);
      }
    });
  } catch (ex) {
    console.error('Error deleting sheets in deleteFridge: ' + ex.message);
  }

  return { status: 'ok' };
}

/* ─── Record Temperature ─── */
// Layout: row 7-10 = เช้า, row 12-15 = บ่าย
// Column = day + 2  (day1 = colC = col3)
function recordTemp(d) {
  const fridge = getFridges().find(f => String(f.id) === String(d.fridgeId));
  if (!fridge) throw new Error('ไม่พบตู้เย็น: ' + d.fridgeId);
  const sh  = getOrCreateMonthSheet(fridge, +d.month, +d.year);
  const col = +d.day + 2;
  const r0  = d.session === 'morning' ? 7 : 12;

  // ตรวจสอบข้อมูลเดิมเพื่อดูว่าเป็นข้อมูลใหม่หรือการแก้ไข
  const oldFreezer = sh.getRange(r0, col).getValue();
  const oldFridge = sh.getRange(r0+1, col).getValue();
  const oldTime = sh.getRange(r0+2, col).getValue();
  const oldRecorder = sh.getRange(r0+3, col).getValue();
  const isEdit = (oldFreezer !== '' || oldFridge !== '' || oldTime !== '' || oldRecorder !== '');
  const actionType = isEdit ? 'แก้ไข' : 'บันทึกใหม่';

  sh.getRange(r0,   col).setValue(d.freezerTemp !== '' ? d.freezerTemp : '');
  sh.getRange(r0+1, col).setValue(d.fridgeTemp  !== '' ? d.fridgeTemp  : '');
  sh.getRange(r0+2, col).setValue(d.time);
  sh.getRange(r0+3, col).setValue(d.recorder);

  // บันทึกประวัติการแก้ไข (Audit Trail)
  appendAuditLog(d.fridgeId, d.month, d.year, d.day, d.session, d.freezerTemp, d.fridgeTemp, d.recorder, actionType);

  const warns = [];
  if (d.freezerTemp !== '' && !isNaN(+d.freezerTemp)) {
    const ok = +d.freezerTemp >= fridge.freezerMin && +d.freezerTemp <= fridge.freezerMax;
    sh.getRange(r0, col).setBackground(ok ? null : '#fee2e2');
    if (!ok) warns.push('❄️ ช่องแช่แข็งออกนอกช่วง (' + fridge.freezerMin + '~' + fridge.freezerMax + 'C)');
  }
  if (d.fridgeTemp !== '' && !isNaN(+d.fridgeTemp)) {
    const ok = +d.fridgeTemp >= fridge.fridgeMin && +d.fridgeTemp <= fridge.fridgeMax;
    sh.getRange(r0+1, col).setBackground(ok ? null : '#fee2e2');
    if (!ok) warns.push('💧 ช่องแ่เย็นออกนอกช่วง (' + fridge.fridgeMin + '~' + fridge.fridgeMax + 'C)');
  }
  return { status: 'ok', warnings: warns };
}

/* ─── Audit Trail ─── */
function getLogsSheet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sh = ss.getSheetByName('__logs__');
  if (!sh) {
    sh = ss.insertSheet('__logs__');
    sh.getRange(1,1,1,9).setValues([[
      'วันเวลา', 'รหัสตู้เย็น', 'เดือน/ปี', 'วันที่', 'รอบ', 
      'อุณหภูมิแช่แข็ง', 'อุณหภูมิแช่เย็น', 'ผู้บันทึก', 'ประเภทการดำเนินการ'
    ]]).setFontWeight('bold').setBackground('#fce8e6');
    sh.setFrozenRows(1);
  }
  return sh;
}

function appendAuditLog(fridgeId, month, year, day, session, freezerTemp, fridgeTemp, recorder, actionType) {
  try {
    const sh = getLogsSheet();
    const tz = SpreadsheetApp.openById(SPREADSHEET_ID).getSpreadsheetTimeZone();
    const timestampStr = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd HH:mm:ss");
    
    sh.appendRow([
      timestampStr,
      String(fridgeId),
      month + '/' + year,
      +day,
      session === 'morning' ? 'เช้า' : 'บ่าย',
      freezerTemp !== '' ? +freezerTemp : '—',
      fridgeTemp !== '' ? +fridgeTemp : '—',
      String(recorder),
      String(actionType)
    ]);
  } catch (ex) {
    console.error('Error in appendAuditLog: ' + ex.message);
  }
}


/* ─── Get Month Data ─── */
function cleanVal(val) {
  if (val instanceof Date) {
    try {
      const tz = SpreadsheetApp.openById(SPREADSHEET_ID).getSpreadsheetTimeZone();
      return Utilities.formatDate(val, tz, "HH:mm");
    } catch(e) {
      const hh = ('0' + val.getHours()).slice(-2);
      const mm = ('0' + val.getMinutes()).slice(-2);
      return hh + ':' + mm;
    }
  }
  return val;
}

function getMonthData(fridgeId, month, year) {
  const fridge = getFridges().find(f => String(f.id) === String(fridgeId));
  if (!fridge) return { error: 'Fridge not found' };
  const name = sheetName(fridgeId, month, year);
  const sh   = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(name);
  if (!sh) return { fridge: fridge, data: null };

  const days = new Date(year, month, 0).getDate();
  const morning = {}, afternoon = {};
  
  // ดึงค่าทีเดียวทั้งหมดเพื่อลด API calls
  const morningValues = sh.getRange(7, 3, 4, days).getValues();
  const afternoonValues = sh.getRange(12, 3, 4, days).getValues();

  for (let day = 1; day <= days; day++) {
    const colIdx = day - 1;
    const freezerM = cleanVal(morningValues[0][colIdx]);
    const fridgeM  = cleanVal(morningValues[1][colIdx]);
    const timeM    = cleanVal(morningValues[2][colIdx]);
    const recM     = cleanVal(morningValues[3][colIdx]);

    const freezerA = cleanVal(afternoonValues[0][colIdx]);
    const fridgeA  = cleanVal(afternoonValues[1][colIdx]);
    const timeA    = cleanVal(afternoonValues[2][colIdx]);
    const recA     = cleanVal(afternoonValues[3][colIdx]);

    if (freezerM !== '' || fridgeM !== '' || recM !== '') {
      morning[day] = { freezer: freezerM, fridge: fridgeM, time: timeM, recorder: recM };
    }
    if (freezerA !== '' || fridgeA !== '' || recA !== '') {
      afternoon[day] = { freezer: freezerA, fridge: fridgeA, time: timeA, recorder: recA };
    }
  }
  return { fridge: fridge, data: { morning: morning, afternoon: afternoon } };
}

/* ─── Sheet Helpers ─── */
function sheetName(fridgeId, month, year) {
  const be = year < 2100 ? year + 543 : year;
  return fridgeId + '_' + TH_MONTHS[month-1] + '_' + be;
}

function getOrCreateMonthSheet(fridge, month, year) {
  const ss   = SpreadsheetApp.openById(SPREADSHEET_ID);
  const name = sheetName(fridge.id, month, year);
  let   sh   = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); buildTemplate(sh, fridge, month, year); }
  return sh;
}

/* ─── Build Sheet Template (FM-CL-00-045-04) ─── */
function buildTemplate(sh, fridge, month, year) {
  const be = year + 543;
  const mn = TH_MONTHS[month - 1];

  // Set font family to Sarabun for the entire sheet area
  sh.getRange(1, 1, 26, 33).setFontFamily('Sarabun');

  // Unfreeze columns and rows first to prevent merge conflicts during reconstruction
  sh.setFrozenRows(0);
  sh.setFrozenColumns(0);

  // Clear existing drawings to avoid overlapping images
  const drawings = sh.getDrawings();
  for (let i = 0; i < drawings.length; i++) {
    drawings[i].remove();
  }

  sh.setColumnWidth(1, 42);
  sh.setColumnWidth(2, 108);
  sh.setColumnWidths(3, 31, 35);

  function m(r,c,nR,nC) {
    const rng = sh.getRange(r,c,nR,nC);
    if (nR > 1 || nC > 1) rng.merge();
    return rng;
  }

  // Merge A1:B2 for Logo
  m(1, 1, 2, 2).setBackground('#ffffff');

  // Insert logo image in A1:B2 merged cell
  try {
    const logoBlob = Utilities.newBlob(Utilities.base64Decode(LOGO_BASE64), 'image/png', 'kku_logo.png');
    const logoImage = sh.insertImage(logoBlob, 1, 1);
    logoImage.setWidth(44);
    logoImage.setHeight(46);
    logoImage.setAnchorCellXOffset(53);
    logoImage.setAnchorCellYOffset(2);
  } catch (err) {
    console.error('Error inserting logo image: ' + err.message);
  }

  // Row 1: Hospital name + doc number
  sh.setRowHeight(1, 28);
  m(1,3,1,16).setValue('งานห้องปฏิบัติการเวชศาสตร์ชันสูตร')
    .setFontWeight('bold').setFontSize(10).setHorizontalAlignment('center')
    .setVerticalAlignment('middle').setBackground('#1b365d').setFontColor('#ffffff');
  m(1,19,1,15).setValue('เลขที่เอกสาร : FM-CL-00-045-04')
    .setFontWeight('bold').setFontSize(9).setHorizontalAlignment('center').setVerticalAlignment('middle')
    .setBackground('#1b365d').setFontColor('#ffffff');

  // Row 2: Sub-header (split nicely to include the warning notice)
  sh.setRowHeight(2, 22);
  m(2,3,1,4).setValue('โรงพยาบาลศรีนครินทร์')
    .setFontSize(9).setHorizontalAlignment('center').setVerticalAlignment('middle').setBackground('#f1f5f9').setFontColor('#334155');
  m(2,7,1,8).setValue('ทบทวนล่าสุดวันที่ 31 ตุลาคม 2568')
    .setFontSize(9).setHorizontalAlignment('center').setVerticalAlignment('middle').setBackground('#f1f5f9').setFontColor('#334155');
  m(2,15,1,4).setValue('หน้าที่ 1 จาก 1')
    .setFontSize(9).setHorizontalAlignment('center').setVerticalAlignment('middle').setBackground('#f1f5f9').setFontColor('#334155');
  m(2,19,1,15).setValue('(เอกสารสำเนาอิเล็กทรอนิกส์ถูกควบคุมให้เป็นปัจจุบันเมื่ออยู่บนเว็บไซต์เท่านั้น)')
    .setFontSize(7.5).setFontStyle('italic').setHorizontalAlignment('center').setVerticalAlignment('middle').setBackground('#f1f5f9').setFontColor('#b91c1c');

  // Row 3: Title line
  sh.setRowHeight(3, 24);
  m(3,1,1,33).setValue(
    'แบบบันทึกอุณหภูมิตู้เย็น  ประจำเดือน ' + mn + '  พ.ศ. ' + be +
    '  หมายเลขครุภัณฑ์: ' + (fridge.equipmentId||'-') +
    '  ยี่ห้อ: ' + (fridge.brand||'-') + '  รุ่น: ' + (fridge.model||'-')
  ).setFontSize(10).setVerticalAlignment('middle').setHorizontalAlignment('left').setFontWeight('bold');

  // Row 4: Location & temp ranges
  sh.setRowHeight(4, 24);
  var freezerRangeStr = (fridge.type === 'refrigerator' || (fridge.freezerMin === 0 && fridge.freezerMax === 0)) ? '-' : (fridge.freezerMin + '°C ถึง ' + fridge.freezerMax + '°C');
  var fridgeRangeStr = (fridge.type === 'freezer' || (fridge.fridgeMin === 0 && fridge.fridgeMax === 0)) ? '-' : (fridge.fridgeMin + '°C ถึง ' + fridge.fridgeMax + '°C');
  m(4,1,1,33).setValue(
    'สถานที่ตั้ง: ' + (fridge.location||'-') +
    '  ช่วงอุณหภูมิที่ยอมรับได้:  ช่องแช่แข็ง ' + freezerRangeStr +
    '  ช่องแช่เย็น ' + fridgeRangeStr
  ).setFontSize(10).setVerticalAlignment('middle').setHorizontalAlignment('left');

  // Row 5: Spacer
  sh.setRowHeight(5, 5);

  // Row 6: Day number headers
  sh.setRowHeight(6, 24);
  m(6,1,1,2).setValue('วันที่')
    .setFontWeight('bold').setHorizontalAlignment('center').setVerticalAlignment('middle').setBackground('#e2e8f0').setFontColor('#1e293b');
  
  const daysHeader = [];
  for (let d = 1; d <= 31; d++) {
    daysHeader.push(d);
  }
  sh.getRange(6, 3, 1, 31).setValues([daysHeader])
    .setFontWeight('bold').setHorizontalAlignment('center').setVerticalAlignment('middle').setBackground('#e2e8f0').setFontColor('#1e293b');

  // Rows 7-10: เช้า
  sh.setRowHeights(7, 4, 22);
  m(7,1,4,1).setValue('เช้า')
    .setFontWeight('bold').setHorizontalAlignment('center').setVerticalAlignment('middle')
    .setBackground('#d1fae5').setFontColor('#065f46');
  
  var morningLabels = [['ช่องแช่แข็ง'], ['ช่องแช่เย็น'], ['เวลา'], ['ผู้บันทึก']];
  if (fridge.type === 'refrigerator' || (fridge.freezerMin === 0 && fridge.freezerMax === 0)) {
    morningLabels[0][0] = 'ช่องแช่แข็ง [ไม่ได้ใช้]';
  }
  if (fridge.type === 'freezer' || (fridge.fridgeMin === 0 && fridge.fridgeMax === 0)) {
    morningLabels[1][0] = 'ช่องแช่เย็น [ไม่ได้ใช้]';
  }
  sh.getRange(7, 2, 4, 1).setValues(morningLabels)
    .setFontSize(9).setVerticalAlignment('middle').setBackground('#f0fdf4').setFontColor('#334155');
  sh.getRange(7, 3, 4, 31).setHorizontalAlignment('center').setVerticalAlignment('middle').setFontSize(10);
  if (fridge.type === 'refrigerator' || (fridge.freezerMin === 0 && fridge.freezerMax === 0)) {
    sh.getRange(7, 3, 1, 31).setBackground('#e2e8f0').setFontColor('#94a3b8').setValue('—');
  }
  if (fridge.type === 'freezer' || (fridge.fridgeMin === 0 && fridge.fridgeMax === 0)) {
    sh.getRange(8, 3, 1, 31).setBackground('#e2e8f0').setFontColor('#94a3b8').setValue('—');
  }

  // Row 11: Thin separator
  sh.setRowHeight(11, 4);
  sh.getRange(11,1,1,33).setBackground('#cbd5e1');

  // Rows 12-15: บ่าย
  sh.setRowHeights(12, 4, 22);
  m(12,1,4,1).setValue('บ่าย')
    .setFontWeight('bold').setHorizontalAlignment('center').setVerticalAlignment('middle')
    .setBackground('#ffedd5').setFontColor('#854d0e');
  
  var afternoonLabels = [['ช่องแช่แข็ง'], ['ช่องแช่เย็น'], ['เวลา'], ['ผู้บันทึก']];
  if (fridge.type === 'refrigerator' || (fridge.freezerMin === 0 && fridge.freezerMax === 0)) {
    afternoonLabels[0][0] = 'ช่องแช่แข็ง [ไม่ได้ใช้]';
  }
  if (fridge.type === 'freezer' || (fridge.fridgeMin === 0 && fridge.fridgeMax === 0)) {
    afternoonLabels[1][0] = 'ช่องแช่เย็น [ไม่ได้ใช้]';
  }
  sh.getRange(12, 2, 4, 1).setValues(afternoonLabels)
    .setFontSize(9).setVerticalAlignment('middle').setBackground('#fffbeb').setFontColor('#334155');
  sh.getRange(12, 3, 4, 31).setHorizontalAlignment('center').setVerticalAlignment('middle').setFontSize(10);
  if (fridge.type === 'refrigerator' || (fridge.freezerMin === 0 && fridge.freezerMax === 0)) {
    sh.getRange(12, 3, 1, 31).setBackground('#e2e8f0').setFontColor('#94a3b8').setValue('—');
  }
  if (fridge.type === 'freezer' || (fridge.fridgeMin === 0 && fridge.fridgeMax === 0)) {
    sh.getRange(13, 3, 1, 31).setBackground('#e2e8f0').setFontColor('#94a3b8').setValue('—');
  }

  // Number formats for temperature values
  sh.getRange(7, 3, 2, 31).setNumberFormat("0.0");
  sh.getRange(12, 3, 2, 31).setNumberFormat("0.0");

  // Row 16: Notes
  sh.setRowHeight(16, 36);
  m(16,1,1,33).setValue(
    'หมายเหตุ: 1. กรณีอุณหภูมิออกนอกช่วงค่าที่กำหนด ให้ติดตามต่อไปอีก 1 ชั่วโมง ' +
    'หากยังไม่ได้อีกให้ติดต่อช่างงานซ่อมบำรุง โทร. 63262  ' +
    '2. กรณีไม่ได้ใช้งาน กรุณากาเครื่องหมาย (-)'
  ).setFontSize(8).setVerticalAlignment('middle').setWrap(true).setBackground('#f8fafc').setFontColor('#475569');

  // Row 17: Corrective action title
  sh.setRowHeight(17, 22);
  m(17,1,1,33).setValue('การปฏิบัติแก้ไข (Corrective action)')
    .setFontWeight('bold').setHorizontalAlignment('center').setVerticalAlignment('middle')
    .setBackground('#ffe4e6').setFontColor('#991b1b');

  // Row 18: Corrective action column headers
  sh.setRowHeight(18, 22);
  sh.getRange(18,1).setValue('ครั้งที่').setFontWeight('bold').setHorizontalAlignment('center').setBackground('#fecdd3').setFontColor('#991b1b');
  sh.getRange(18,2).setValue('วันที่').setFontWeight('bold').setHorizontalAlignment('center').setBackground('#fecdd3').setFontColor('#991b1b');
  m(18,3,1,17).setValue('ปัญหา').setFontWeight('bold').setHorizontalAlignment('center').setBackground('#fecdd3').setFontColor('#991b1b');
  m(18,20,1,12).setValue('การแก้ไข').setFontWeight('bold').setHorizontalAlignment('center').setBackground('#fecdd3').setFontColor('#991b1b');
  m(18,32,1,2).setValue('ผู้บันทึก').setFontWeight('bold').setHorizontalAlignment('center').setBackground('#fecdd3').setFontColor('#991b1b');

  // Rows 19-23: Corrective action data rows
  sh.setRowHeights(19, 5, 22);
  sh.getRange(19, 1, 5, 2).setHorizontalAlignment('center');
  for (var r = 19; r <= 23; r++) {
    m(r,3,1,17);
    m(r,20,1,12);
    m(r,32,1,2);
  }

  // Row 24-25: Pushed down empty space for signing
  sh.setRowHeight(24, 25);
  sh.setRowHeight(25, 25);
  m(24, 1, 2, 33).merge().setBackground('#ffffff');

  // Row 26: Review signature
  sh.setRowHeight(26, 25);
  m(26,1,1,33).setValue('ทบทวนโดย : .....................................................   วันที่............/............/..............')
    .setFontSize(9).setHorizontalAlignment('right').setVerticalAlignment('middle');

  // Borders formatting
  // Draw thin inner grid lines for all cells
  sh.getRange(1, 1, 26, 33).setBorder(true, true, true, true, true, true, '#cbd5e1', SpreadsheetApp.BorderStyle.SOLID);

  // Apply medium/dark structural borders for sections
  sh.getRange(1, 1, 4, 33).setBorder(true, true, true, true, null, null, '#475569', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);

  // Set vertical line to the right of the logo cell (column 2, rows 1-2 right border) and horizontal line below row 2
  sh.getRange(1, 2, 2, 1).setBorder(null, null, null, true, null, null, '#475569', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  sh.getRange(2, 1, 1, 33).setBorder(null, null, true, null, null, null, '#475569', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  sh.getRange(6, 1, 5, 33).setBorder(true, true, true, true, null, null, '#475569', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  sh.getRange(6, 2, 5, 1).setBorder(null, null, null, true, null, null, '#475569', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  
  sh.getRange(12, 1, 4, 33).setBorder(true, true, true, true, null, null, '#475569', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  sh.getRange(12, 2, 4, 1).setBorder(null, null, null, true, null, null, '#475569', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);

  sh.getRange(17, 1, 7, 33).setBorder(true, true, true, true, null, null, '#475569', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  sh.getRange(18, 1, 1, 33).setBorder(null, null, true, null, null, null, '#475569', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  
  // Specific vertical borders in corrective action rows
  sh.getRange(18, 1, 6, 1).setBorder(null, null, null, true, null, null, '#475569', SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange(18, 2, 6, 1).setBorder(null, null, null, true, null, null, '#475569', SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange(18, 19, 6, 1).setBorder(null, null, null, true, null, null, '#475569', SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange(18, 31, 6, 1).setBorder(null, null, null, true, null, null, '#475569', SpreadsheetApp.BorderStyle.SOLID);

  // Outline borders for the signature area (rows 24-26)
  sh.getRange(24, 1, 3, 33).setBorder(null, true, true, true, null, null, '#475569', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);

  // Freeze the top 6 rows so that headers remain visible while scrolling vertically
  sh.setFrozenRows(6);
}

/* ─── Sheet Organization & Config Hiding ─── */
function hideConfigSheet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sh = ss.getSheetByName('__config__');
  if (sh) {
    sh.hideSheet();
    SpreadsheetApp.getUi().alert('ℹ️ ซ่อนแท็บตั้งค่า (__config__) เรียบร้อยแล้ว\n(ระบบยังทำงานได้ปกติ คุณสามารถแสดงกลับมาได้ทางเมนู หรือคลิกสัญลักษณ์ ☰ ที่มุมซ้ายล่างของชีต)');
  }
}

function showConfigSheet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sh = ss.getSheetByName('__config__');
  if (sh) {
    sh.showSheet();
    ss.setActiveSheet(sh);
    SpreadsheetApp.getUi().alert('✅ แสดงแท็บตั้งค่า (__config__) เรียบร้อยแล้ว');
  }
}

function hidePastMonths() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const now = new Date();
  const currentMonthIdx = now.getMonth(); // 0-11
  const currentYearBE = now.getFullYear() + 543; // พ.ศ.

  let count = 0;
  
  // ซ่อนแท็บ config ด้วย
  const configSh = ss.getSheetByName('__config__');
  if (configSh) {
    configSh.hideSheet();
  }

  ss.getSheets().forEach(function(sh) {
    const name = sh.getName();
    if (name === '__config__' || name === '__logs__') return;
    
    const parts = name.split('_');
    if (parts.length < 3) return; // ไม่ใช่ชีตข้อมูลรายเดือน
    
    const monthName = parts[parts.length - 2];
    const be = parseInt(parts[parts.length - 1], 10);
    const monthIdx = TH_MONTHS.indexOf(monthName);
    
    if (monthIdx !== -1 && !isNaN(be)) {
      // เช็คว่าเป็นเดือนที่ผ่านมาแล้วหรือไม่ (เก่ากว่าเดือนปัจจุบันในปีนี้ หรือปีเก่ากว่า)
      if (be < currentYearBE || (be === currentYearBE && monthIdx < currentMonthIdx)) {
        sh.hideSheet();
        count++;
      } else {
        sh.showSheet(); // แสดงเดือนปัจจุบัน/อนาคตไว้
      }
    }
  });
  
  SpreadsheetApp.getUi().alert('✅ จัดระเบียบเรียบร้อยแล้ว!\n• ซ่อนชีตของเดือนเก่าทั้งหมด ' + count + ' ชีต\n• ซ่อนแท็บตั้งค่า (__config__)\n(แท็บของเดือนปัจจุบันและแท็บอื่นๆ จะยังคงแสดงอยู่)');
}

function showAllSheets() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let count = 0;
  ss.getSheets().forEach(function(sh) {
    if (sh.isSheetHidden()) {
      sh.showSheet();
      count++;
    }
  });
  SpreadsheetApp.getUi().alert('✅ แสดงชีตที่ซ่อนอยู่ทั้งหมดแล้ว ' + count + ' ชีต');
}



const LOGO_BASE64 = "iVBORw0KGgoAAAANSUhEUgAAAJYAAACWCAYAAAA8AXHiAAA98ElEQVR4nO3dCbiu1fg/8Oec0zGEZMhQSU6jBkJFGTIkREJlSJkVyphIpgyhQmYKKalQplBRKlPGNFBSJBJKKirSsJ//9Vn/892/tZ/zvu9+93A6tfe+r2ufvc/7PsMa7nXf3/u77rVW08zJnMzJnMzJnMxqmeeftm0XLOuCzMnMkXnz5t20rMswJzNU5rVte5umaTZummbOas3JdAhrdTrFWrVpmgubplk4LY+dk9kuFGuN5UCspmmubZpmhcV/F9w1J3MyQYnu0KWWYpH5i3/mFKuHjIyMNPPnz2/+9re/Nf/617+addddd/SzORmV6E5plLmWGUfati1K5OfFL35xs9lmm40qle/mpLfMKdY4ctNNNzXLLbdc8453vKP5xz/+0bz0pS9tnv/85zc33nhj+W5OuXrLnGINoVSf//znmx//+MfNRz7ykWabbbZpLrvssubNb35z+c41c7KkzClWH+HuFixY0PzlL39p3vCGNzS77757sVrPfvazm6c85SlF0b761a/OKVc/adt2lbZt/9X+fxlZ/HtWy8jISHvTTTe1l156abv55pu3hx56aLto0aL2Yx/7WPvjH/+43WCDDcrfG264YXvZZZeVa90zy2Vk8e+r27ZdDY+1StM0587RDf8nN9xwQ7Nw4cJmhx12aO5+97s3d73rXZs///nPzeGHH16+P+SQQ5pf//rXzb3uda/mG9/4RnPaaacVl8jCzWJpF0eF1zRNs/6cK+wIUE6p3vWudzV3vvOdmxVXXLH5yU9+UpSKMn3oQx9qXvSiFzVXXHFF89///rdZY401mv32268o1RzeqmTOFf6fcGnk5JNPbjfbbLP22GOPbR/ykIe0559/fvl83333bVdZZZX217/+dXv55Ze3m266abnG77PPPnvMM2a7K5yzWP83wMrvq6++unnJS15SaIVPfOITzVvf+tZmrbXWKt+zSLe97W2LBbvb3e7WvPKVr2w++9nPNq94xSua17/+9aP0QzvHb81FhRFKgfR83eteV1wd5YGttt122+a6666TCtJcf/31zT3vec/yQ3l22mmnomiXX355s8oqqxQ6gkscGRlpZrvMWayKr/rWt77VXHzxxQU3nXzyyc0nP/nJoiQwl2vOOOOM5le/+lVRKormM1btyCOPbJ7xjGc0RxxxRHPBBRfMKReZw1hte+ONN7bXX399u91227Vf/OIXC41w/PHHF8Bwww03lN9nnnlmu/zyy/OX7T777FM+u+6668rvAw88sN1yyy3bo446qvweGRkpz5xlMoexaglNsO+++zb3v//9mz/96U/NQx7ykOaJT3ziGAqBq2O5yOMe97jyO8z7q1/96nIdK3af+9yn+fCHPzwXJc5mi8Wy+LnkkkvabbfdtlictdZaq73iiitGSdIQn6LANddcs91iiy3aa665ZvT+WKZTTz21XXvttdvTTjut3WSTTUafMYuI0zmLFQlWAtif9axnFbITWL/LXe6yRFrMv//97+bhD394s8ceezT//Oc/Rz8Pf7XFFls0j3/84wtZ+qhHPap52cteVp49W4H8rAXv6fCf//znzaWXXtrc8Y53LMD9ne98Z89cK0py7bXXlgixSyf4zmd77rlnc+ihhzbbb799c9FFFzVnn312ec5sVK5Zq1hEpx944IHN0572tMK0m2i+/e1vP2rJuow8bPXHP/6xOfHEE8tnUZgoz33ve99i1T71qU8Vi/W+971vVOlmm8xKxeK6dPhXvvKVkmPlb4rDHfbLDOXyHvjABzZrr712c7vb3W6J76NAb3/725vvfOc7hVSVcXrWWWfNSqs1KxUrivDpT3+62XnnnZsf/vCHzWtf+9pR5aitVRTCPOEf/vCH5tGPfnT5O8+IRHnufe97l9QajLxn77///rPSaiXnfdZILNLPfvazQh/c4x73KBjrOc95Tun8XhkKPkeeYtllOcjRIl13mXTl/fbbr3nwgx9cmPm///3vxWo94AEPmFV58rMubSbcFLeHrzrvvPOKFXre857XM/UlyiDSO/fcc8vfpnp+9KMflZSaroXLM3bffffmqquuKvexiLIjZnhqzexNm6EEFANdwEotv/zyZU5QFJfveinVL3/5y5Ix6j6Y7He/+13z/e9/f/SaXlbrLW95S/PTn/602WSTTUqE+Jvf/GZWYa1ZZbFiMUSAJpTRBzr7/e9//xLWJJiIIrBocq8WLVpUrBOsRX7xi1+MXt/Lam2//fZlVQ8l5kK/+MUvzmR3ODstVvAT92RxxHrrrdecdNJJxQX2wkshN92z/vrrN5dccknBSiaiRXurr7766HO79+Zz6TQmqeXIc7lScmbLsrFZo1hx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ZAT4dWTc61//+va5z31uCUaA9fe9733tk5/85Pbe9753+4pXvKJdb7312uc973kl4HjmM5/ZPuEJT2jXXXfd9hnPeEZ5xmGHHVYCCuB2o402ai+66KJ2OiVByyc/+ckCvP/xj3+01157bTm5tQ6Att566wKyr7/++vJbwPXKV76yAPscV5fAqtsn/l9/JqhxfN5WW21V2uGEE04Yva5HH4wB7z0VSxSz2mqrlUhj2LPz8iKR1Y477lgq/6AHPag09uib+zwnjSYqTCNRrvve977leeTNb35z++AHP7icSUg0nHdO5SfvFTVSlPe///3tUUcdVc4NfPazn10UhlJtt9125RxE/3cGofMIjz322NI+lPGRj3xkqaeGV/cLL7xwWsvoOYTSb7zxxiUK15bOWdRet73tbctvEWH6LPe85S1vKd+dccYZY5SpVq6uknQVTJT7tre9rd1mm23az33uc2P6s7quv2L5Mg994AMf2O67775jlKafpIOM9Lvf/e6lIvPmzSs//tZpQvu6Yr2e4Tujqx6B6ARhN3E+M2vwhz/8Ycx7pyKpGxrgcY97XHvggQcWa+39lIsletrTnlYoDfTGKqus0u6www7lvOi3v/3tJdR/1ateVQYj5R/Geg8r9UB0/vQmm2wySu3ss88+Y9qJ1Q1tUveXwahP1l577fY3v/lNKRcvxOrut99+AymiroI5v9oBowbS4YcfvkRxx1Us8rOf/azdbLPNSiEGWa10rhNJNT5lMoq92AjXUSqOB+sWtNuI+S4j8Xa3u92ocuGKCFfjPeG8pqMD0xE4Hsr1oQ99qP3KV74yyq2FV/Ljs+WXX77wY/7eddddi8IZ0Tnp9aZpLBPLw02//OUvLweSEwO+tlSUCi+W++r+YmmdELvmmmu2xxxzTPmMZXbfIx7xiKIs3/zmN5d4by1dqwa2POlJT2q32GKLcortYr5zsGLVD2fejcRBL4yl0tkKe6c73akUGF5aY401CimJ8PRdKtDPAkbxkJcasmu5vIcgJ41ebqkUehqOuU1dKJeOYCE+//nPFwv5gQ98oNRFOdZZZ512r732KsSl9kHkvvjFLx4tx3SU5cbF7QNHsfave93rRr+jxMqxcOHC8vsud7nLqFLVFjz1cbwwzMylX3PNNcWF3/72ty/9w7W634BhdYMLB/VPrfB3vOMd28985jN59/iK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";

