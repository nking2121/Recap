import ExcelJS from "exceljs";

// Colors extracted directly from the official OEMS Excel file (Copy of 2023 PMDC SMC.xlsx)
const C = {
  sectionBg:    "FF757070",  // all section headers (grey)
  oemsHeaderBg: "FFAEABAB",  // OEMS / COMPLETED top sub-header row
  colHeaderBg:  "FFD0CECE",  // Total Min / Hours / Field/Clinical sub-header row
  skillRowBg:   "FFFEF2CB",  // skill data rows (light yellow)
  totalRowBg:   "FFFFFF00",  // TOTAL rows (bright yellow)
  alsRowBg:     "FFC00000",  // ALS Team Leads row (dark red)
  pediatricsBg: "FFF7CAAC",  // "Pediatrics" group label cell (peach-orange)
  ageRowBg:     "FFFBE4D5",  // individual age rows (light peach)
  pathoRowBg:   "FFE2EFD9",  // pathology rows (light green)
  darkRowBg:    "FF3A3838",  // dark decorative rows in success rate section
  white:        "FFFFFFFF",
  black:        "FF000000",
  titleBlue:    "FF4472C4",  // main title text color
  redText:      "FFFF0000",  // signature label text
  borderColor:  "FF000000",
};

const thin: ExcelJS.BorderStyle = "thin";

function border(style: ExcelJS.BorderStyle = thin): Partial<ExcelJS.Borders> {
  const s = { style, color: { argb: C.borderColor } };
  return { top: s, bottom: s, left: s, right: s };
}

function fill(argb: string): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb } };
}

function applyCell(
  ws: ExcelJS.Worksheet,
  row: number,
  col: number,
  value: ExcelJS.CellValue,
  opts: {
    bold?: boolean;
    italic?: boolean;
    size?: number;
    bg?: string;
    color?: string;
    align?: ExcelJS.Alignment["horizontal"];
    valign?: ExcelJS.Alignment["vertical"];
    wrap?: boolean;
    noBorder?: boolean;
    topBorderOnly?: boolean;
    bottomBorderOnly?: boolean;
  } = {}
) {
  const cell = ws.getCell(row, col);
  cell.value = value;
  cell.font = {
    name: "Calibri",
    size: opts.size ?? 9,
    bold: opts.bold,
    italic: opts.italic,
    color: { argb: opts.color ?? C.black },
  };
  if (opts.bg) cell.fill = fill(opts.bg);
  cell.alignment = {
    horizontal: opts.align ?? "left",
    vertical: opts.valign ?? "middle",
    wrapText: opts.wrap ?? false,
  };
  if (opts.noBorder) {
    cell.border = {};
  } else if (opts.topBorderOnly) {
    cell.border = { top: { style: thin, color: { argb: C.borderColor } } };
  } else if (opts.bottomBorderOnly) {
    cell.border = { bottom: { style: thin, color: { argb: C.borderColor } } };
  } else {
    cell.border = border(thin);
  }
}

function m(ws: ExcelJS.Worksheet, r1: number, c1: number, r2: number, c2: number) {
  ws.mergeCells(r1, c1, r2, c2);
}

function f(formula: string): ExcelJS.CellFormulaValue {
  return { formula } as any;
}

const n = (v: any) => (Number(v) || 0);

