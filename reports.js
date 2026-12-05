const { db } = require("./database");

const columns = [
  ["Customer", "email"], ["Name", "name"], ["Service", "service"],
  ["Description", "description"], ["Visit ID", "visit"], ["Joined", "joined"],
  ["Closed", "closed"], ["Outcome", "outcome"], ["Minutes until called", "wait"]
];

async function getReport() {
  const [rows] = await db.execute(`
    SELECT u.email, p.full_name AS name, s.service_name AS service, s.description,
           h.history_id AS visit, h.joined_at AS joined, h.completed_at AS closed, h.outcome,
           CASE WHEN h.outcome = 'served' THEN
             TIMESTAMPDIFF(SECOND, h.joined_at, h.completed_at) / 60 END AS wait
    FROM UserCredentials u
    LEFT JOIN UserProfile p ON p.user_id = u.user_id
    LEFT JOIN History h ON h.user_id = u.user_id
    LEFT JOIN Service s ON s.service_id = h.service_id
    WHERE u.role = 'User' OR h.history_id IS NOT NULL
    ORDER BY u.email, h.joined_at, h.history_id`);
  const served = rows.filter(row => row.outcome === "served");
  const times = served.filter(row => row.wait != null).map(row => Number(row.wait));
  return {
    visits: rows.filter(row => row.visit != null).length,
    customersServed: new Set(served.map(row => row.email)).size,
    visitsServed: served.length,
    averageWait: times.length ? Number((times.reduce((a,b) => a+b, 0) / times.length).toFixed(2)) : null,
    rows
  };
}

function csvCell(value) {
  let cell = value instanceof Date ? value.toISOString() : String(value ?? "");
  if (/^\s*[=+@-]|^[\t\r\n]/.test(cell)) cell = "'" + cell;
  return '"' + cell.replace(/"/g, '""') + '"';
}

function reportCsv(report) {
  const metrics = ["Total visits", "Distinct customers served", "Visits served", "Average wait (minutes)"];
  const data = report.rows.map(row => columns.map(([, key]) => row[key]));
  return [metrics, [report.visits, report.customersServed, report.visitsServed, report.averageWait],
    [], columns.map(([label]) => label), ...data]
    .map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

async function sendReport(req, res) {
  try {
    const report = await getReport();
    res.set("Cache-Control", "no-store");
    if (req.query.format === "csv") {
      return res.attachment("queuesmart-report.csv").send(reportCsv(report));
    }
    return res.json(report);
  } catch {
    return res.status(500).json({ message: "Could not generate the report." });
  }
}

module.exports = { sendReport, reportCsv };
