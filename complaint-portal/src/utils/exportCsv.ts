// Stops spreadsheet apps from running cell text that starts like a formula
const sanitize = (value: string) => (/^[=+\-@\t\r]/.test(value) ? `'${value}` : value);

const escapeCell = (value: string | number) => {
  const text = typeof value === "number" ? String(value) : sanitize(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  // The BOM makes Excel read the file as UTF-8
  const csv = "\uFEFF" + rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