// ─────────────────────────────────────────────────────────────
// SHEET 1: Field-Clinical (matches reference "PMDC File Review")
// ─────────────────────────────────────────────────────────────
function buildSheet1(wb: ExcelJS.Workbook, student: any, p: any, cohort: any) {
  const ws = wb.addWorksheet("Field-Clinical");

  // 19 data columns at 6.71 each (matching reference file)
  for (let c = 1; c <= 19; c++) ws.getColumn(c).width = 6.71;

  // Default row heights to 14.25 (matching reference)
  for (let r = 1; r <= 85; r++) ws.getRow(r).height = 14.25;

  // ── TITLE SECTION ──
  // "Office of EMS and Trauma" - cols 6-18, rows 1-3 (black text, bold, size 28)
  m(ws, 1, 6, 3, 18);
  applyCell(ws, 1, 6, "Office of EMS and Trauma", {
    bold: true, size: 28, align: "center", valign: "middle", noBorder: true,
  });

  // "Advanced EMT & Paramedic File Review" - cols 6-18, rows 4-5 (blue text, bold, size 26)
  m(ws, 4, 6, 5, 18);
  applyCell(ws, 4, 6, "Advanced EMT & Paramedic File Review", {
    bold: true, size: 26, color: C.titleBlue, align: "center", valign: "middle", noBorder: true,
  });

  // ── STUDENT INFO (rows 7-12) ──
  const infoFields: [string, string][] = [
    ["Student Name:", student.name || student.username || ""],
    ["OEMS ID Number:", ""],
    ["OEMS Course Approval Number:", ""],
    ["Course Program Name:", cohort?.name ?? ""],
    ["Course Completion Date:", cohort?.endDate ?? ""],
    ["Course Coordinator/Program Director (Name/License #):", ""],
  ];
  let row = 7;
  for (const [label, val] of infoFields) {
    applyCell(ws, row, 9, label, { bold: false, size: 11, align: "right", noBorder: true });
    m(ws, row, 10, row, 18);
    applyCell(ws, row, 10, val, { size: 11, noBorder: true, bottomBorderOnly: true });
    row++;
  }

  // ── NSS NOTE (row 14) ──
  m(ws, 14, 1, 14, 19);
  applyCell(ws, 14, 1, "NSS = Not State Specified", { size: 11, align: "center", noBorder: true });

  // ── DATA SECTION HEADER BLOCK (rows 16-20) ──
  // Left section header: CLINICAL/FIELD HOURS (NON CAPSTONE) - rows 16-19, cols 1-6
  m(ws, 16, 1, 19, 6);
  applyCell(ws, 16, 1, "CLINICAL/FIELD HOURS (NON CAPSTONE)", {
    bold: true, bg: C.sectionBg, color: C.white, align: "center", valign: "middle", wrap: true,
  });
  applyCell(ws, 16, 7, "OEMS", { bold: true, bg: C.oemsHeaderBg, align: "center" });
  m(ws, 16, 8, 16, 9);
  applyCell(ws, 16, 8, "COMPLETED", { bold: true, bg: C.oemsHeaderBg, align: "center" });

  // Left col sub-headers: Total Min / Hours / Total (rows 17-20, cols 7/8/9)
  m(ws, 17, 7, 20, 7);
  applyCell(ws, 17, 7, "Total Min", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });
  m(ws, 17, 8, 20, 8);
  applyCell(ws, 17, 8, "Hours", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });
  m(ws, 17, 9, 20, 9);
  applyCell(ws, 17, 9, "Total", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });

  // Left category sub-label (row 20, cols 1-6)
  m(ws, 20, 1, 20, 6);
  applyCell(ws, 20, 1, "Clinical/Field Area", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle" });

  // Right section header: SKILLS COMPLETED - rows 16-19, cols 11-16
  m(ws, 16, 11, 19, 16);
  applyCell(ws, 16, 11, "SKILLS COMPLETED", {
    bold: true, bg: C.sectionBg, color: C.white, align: "center", valign: "middle", wrap: true,
  });
  applyCell(ws, 16, 17, "OEMS", { bold: true, bg: C.oemsHeaderBg, align: "center" });
  m(ws, 16, 18, 16, 19);
  applyCell(ws, 16, 18, "COMPLETED", { bold: true, bg: C.oemsHeaderBg, align: "center" });

  // Right col sub-headers: Total Min / Field/Clinical / Total (rows 17-20, cols 17/18/19)
  m(ws, 17, 17, 20, 17);
  applyCell(ws, 17, 17, "Total Min", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });
  m(ws, 17, 18, 20, 18);
  applyCell(ws, 17, 18, "Field/Clinical", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });
  m(ws, 17, 19, 20, 19);
  applyCell(ws, 17, 19, "Total", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });

  // Right category sub-label (row 20, cols 11-16)
  m(ws, 20, 11, 20, 16);
  applyCell(ws, 20, 11, "Skill", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle" });

  // ── LEFT: CLINICAL/FIELD HOURS (rows 21-25) ──
  const hourRows: [string, string | number, number, string][] = [
    ["Clinical: Other", "NSS", n(p.otherClinicalHours), "H21"],
    ["Field: Med. First Responder (1)", "NSS", n(p.otherHours), "H22"],
    ["Field: Ambulance", "NSS", n(p.fieldEMSHours), "H23"],
    ["Capstone Field Internship", 48, n(p.fieldInternshipHours), "H24"],
  ];
  row = 21;
  for (const [label, oems, val, hRef] of hourRows) {
    m(ws, row, 1, row, 6);
    applyCell(ws, row, 1, label, { align: "left", valign: "middle" });
    applyCell(ws, row, 7, oems, { align: "center", valign: "middle" });
    applyCell(ws, row, 8, val, { align: "center", valign: "middle" });
    applyCell(ws, row, 9, f(`SUM(${hRef})`), { align: "center", valign: "middle" });
    row++;
  }

  // TOTAL HRS row (row 25)
  m(ws, 25, 1, 25, 6);
  applyCell(ws, 25, 1, "TOTAL HRS (Clinical + Field)", { bold: true, bg: C.totalRowBg, align: "left" });
  applyCell(ws, 25, 7, 348, { bold: true, bg: C.totalRowBg, align: "center" });
  applyCell(ws, 25, 8, f("SUM(H21:H24)"), { bold: true, bg: C.totalRowBg, align: "center" });
  applyCell(ws, 25, 9, f("SUM(I21:I24)"), { bold: true, bg: C.totalRowBg, align: "center" });

  // Footnote (row 26)
  m(ws, 26, 1, 26, 7);
  applyCell(ws, 26, 1, "(1) Up to 96 hours may be performed on a MFR", { italic: true, size: 8, noBorder: true });

  // ── CAPSTONE SECTION HEADER (rows 27-31) ──
  m(ws, 27, 1, 30, 6);
  applyCell(ws, 27, 1, "CLINICAL FIELD INTERNSHIP (CAPSTONE)", {
    bold: true, bg: C.sectionBg, color: C.white, align: "center", valign: "middle", wrap: true,
  });
  applyCell(ws, 27, 7, "OEMS", { bold: true, bg: C.oemsHeaderBg, align: "center" });
  m(ws, 27, 8, 27, 9);
  applyCell(ws, 27, 8, "COMPLETED", { bold: true, bg: C.oemsHeaderBg, align: "center" });

  m(ws, 28, 7, 31, 7);
  applyCell(ws, 28, 7, "Total Min", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });
  m(ws, 28, 8, 31, 8);
  applyCell(ws, 28, 8, "Team Leads", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });
  m(ws, 28, 9, 31, 9);
  applyCell(ws, 28, 9, "Total", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });

  m(ws, 31, 1, 31, 6);
  applyCell(ws, 31, 1, "Requirements", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle" });

  // ALS Team Leads (row 32)
  m(ws, 32, 1, 32, 6);
  applyCell(ws, 32, 1, "ALS Team Leads during Capstone *", {
    bold: true, bg: C.alsRowBg, color: C.white, align: "left", valign: "middle",
  });
  applyCell(ws, 32, 7, 20, { bg: C.alsRowBg, align: "center" });
  applyCell(ws, 32, 8, n(p.successfullyLedALSCalls), { bold: true, bg: C.alsRowBg, color: C.white, align: "center" });
  applyCell(ws, 32, 9, f("SUM(H32)"), { bold: true, bg: C.alsRowBg, color: C.white, align: "center" });

  // Footnote (row 33)
  m(ws, 33, 1, 33, 7);
  applyCell(ws, 33, 1, "*Does not include refusals", { italic: true, size: 8, noBorder: true });

  // ── PATIENT ASSESSMENT BY AGE HEADER (rows 34-38) ──
  m(ws, 34, 1, 37, 6);
  applyCell(ws, 34, 1, "PATIENT ASSESSMENT BY AGE", {
    bold: true, bg: C.sectionBg, color: C.white, align: "center", valign: "middle", wrap: true,
  });
  applyCell(ws, 34, 7, "OEMS", { bold: true, bg: C.oemsHeaderBg, align: "center" });
  m(ws, 34, 8, 34, 9);
  applyCell(ws, 34, 8, "COMPLETED", { bold: true, bg: C.oemsHeaderBg, align: "center" });

  m(ws, 35, 7, 38, 7);
  applyCell(ws, 35, 7, "Total Min", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });
  m(ws, 35, 8, 38, 8);
  applyCell(ws, 35, 8, "FIeld/Clinical", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true }); // "FIeld" typo matches original
  m(ws, 35, 9, 38, 9);
  applyCell(ws, 35, 9, "Total", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });

  m(ws, 38, 1, 38, 6);
  applyCell(ws, 38, 1, "Age Group", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle" });

  // ── PEDIATRIC ROWS (39-44): col 1 = "Pediatrics" merged for all, cols 2-6 = age label ──
  m(ws, 39, 1, 45, 1);
  applyCell(ws, 39, 1, "Pediatrics", {
    italic: true, bold: true, bg: C.pediatricsBg, align: "center", valign: "middle",
  });

  const pedRows: [string, number, number, string][] = [
    ["Neonate (0-30 days)", 2, n(p.neonateContacts), "H39"],
    ["Infant (1month-1 year)", 2, n(p.infantContacts), "H40"],
    ["Toddler (1 to 2 years)", 2, n(p.toddlerContacts), "H41"],
    ["Preschool (3 to 5 years)", 2, 0, "H42"],
    ["School-Aged (6 to 12 years)", 2, n(p.schoolAgedContacts), "H43"],
    ["Adolescent (13 to 18 years)", 2, n(p.adolescentContacts), "H44"],
  ];
  row = 39;
  for (const [label, oems, val, hRef] of pedRows) {
    m(ws, row, 2, row, 6);
    applyCell(ws, row, 2, label, { bg: C.ageRowBg, align: "left", valign: "middle" });
    applyCell(ws, row, 7, oems, { align: "center", valign: "middle" });
    applyCell(ws, row, 8, val, { align: "center", valign: "middle" });
    applyCell(ws, row, 9, f(`SUM(${hRef})`), { align: "center", valign: "middle" });
    row++;
  }

  // TOTAL Pediatrics (row 45)
  m(ws, 45, 2, 45, 6);
  applyCell(ws, 45, 2, "TOTAL", { bold: true, bg: C.totalRowBg, align: "center" });
  applyCell(ws, 45, 7, 30, { bold: true, bg: C.totalRowBg, align: "center" });
  applyCell(ws, 45, 8, f("SUM(H39:H44)"), { bold: true, bg: C.totalRowBg, align: "center" });
  applyCell(ws, 45, 9, f("SUM(H45)"), { bold: true, bg: C.totalRowBg, align: "center" });

  // Adult rows (46-47)
  const adultRows: [string, number, number, string][] = [
    ["Adult (19-64 years)", 60, n(p.adultContacts), "H46"],
    ["Geriatric (65+ years)", 18, n(p.geriatricContacts), "H47"],
  ];
  row = 46;
  for (const [label, oems, val, hRef] of adultRows) {
    m(ws, row, 1, row, 6);
    applyCell(ws, row, 1, label, { bg: C.ageRowBg, align: "left", valign: "middle" });
    applyCell(ws, row, 7, oems, { align: "center", valign: "middle" });
    applyCell(ws, row, 8, val, { align: "center", valign: "middle" });
    applyCell(ws, row, 9, f(`SUM(${hRef})`), { align: "center", valign: "middle" });
    row++;
  }

  // TOTAL ASSESSMENTS (row 48)
  m(ws, 48, 1, 48, 6);
  applyCell(ws, 48, 1, "TOTAL ASSESSMENTS", { bold: true, bg: C.totalRowBg, align: "left" });
  applyCell(ws, 48, 7, 108, { bold: true, bg: C.totalRowBg, align: "center" });
  applyCell(ws, 48, 8, f("SUM(H45:H47)"), { bold: true, bg: C.totalRowBg, align: "center" });
  applyCell(ws, 48, 9, f("SUM(I45:I47)"), { bold: true, bg: C.totalRowBg, align: "center" });

  // ── PATIENT ASSESSMENT BY PATHOLOGY HEADER (rows 49-53) ──
  m(ws, 49, 1, 52, 6);
  applyCell(ws, 49, 1, "PATIENT ASSESSMENT BY PATHOLOGY", {
    bold: true, bg: C.sectionBg, color: C.white, align: "center", valign: "middle", wrap: true,
  });
  applyCell(ws, 49, 7, "OEMS", { bold: true, bg: C.oemsHeaderBg, align: "center" });
  m(ws, 49, 8, 49, 9);
  applyCell(ws, 49, 8, "COMPLETED", { bold: true, bg: C.oemsHeaderBg, align: "center" });

  m(ws, 50, 7, 53, 7);
  applyCell(ws, 50, 7, "Total Min", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });
  m(ws, 50, 8, 53, 8);
  applyCell(ws, 50, 8, "FIeld/Clinical", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });
  m(ws, 50, 9, 53, 9);
  applyCell(ws, 50, 9, "Total ", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });

  m(ws, 53, 1, 53, 6);
  applyCell(ws, 53, 1, "Pathology", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle" });

  // Pathology data rows (54-63) — light green bg
  const pathoRows: [string, string | number, number, string][] = [
    ["Cardiac Arrest ", "NSS", n(p.cardiacArrestContacts), "H54"],
    ["Cardiac Dysrhythmias", 6, n(p.cardiacDysrhythmiaContacts), "H55"],
    ["Cardiac Patho/Complaint ", 6, n(p.cardiacPathoContacts), "H56"],
    ["Distressed Neonate", "NSS", n(p.distressedNeonateContacts), "H57"],
    ["Medical Neuro Patho/Complaint", 6, n(p.neuroPathoContacts), "H58"],
    ["OB Delivery Normal/Abnormal", "NSS", n(p.obDeliveryContacts), "H59"],
    ["Other Medical Complaint", 6, n(p.otherMedicalContacts), "H60"],
    ["Psychiatric/Behavior", 6, n(p.psychiatricContacts), "H61"],
    ["Respiratory Patho/Complaint", 4, n(p.respiratoryPathoContacts), "H62"],
    ["Trauma", 9, n(p.traumaContacts), "H63"],
  ];
  row = 54;
  for (const [label, oems, val, hRef] of pathoRows) {
    m(ws, row, 1, row, 6);
    applyCell(ws, row, 1, label, { bg: C.pathoRowBg, align: "left", valign: "middle" });
    applyCell(ws, row, 7, oems, { align: "center", valign: "middle" });
    applyCell(ws, row, 8, val, { align: "center", valign: "middle" });
    applyCell(ws, row, 9, f(`SUM(${hRef})`), { align: "center", valign: "middle" });
    row++;
  }

  // ── RIGHT: SKILLS COMPLETED (rows 21-37) — 17 skills matching reference ──
  const skillRows: [string, string | number, number, string][] = [
    ["Defibrillation", "NSS", n(p.defibrillation), "R21"],
    ["Synchronized Cardioversion", "NSS", n(p.synchronizedCardioversion), "R22"],
    ["Transcutaneous Pacing", "NSS", n(p.transcutaneousPacing), "R23"],
    ["PPV with BVM", 5, n(p.ppvWithBVM), "R24"],
    ["Chest Compressions", "NSS", n(p.chestCompressions), "R25"],
    ["Endotracheal Intubation", 5, n(p.endotrachealIntubation), "R26"],
    ["Supraglottic Airway", "NSS", n(p.supraglotticAirway), "R27"],
    ["Endotracheal Suctioning", "NSS", n(p.endotrachealSuction), "R28"],
    ["FBAO removal with Magill Forceps", "NSS", n(p.fbaoRemovalMcGillForceps), "R29"],
    ["Cricothyrotomy", "NSS", n(p.cricothyrotomy), "R30"],
    ["Needle Decompression", "NSS", n(p.needleDecompression), "R31"],
    ["IV Access (2)", 25, n(p.ivAccess), "R32"],
    ["IO Access", "NSS", n(p.ioAccess), "R33"],
    ["IV Bolus Medication (3)", 10, n(p.ivBolusMedication), "R34"],
    ["IV Infusion Medication", "NSS", n(p.ivInfusionMedication), "R35"],
    ["IM Injection", 2, n(p.imInjection), "R36"],
    ["GEMSIS Elite PCRs (Capstones)", 20, n(p.gemsisPCRs ?? 0), "R37"],
  ];
  row = 21;
  for (const [label, oems, val, rRef] of skillRows) {
    m(ws, row, 11, row, 16);
    applyCell(ws, row, 11, label, { bg: C.skillRowBg, align: "left", valign: "middle" });
    applyCell(ws, row, 17, oems, { align: "center", valign: "middle" });
    applyCell(ws, row, 18, val, { align: "center", valign: "middle" });
    applyCell(ws, row, 19, f(`SUM(${rRef})`), { align: "center", valign: "middle" });
    row++;
  }

  // ── RIGHT FOOTNOTES (rows 38-41) ──
  m(ws, 38, 11, 39, 19);
  applyCell(ws, 38, 11,
    "(2) IV access skills must be on live patients and are deemed successful if you are able to push fluids and secure without infiltration.  ",
    { italic: true, size: 7, wrap: true, noBorder: true });
  ws.getRow(38).height = 15;
  ws.getRow(39).height = 15;

  m(ws, 40, 11, 41, 19);
  applyCell(ws, 40, 11,
    "(3) Medication administration does not include crystalloid solutions or oxygen and must be within PMDC Scope of Practice.",
    { italic: true, size: 7, wrap: true, noBorder: true });
  ws.getRow(40).height = 15;
  ws.getRow(41).height = 15;

  // ── SUCCESS RATE OF SKILLS (rows 42-49) ──
  m(ws, 42, 11, 45, 15);
  applyCell(ws, 42, 11, "SUCCESS RATE OF SKILLS", {
    bold: true, bg: C.sectionBg, color: C.white, align: "center", valign: "middle", wrap: true,
  });
  applyCell(ws, 42, 16, "OEMS", { bold: true, bg: C.oemsHeaderBg, align: "center" });
  m(ws, 42, 17, 42, 19);
  applyCell(ws, 42, 17, "COMPLETED", { bold: true, bg: C.oemsHeaderBg, align: "center" });

  m(ws, 43, 16, 46, 16);
  applyCell(ws, 43, 16, "Total Attempts", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });
  m(ws, 43, 17, 46, 17);
  applyCell(ws, 43, 17, "Successful", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });
  m(ws, 43, 18, 46, 18);
  applyCell(ws, 43, 18, "Unsuccessful", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });
  m(ws, 43, 19, 46, 19);
  applyCell(ws, 43, 19, "Success %", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle", wrap: true });

  m(ws, 46, 11, 46, 15);
  applyCell(ws, 46, 11, "Skill", { bold: true, bg: C.colHeaderBg, align: "center", valign: "middle" });

  // Success rate data (rows 47-49)
  const ivTotal = n(p.ivAccess);
  const ivBolTotal = n(p.ivBolusMedication);
  const intubTotal = n(p.endotrachealIntubation);
  const successData: [string, number][] = [
    ["IV Access", ivTotal],
    ["IV Bolus Medication", ivBolTotal],
    ["Endotracheal Intubation", intubTotal],
  ];
  row = 47;
  for (const [label, total] of successData) {
    m(ws, row, 11, row, 15);
    applyCell(ws, row, 11, label, { bg: C.skillRowBg, align: "left", valign: "middle" });
    applyCell(ws, row, 16, total, { align: "center", valign: "middle" });
    applyCell(ws, row, 17, total, { align: "center", valign: "middle" });
    applyCell(ws, row, 18, 0, { align: "center", valign: "middle" });
    applyCell(ws, row, 19, total > 0 ? "100%" : "N/A", { align: "center", valign: "middle" });
    row++;
  }

  // ── DARK DECORATIVE ROWS (rows 50-57) ──
  m(ws, 50, 11, 50, 13);
  applyCell(ws, 50, 11, "IV Access", { bg: C.darkRowBg, color: C.white, align: "center", valign: "middle" });
  m(ws, 50, 14, 50, 16);
  applyCell(ws, 50, 14, "IV Bolus ", { bg: C.darkRowBg, color: C.white, align: "center", valign: "middle" });
  m(ws, 50, 17, 50, 19);
  applyCell(ws, 50, 17, "Intubation ", { bg: C.darkRowBg, color: C.white, align: "center", valign: "middle" });
  for (let darkRow = 51; darkRow <= 57; darkRow++) {
    for (let darkCol = 11; darkCol <= 19; darkCol++) {
      ws.getCell(darkRow, darkCol).fill = fill(C.darkRowBg);
    }
  }

  // ── "ONE COPY" NOTE (rows 58-64, right side) ──
  m(ws, 58, 11, 64, 19);
  applyCell(ws, 58, 11,
    "One copy of this document should be retained in the student's file at the program location, one copy should be provided to the student, and one copy should be submitted to OEMS with the application for certification.",
    { size: 8, wrap: true, noBorder: true });

  // ── SIGNATURE BLOCK ──
  // Attestation text (rows 65-70)
  ws.getRow(65).height = 15;
  ws.getRow(67).height = 15.75;
  ws.getRow(68).height = 15.75;
  ws.getRow(69).height = 15.75;
  ws.getRow(70).height = 15.75;

  m(ws, 65, 1, 70, 9);
  applyCell(ws, 65, 1,
    "As the student named above, I hereby attest that I have completed the above hours, skills, and patient assessments during the lab/field/clinical portion of the PMDC program, all numbers listed above may be verified in a lab/field/clinical portfolio available at the stated program location.",
    { size: 8, wrap: true, noBorder: true });

  m(ws, 65, 11, 70, 19);
  applyCell(ws, 65, 11,
    "As the course coordinator/program director named above, I hereby attest that this student has completed the above hours, skills, and patient assessments.",
    { size: 8, wrap: true, noBorder: true });

  // Row 71: blank sig line with bottom borders (the actual signature line)
  ws.getRow(71).height = 15.75;
  for (let c = 1; c <= 9; c++) {
    ws.getCell(71, c).border = { bottom: { style: thin, color: { argb: C.borderColor } } };
  }
  for (let c = 11; c <= 19; c++) {
    ws.getCell(71, c).border = { bottom: { style: thin, color: { argb: C.borderColor } } };
  }

  // Row 72: First set of sig labels (Student Name printed, Coordinator Name printed)
  ws.getRow(72).height = 15.75;
  m(ws, 72, 1, 72, 9);
  applyCell(ws, 72, 1, "Student Name (printed)", {
    size: 10, color: C.redText, align: "center", topBorderOnly: true,
  });
  m(ws, 72, 11, 72, 19);
  applyCell(ws, 72, 11, "Course Coordinator/Program Director Name (printed)", {
    size: 10, color: C.redText, align: "center", topBorderOnly: true,
  });

  // Row 73: empty spacer
  ws.getRow(73).height = 14.25;

  // Row 74: Second set of sig labels (Student Signature, Date, Coordinator Signature, Date)
  ws.getRow(74).height = 14.25;
  m(ws, 74, 1, 74, 7);
  applyCell(ws, 74, 1, "Student Signature", {
    size: 10, color: C.redText, align: "center", topBorderOnly: true,
  });
  m(ws, 74, 8, 74, 9);
  applyCell(ws, 74, 8, "Date Signed", {
    size: 10, color: C.redText, align: "center", topBorderOnly: true,
  });
  m(ws, 74, 11, 74, 17);
  applyCell(ws, 74, 11, "Course Coordinator/Program Director Signature", {
    size: 10, color: C.redText, align: "center", topBorderOnly: true,
  });
  m(ws, 74, 18, 74, 19);
  applyCell(ws, 74, 18, "Date Signed", {
    size: 10, color: C.redText, align: "center", topBorderOnly: true,
  });

  ws.pageSetup.paperSize = 9; // A4
  ws.pageSetup.orientation = "landscape";
  ws.pageSetup.fitToPage = true;
  ws.pageSetup.fitToWidth = 1;
  ws.pageSetup.fitToHeight = 0;
}

