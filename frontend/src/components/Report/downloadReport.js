import { jsPDF } from "jspdf"

function downloadReport(analytics) {
  const rows = [
    ["TableQuest report", new Date().toLocaleString()],
    [],
    ["Users", analytics.overview.users],
    ["Active this week", `${analytics.report.participationPercent}%`],
    ["Not moving desk (7 days)", analytics.report.notMovingDesk.length],
    ["Table movements this month", analytics.tableMovements.total],
    ["Meters moved this month", analytics.tableMovements.meters],
    [],
    ["Department", "Members", "Meters per member"],
    ...analytics.departmentRace.departments.map((d) => [d.name, d.members, d.metersPerMember]),
    [],
    ["Where people get stuck", "Users"],
    ...analytics.report.stuckQuests.map((item) => [item.quest, item.users]),
    [],
    ["Not moving their desk (7 days)"],
    ...analytics.report.notMovingDesk.map((name) => [name]),
    [],
    ["Day", "Table movements", "Meters"],
    ...analytics.tableMovements.daily.map((d) => [d.day, d.movements, d.meters]),
    [],
    ["Day", "Quests completed", "XP"],
    ...analytics.questActivity.map((q) => [q.day, q.completions, q.xp]),
  ]

  // one line per row, the values in 3 columns, new page when the page is full
  const pdf = new jsPDF()
  pdf.setFontSize(11)
  let y = 20
  rows.forEach((row) => {
    if (y > 280) {
      pdf.addPage()
      y = 20
    }
    row.forEach((value, column) => pdf.text(String(value), 20 + column * 70, y))
    y += 8
  })
  pdf.save(`tablequest-report-${new Date().toISOString().slice(0, 10)}.pdf`)
}

export default downloadReport
