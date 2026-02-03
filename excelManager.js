const xlsx = require('xlsx');
const fs = require('fs');
const path = require('path');
const FILE = path.resolve(__dirname, 'Events_Data.xlsx');

function saveToExcel(data) {
    let workbook, existing = [];
    if (fs.existsSync(FILE)) {
        workbook = xlsx.readFile(FILE);
        existing = xlsx.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
    } else {
        workbook = xlsx.utils.book_new();
    }

    const seen = new Set(existing.map(e => e.URL));
    const newData = data.filter(d => !seen.has(d.URL));

    if (newData.length > 0) {
        const all = [...existing, ...newData];
        const sheet = xlsx.utils.json_to_sheet(all, { header: ["Event Name", "Date", "Venue", "City", "Category", "URL", "Status"] });
        
        if (workbook.SheetNames.length === 0) xlsx.utils.book_append_sheet(workbook, sheet, 'Events');
        else workbook.Sheets[workbook.SheetNames[0]] = sheet;
        
        xlsx.writeFile(workbook, FILE);
    }
}
module.exports = { saveToExcel };