// ─────────────────────────────────────────────────────────────
// SHEET 2: Lab Skills
// ─────────────────────────────────────────────────────────────
function buildSheet2(wb: ExcelJS.Workbook, student: any, p: any) {
  const ws = wb.addWorksheet("Lab Skills");

  ws.getColumn(1).width = 40;
  ws.getColumn(2).width = 9;
  ws.getColumn(3).width = 9;
  ws.getColumn(4).width = 2;
  ws.getColumn(5).width = 30;
  ws.getColumn(6).width = 9;
  ws.getColumn(7).width = 9;

  for (let r = 1; r <= 80; r++) ws.getRow(r).height = 14;

  let r = 1;

  m(ws, r, 1, r, 7);
  applyCell(ws, r, 1, "Office of EMS and Trauma", {
    bold: true, size: 11, align: "center", noBorder: true,
  });
  r++;

  m(ws, r, 1, r, 7);
  applyCell(ws, r, 1, "Advanced EMT & Paramedic Lab Skills", {
    bold: true, size: 16, color: C.titleBlue, align: "center", noBorder: true,
  });
  ws.getRow(r).height = 24;
  r++;

  const infoRows: [string, string][] = [
    ["Student Name:", student.name || student.username || ""],
    ["OEMS ID Number:", ""],
    ["Course Coordinator/Program Director (Name/License #):", ""],
  ];
  for (const [label, val] of infoRows) {
    m(ws, r, 1, r, 2);
    applyCell(ws, r, 1, label, { bold: true, align: "right", noBorder: true });
    m(ws, r, 3, r, 7);
    applyCell(ws, r, 3, val, { noBorder: true, bottomBorderOnly: true });
    r++;
  }
  r++;

  const leftStart = r;

  // ── LEFT: Required Lab Skills ──
  m(ws, r, 1, r, 3);
  applyCell(ws, r, 1, "Required Lab Skills", {
    bold: true, bg: C.sectionBg, color: C.white, align: "center",
  });
  ws.getRow(r).height = 20;
  r++;

  applyCell(ws, r, 1, "Skill", { bold: true, bg: C.colHeaderBg, align: "center" });
  applyCell(ws, r, 2, "OEMS\nInstructor Review Min", { bold: true, bg: C.colHeaderBg, align: "center", wrap: true });
  applyCell(ws, r, 3, "Instructor\nReview", { bold: true, bg: C.colHeaderBg, align: "center", wrap: true });
  ws.getRow(r).height = 26;
  r++;

  m(ws, r, 1, r, 3);
  applyCell(ws, r, 1, "i.e. Handwashing  2", { italic: true, bg: C.ageRowBg, size: 8 });
  r++;

  m(ws, r, 1, r, 3);
  applyCell(ws, r, 1, "Isolated Skills", { italic: true, bold: true, bg: C.colHeaderBg, align: "center" });
  r++;

  const labSkillRows: [string, number, number][] = [
    ["Establishing Intravenous Access", 4, n(p.establishingIntravenousAccess)],
    ["Administering IV Infusion Medication", 2, n(p.administeringIVInfusionMedication)],
    ["Administering IV Bolus Medication", 2, n(p.administeringIVBolusMedication)],
    ["Administering IM Injection", 3, n(p.administeringIMInjection)],
    ["Establishing Intraosseous Access", 4, n(p.establishingIntraosseousAccess)],
    ["Performing PPV with BVM", 2, n(p.performingPPVWithBVM)],
    ["Performing Oral Endotracheal Suctioning", 3, n(p.performingOralEndotrachealSuctioning)],
    ["Performing FBAO removal using Magill Forceps", 2, n(p.performingFBAORemovalMagillForceps)],
    ["Performing Cricothyrotomy", 2, n(p.performingCricothyrotomy)],
    ["Inserting Supraglottic Airway", 3, n(p.insertingSupraglotticAirway)],
    ["Performing Needle Decompression of the Chest", 2, n(p.performingNeedleDecompressionChest)],
    ["Performing Synchronized Cardioversion", 2, n(p.performingSynchronizedCardioversion)],
    ["Performing Defibrillation", 2, n(p.performingDefibrillation)],
    ["Performing Transcutaneous Pacing", 2, n(p.performingTranscutaneousPacing)],
    ["Performing Chest Compressions", 2, n(p.performingChestCompressions)],
    ["End-tidal CO2 Waveform Capnography", 2, n(p.endTidalCO2WaveformCapnography)],
    ["Setting up an IV Fluid Administration Set and Drip Rate", 2, n(p.settingUpIVFluidAdministrationSet)],
    ["Assembling Preloads", 2, n(p.assemblingPreloads)],
    ["Draw from an Ampule or Vial", 2, n(p.drawFromAmpuleOrVial)],
    ["Administering Intranasal Medication", 2, n(p.administeringIntranasalMedication)],
    ["Administering SQ Injections", 2, n(p.administeringSQInjections)],
  ];
  for (const [label, oems, completed] of labSkillRows) {
    applyCell(ws, r, 1, label);
    applyCell(ws, r, 2, oems, { align: "center" });
    applyCell(ws, r, 3, completed, { align: "center" });
    r++;
  }

  // ── RIGHT: Simulations ──
  let rr = leftStart;

  m(ws, rr, 5, rr, 7);
  applyCell(ws, rr, 5, "Required Simulations", {
    bold: true, bg: C.sectionBg, color: C.white, align: "center",
  });
  ws.getRow(rr).height = 20;
  rr++;

  applyCell(ws, rr, 5, "Simulation", { bold: true, bg: C.colHeaderBg, align: "center" });
  applyCell(ws, rr, 6, "OEMS\nInstructor Review Min", { bold: true, bg: C.colHeaderBg, align: "center", wrap: true });
  applyCell(ws, rr, 7, "Instructor\nReview", { bold: true, bg: C.colHeaderBg, align: "center", wrap: true });
  ws.getRow(rr).height = 26;
  rr++;

  m(ws, rr, 5, rr, 7);
  applyCell(ws, rr, 5, "Simulations", { italic: true, bold: true, bg: C.colHeaderBg, align: "center" });
  rr++;

  const simRows: [string, number][] = [
    ["Trauma Simulation (Peds)", n(p.traumaSimulationPeds)],
    ["Trauma Simulation (Adult)", n(p.traumaSimulationAdult)],
    ["Psychiatric Simulation", n(p.psychiatricSimulation)],
    ["Complicated OB Delivery-Prolapsed Cord", n(p.complicatedOBDeliveryProlapsedCord)],
    ["Complicated OB Delivery-Breech Delivery", n(p.complicatedOBDeliveryBreechDelivery)],
    ["Distressed Neonate Simulation", n(p.distressedNeonateSimulation)],
    ["Cardiac Complaint Simulation", n(p.cardiacComplaintSimulation)],
    ["Cardiac Arrest Simulation", n(p.cardiacArrestSimulation)],
    ["Stroke Simulation (Geriatric)", n(p.strokeSimulationGeriatric)],
    ["Respiratory Simulation (Peds)", n(p.respiratorySimulationPeds)],
    ["Respiratory Simulation (Geriatric)", n(p.respiratorySimulationGeriatric)],
    ["Sepsis Simulation (Geriatric)", n(p.sepsisSimulationGeriatric)],
    ["Behavioral Simulation", n(p.behavioralSimulation)],
    ["Uncomplicated OB Delivery", n(p.uncomplicatedOBDelivery)],
    ["Cardiac Dysrhythmia Simulation", n(p.cardiacDysrhythmiaSimulation)],
    ["Neurological Simulation", n(p.neurologicalSimulation)],
    ["Respiratory Simulation", n(p.respiratorySimulation)],
    ["Other Medical Simulation", n(p.otherMedicalSimulation)],
  ];
  for (const [label, completed] of simRows) {
    applyCell(ws, rr, 5, label);
    applyCell(ws, rr, 6, 1, { align: "center" });
    applyCell(ws, rr, 7, completed, { align: "center" });
    rr++;
  }

  // ── ADDITIONAL REQUIREMENTS ──
  const addReqStart = Math.max(r, rr) + 2;
  let ar = addReqStart;

  m(ws, ar, 1, ar, 7);
  applyCell(ws, ar, 1, "Additional Requirements", {
    bold: true, bg: C.sectionBg, color: C.white, align: "center",
  });
  ws.getRow(ar).height = 18;
  ar++;

  applyCell(ws, ar, 1, "Skill / Pathology", { bold: true, bg: C.colHeaderBg, align: "center", wrap: true });
  applyCell(ws, ar, 2, "Combined\nMinimums", { bold: true, bg: C.colHeaderBg, align: "center", wrap: true });
  applyCell(ws, ar, 3, "Field\nExperience", { bold: true, bg: C.colHeaderBg, align: "center", wrap: true });
  applyCell(ws, ar, 4, "", { bold: true, bg: C.colHeaderBg, align: "center" });
  applyCell(ws, ar, 5, "Simulations", { bold: true, bg: C.colHeaderBg, align: "center", wrap: true });
  applyCell(ws, ar, 6, "", { bold: true, bg: C.colHeaderBg, align: "center" });
  applyCell(ws, ar, 7, "Combined\nTotal", { bold: true, bg: C.colHeaderBg, align: "center", wrap: true });
  ws.getRow(ar).height = 26;
  ar++;

  m(ws, ar, 1, ar, 7);
  applyCell(ws, ar, 1, "Pathology", { italic: true, bg: C.ageRowBg, size: 8 });
  ar++;

  const pathoAddRows: [string, number, number, number, number][] = [
    ["Cardiac Arrest", 4, n(p.cardiacArrestContacts), n(p.cardiacArrestSimulation),
      n(p.cardiacArrestContacts) + n(p.cardiacArrestSimulation)],
    ["Distressed Neonate", 4, n(p.distressedNeonateContacts), n(p.distressedNeonateSimulation),
      n(p.distressedNeonateContacts) + n(p.distressedNeonateSimulation)],
    ["OB Delivery Normal/Abnormal", 4, n(p.obDeliveryContacts),
      n(p.uncomplicatedOBDelivery) + n(p.complicatedOBDeliveryProlapsedCord) + n(p.complicatedOBDeliveryBreechDelivery),
      n(p.obDeliveryContacts) + n(p.uncomplicatedOBDelivery) + n(p.complicatedOBDeliveryProlapsedCord) + n(p.complicatedOBDeliveryBreechDelivery)],
  ];
  for (const [label, min, field, sims, total] of pathoAddRows) {
    applyCell(ws, ar, 1, label);
    applyCell(ws, ar, 2, min, { align: "center" });
    applyCell(ws, ar, 3, field, { align: "center" });
    applyCell(ws, ar, 4, "", { align: "center" });
    applyCell(ws, ar, 5, sims, { align: "center" });
    applyCell(ws, ar, 6, "", { align: "center" });
    applyCell(ws, ar, 7, total, { align: "center" });
    ar++;
  }

  m(ws, ar, 1, ar, 7);
  applyCell(ws, ar, 1, "Skills", { italic: true, bg: C.ageRowBg, size: 8 });
  ar++;

  const skillAddRows: [string, number, number, number, number][] = [
    ["Defibrillation", 4, n(p.defibrillation), n(p.performingDefibrillation),
      n(p.defibrillation) + n(p.performingDefibrillation)],
    ["Synchronized Cardioversion", 2, n(p.synchronizedCardioversion), n(p.performingSynchronizedCardioversion),
      n(p.synchronizedCardioversion) + n(p.performingSynchronizedCardioversion)],
    ["Transcutaneous Pacing", 2, n(p.transcutaneousPacing), n(p.performingTranscutaneousPacing),
      n(p.transcutaneousPacing) + n(p.performingTranscutaneousPacing)],
    ["Performing PPV with BVM", 12, n(p.ppvWithBVM), n(p.performingPPVWithBVM),
      n(p.ppvWithBVM) + n(p.performingPPVWithBVM)],
    ["Performing Chest Compressions", 4, n(p.chestCompressions), n(p.performingChestCompressions),
      n(p.chestCompressions) + n(p.performingChestCompressions)],
    ["Endotracheal Intubation", 10, n(p.endotrachealIntubation), n(p.performingOralEndotrachealSuctioning),
      n(p.endotrachealIntubation) + n(p.performingOralEndotrachealSuctioning)],
    ["Supraglottic Airway", 12, n(p.supraglotticAirway), n(p.insertingSupraglotticAirway),
      n(p.supraglotticAirway) + n(p.insertingSupraglotticAirway)],
    ["Performing Endotracheal Suctioning", 4, n(p.endotrachealSuction), n(p.performingOralEndotrachealSuctioning),
      n(p.endotrachealSuction) + n(p.performingOralEndotrachealSuctioning)],
    ["FBAO removal with Magill Forceps", 2, n(p.fbaoRemovalMcGillForceps), n(p.performingFBAORemovalMagillForceps),
      n(p.fbaoRemovalMcGillForceps) + n(p.performingFBAORemovalMagillForceps)],
    ["Cricothyrotomy", 2, n(p.cricothyrotomy), n(p.performingCricothyrotomy),
      n(p.cricothyrotomy) + n(p.performingCricothyrotomy)],
    ["Needle Decompression", 2, n(p.needleDecompression), n(p.performingNeedleDecompressionChest),
      n(p.needleDecompression) + n(p.performingNeedleDecompressionChest)],
    ["Establishing IO Access", 4, n(p.ioAccess), n(p.establishingIntraosseousAccess),
      n(p.ioAccess) + n(p.establishingIntraosseousAccess)],
    ["IV Infusion Medication", 4, n(p.ivInfusionMedication), n(p.administeringIVInfusionMedication),
      n(p.ivInfusionMedication) + n(p.administeringIVInfusionMedication)],
    ["IM Injection", 4, n(p.imInjection), n(p.administeringIMInjection),
      n(p.imInjection) + n(p.administeringIMInjection)],
    ["Intranasal Medication", 4, n(p.intranasalMedication), n(p.administeringIntranasalMedication),
      n(p.intranasalMedication) + n(p.administeringIntranasalMedication)],
    ["Intraosseous Medication", 4, n(p.intraosseousMedication), 0, n(p.intraosseousMedication)],
    ["Other Med. Administration (PO/SL/TD/Etc.)", 4, n(p.otherMedicationAdmin), 0, n(p.otherMedicationAdmin)],
    ["Venous Blood Sampling (Labs)", 4, n(p.venousBloodSamplingLabs), 0, n(p.venousBloodSamplingLabs)],
    ["End-tidal CO2 Monitoring & Interpretation of Waveform Capnography", 4, n(p.waveformCapnography),
      n(p.endTidalCO2WaveformCapnography), n(p.waveformCapnography) + n(p.endTidalCO2WaveformCapnography)],
  ];
  for (const [label, min, field, sims, total] of skillAddRows) {
    applyCell(ws, ar, 1, label);
    applyCell(ws, ar, 2, min, { align: "center" });
    applyCell(ws, ar, 3, field, { align: "center" });
    applyCell(ws, ar, 4, "", { align: "center" });
    applyCell(ws, ar, 5, sims, { align: "center" });
    applyCell(ws, ar, 6, "", { align: "center" });
    applyCell(ws, ar, 7, total, { align: "center" });
    ar++;
  }

  ws.pageSetup.paperSize = 9;
  ws.pageSetup.orientation = "portrait";
  ws.pageSetup.fitToPage = true;
  ws.pageSetup.fitToWidth = 1;
  ws.pageSetup.fitToHeight = 0;
}

