const { setExportSessionCookie } = require("../../middleware/exportSession.middleware");
const reportService = require("./report.service")
const { slidingWindowLimit } = require("../../utils/rateLimiter");

// Export endpoints are expensive and privileged — throttle per IP.
const EXPORT_MAX = Number(process.env.EXPORT_RATE_LIMIT_MAX || 10);
const EXPORT_WINDOW = Number(process.env.EXPORT_RATE_LIMIT_WINDOW_SEC || 3600);

module.exports.createExportSession = async (req, res, next) => {
  try {
    await slidingWindowLimit(`report:session:ip:${req.ip}`, EXPORT_MAX, EXPORT_WINDOW);
    const { expiresAt } = setExportSessionCookie(res);
    return res.status(200).json({ ok: true, expiresAt });
  } catch (err) {
    return next(err);
  }
};

module.exports.exportMessageReports = async (req, res, next) => {
  try {
    await slidingWindowLimit(`report:export:ip:${req.ip}`, EXPORT_MAX, EXPORT_WINDOW);
    const { status, reason, from, to } = req.query;

    const { workbook, count } = await reportService.buildMessageReportsXlsx({
      filters: { status, reason, from, to },
    });

    const filename = `message_reports_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.xlsx`;

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("X-Export-Count", String(count));

    await workbook.xlsx.write(res);
    return res.end();
  } catch (err) {
    return next(err);
  }
};