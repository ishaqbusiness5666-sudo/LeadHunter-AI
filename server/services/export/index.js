import { Parser } from 'json2csv';
import ExcelJS from 'exceljs';

export const EXPORTABLE_FIELDS = [
  ['businessName', 'Business Name'],
  ['category', 'Category'],
  ['phone', 'Phone'],
  ['email', 'Email'],
  ['website', 'Website'],
  ['address', 'Address'],
  ['city', 'City'],
  ['country', 'Country'],
  ['websiteStatus', 'Website Status'],
  ['websiteScore', 'Website Score'],
  ['opportunityScore', 'Opportunity Score'],
  ['leadStatus', 'Lead Status'],
  ['source', 'Source'],
  ['sourceUrl', 'Source URL'],
  ['sourceProvider', 'Source Provider'],
  ['collectedAt', 'Collected At'],
  ['notes', 'Notes'],
  ['createdAt', 'Created At'],
  ['updatedAt', 'Updated At'],
];

const FIELD_MAP = new Map(EXPORTABLE_FIELDS);

export const resolveFields = (requested) => {
  if (!requested) return EXPORTABLE_FIELDS.map(([key]) => key);
  const list = String(requested)
    .split(',')
    .map((f) => f.trim())
    .filter((f) => FIELD_MAP.has(f));
  return list.length ? list : EXPORTABLE_FIELDS.map(([key]) => key);
};

const serialise = (leads, fields) =>
  leads.map((lead) =>
    fields.reduce((row, key) => {
      let value = lead[key];
      if (value instanceof Date) value = value.toISOString();
      row[FIELD_MAP.get(key)] = value ?? '';
      return row;
    }, {})
  );

export const toCSV = (leads, fields) => {
  const parser = new Parser({ fields: fields.map((f) => FIELD_MAP.get(f)) });
  return parser.parse(serialise(leads, fields));
};

export const toJSON = (leads, fields) => {
  const rows = serialise(leads, fields);
  return JSON.stringify(
    { exportedAt: new Date().toISOString(), count: rows.length, records: rows },
    null,
    2
  );
};

export const toExcel = async (leads, fields) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'LeadHunter AI';
  workbook.created = new Date();
  const sheet = workbook.addWorksheet('Leads', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  sheet.columns = fields.map((key) => ({
    header: FIELD_MAP.get(key),
    key,
    width: Math.max(FIELD_MAP.get(key).length + 4, 18),
  }));

  serialise(leads, fields).forEach((row) => sheet.addRow(row));

  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF111827' } };
  header.alignment = { vertical: 'middle' };
  header.height = 22;

  sheet.eachRow((row, index) => {
    if (index > 1) {
      row.alignment = { vertical: 'top', wrapText: false };
      if (index % 2 === 0) {
        row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
      }
    }
  });

  return workbook.xlsx.writeBuffer();
};

export default { toCSV, toJSON, toExcel, resolveFields, EXPORTABLE_FIELDS };