// ─────────────────────────────────────────────────────────────
// SHEET 3: EMT Lab Skills
// ─────────────────────────────────────────────────────────────
function buildSheet3(wb: ExcelJS.Workbook, student: any) {
  const ws = wb.addWorksheet("EMT Lab Skills");
  ws.getColumn(1).width = 55;
  ws.getColumn(2).width = 20;

  for (let r = 1; r <= 60; r++) ws.getRow(r).height = 14;

  let r = 1;
  m(ws, r, 1, r, 2);
  applyCell(ws, r, 1, "Office of EMS and Trauma", { bold: true, size: 11, align: "center", noBorder: true });
  ws.getRow(r).height = 18;
  r++;

  m(ws, r, 1, r, 2);
  applyCell(ws, r, 1, "EMT Lab Skills", { bold: true, size: 16, color: C.titleBlue, align: "center", noBorder: true });
  ws.getRow(r).height = 24;
  r++;

  for (const [label, val] of [
    ["Student Name:", student.name || student.username],
    ["OEMS ID Number:", ""],
    ["Course Coordinator/Program Director (Name/License #):", ""],
  ] as [string, string][]) {
    applyCell(ws, r, 1, label, { bold: true, noBorder: true });
    applyCell(ws, r, 2, val, { noBorder: true, bottomBorderOnly: true });
    r++;
  }
  r++;

  m(ws, r, 1, r, 2);
  applyCell(ws, r, 1,
    "The following skills are required psychomotor skills taught during an EMT course. These skills must be verified through documentation of a prior EMT course or witnessed by the Course Coordinator/Program Director to ensure reasonable evidence of competency",
    { size: 8, wrap: true, bold: true, noBorder: true });
  ws.getRow(r).height = 40;
  r++;

  m(ws, r, 1, r, 2);
  applyCell(ws, r, 1, "*EMT Certification cannot be used as reasonable documentation of the following skills.",
    { italic: true, size: 8, color: C.redText, noBorder: true });
  r++;
  r++;

  applyCell(ws, r, 1, "EMT Lab Skills", {
    bold: true, bg: C.sectionBg, color: C.white, align: "center",
  });
  applyCell(ws, r, 2, "Evidence", { bold: true, bg: C.colHeaderBg, align: "center" });
  ws.getRow(r).height = 40;
  r++;

  const emtSkills = [
    "Lifting and Transferring a Patient to a Stretcher",
    "Inserting an OPA", "Inserting a NPA", "Performing Oral Suctioning", "Performing FBAO: Adult",
    "Administering Oxygen by Nasal Cannula", "Administering Oxygen by Non-Rebreather",
    "Ventilating an Adult Patient with a BVM", "Application of Automatic Transport Ventilator",
    "Application of CPAP", "Cardiac Monitoring: 12-lead ECG Acquisition and Transmission",
    "Performing a Comprehensive Physical Assessment (Vitals, SPO2, Glucose)",
    "Medication Administration (Aerosol/Nebulized, Inhaled, IM, IN, SL, Oral)",
    "Performing CPR: Adult", "Mechanical CPR Device", "Defibrillation: Automated or Semi-Automated",
    "Mechanical Patient Restraint", "Performing Complicated/Uncomplicated Delivery",
    "Ventilating a Pediatric Patient with a BVM", "Ventilating a Neonate Patient with a BVM",
    "Performing CPR: Pediatric", "Performing CPR: Neonate", "Performing FBAO: Infant",
    "Pediatric Restraint Device for Stretcher", "Applying a Cervical Collar & LSB",
    "Performing Spinal Motion Restriction", "Hemorrhage Control and Shock Management",
    "Dressing and Bandaging a Soft Tissue Injury", "Packing a Bleeding Wound",
    "Applying an Occlusive Dressing to an Open Wound to the Thorax",
    "Stabilizing an Impaled Object", "Eye Irrigation",
    "Splinting a Suspected Long Bone Injury", "Splinting a Suspected Joint Injury",
    "Application of a Traction Splint",
  ];

  for (const skill of emtSkills) {
    const rowColor = emtSkills.indexOf(skill) % 2 === 0 ? "FFDCE6F1" : C.white;
    applyCell(ws, r, 1, skill, { bg: rowColor });
    applyCell(ws, r, 2, "", { bg: C.white });
    r++;
  }

  m(ws, r, 1, r, 2);
  applyCell(ws, r, 1, "*Must document reasonable evidence of motor skill competency.",
    { italic: true, size: 7, color: C.redText, noBorder: true });
  r += 2;

  m(ws, r, 1, r + 2, 1);
  applyCell(ws, r, 1,
    "As the student named above, I hereby attest that I have completed the above skills and patient assessments during the lab portion of the EMT program.",
    { size: 8, wrap: true, noBorder: true });
  ws.getRow(r).height = 50;

  m(ws, r, 2, r + 2, 2);
  applyCell(ws, r, 2,
    "As the course coordinator/program director named above, I hereby attest that this student has completed the above skills.",
    { size: 8, wrap: true, noBorder: true });
  r += 4;

  applyCell(ws, r, 1, "Student Name (printed)", {
    size: 7, align: "center", color: "FF808080", topBorderOnly: true,
  });
  applyCell(ws, r, 2, "Course Coordinator/Program Director Name (printed)", {
    size: 7, align: "center", color: "FF808080", topBorderOnly: true,
  });

  ws.pageSetup.paperSize = 9;
  ws.pageSetup.orientation = "portrait";
  ws.pageSetup.fitToPage = true;
  ws.pageSetup.fitToWidth = 1;
  ws.pageSetup.fitToHeight = 0;
}

export async function generateStateFileReview(
  students: any[],
  cohort: any,
  getProgress: (studentId: string, cohortId: string) => Promise<any>
): Promise<Buffer> {
  const results: Buffer[] = [];

  for (const student of students) {
    let p: any = {};
    try { p = (await getProgress(student.id, cohort?.id ?? "")) ?? {}; } catch (_) {}

    const wb = new ExcelJS.Workbook();
    wb.creator = "RECAP EMS";
    wb.created = new Date();

    buildSheet1(wb, student, p, cohort);
    buildSheet2(wb, student, p);
    buildSheet3(wb, student);

    const buf = await wb.xlsx.writeBuffer();
    results.push(Buffer.from(buf));
  }

  if (results.length === 1) return results[0];

  // Multiple students: combine into a single workbook
  const combined = new ExcelJS.Workbook();
  combined.creator = "RECAP EMS";
  for (let i = 0; i < students.length; i++) {
    const studentWb = new ExcelJS.Workbook();
    await studentWb.xlsx.load(results[i]);
    for (const sheet of studentWb.worksheets) {
      const name = `${students[i].name?.split(" ")[0] ?? students[i].username} - ${sheet.name}`
        .replace(/[*?:\\/\[\]]/g, "-").slice(0, 31);
      const newWs = combined.addWorksheet(name);
      sheet.eachRow((row, rowNum) => {
        const newRow = newWs.getRow(rowNum);
        row.eachCell({ includeEmpty: true }, (cell, colNum) => {
          const newCell = newRow.getCell(colNum);
          newCell.value = cell.value;
          newCell.style = { ...cell.style };
        });
        newRow.height = row.height;
      });
      for (let c = 1; c <= 20; c++) {
        newWs.getColumn(c).width = sheet.getColumn(c).width || 10;
      }
    }
  }
  const buf = await combined.xlsx.writeBuffer();
  return Buffer.from(buf);
}
