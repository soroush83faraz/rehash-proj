const router = require("express").Router();

const controller = require("./report.controller.js");
const {
  requireInternalKey,
  requireExportSession,
} = require("../../middleware/exportSession.middleware.js");

/**
 * @openapi
 * /report/export/session:
 *   post:
 *     tags: [Report]
 *     summary: Create export session (sets httpOnly cookie)
 *     description: Internal-only. Requires x-internal-key header. Sets an export_session cookie used for downloading XLSX without exposing the key.
 *     parameters:
 *       - in: header
 *         name: x-internal-key
 *         required: true
 *         schema:
 *           type: string
 *         description: Internal export key (INTERNAL_EXPORT_KEY)
 *     responses:
 *       200:
 *         description: Session created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ExportSessionResponse'
 *       403:
 *         description: Forbidden
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Server misconfiguration
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post("/export/session", requireInternalKey, controller.createExportSession);

/**
 * @openapi
 * /report/export:
 *   get:
 *     tags: [Report]
 *     summary: Export message reports (xlsx)
 *     description: Downloads XLSX. Requires export_session cookie created via POST /report/export/session.
 *     parameters:
 *       - in: query
 *         name: status
 *         required: false
 *         schema:
 *           type: string
 *           enum: [OPEN, REVIEWED, RESOLVED, REJECTED]
 *       - in: query
 *         name: reason
 *         required: false
 *         schema:
 *           type: string
 *           enum: [SPAM, ABUSE, HARASSMENT, HATE, SCAM, OTHER]
 *       - in: query
 *         name: from
 *         required: false
 *         schema:
 *           type: string
 *           description: ISO datetime
 *       - in: query
 *         name: to
 *         required: false
 *         schema:
 *           type: string
 *           description: ISO datetime
 *     responses:
 *       200:
 *         description: XLSX file
 *         headers:
 *           Content-Disposition:
 *             description: Attachment filename
 *             schema:
 *               type: string
 *           X-Export-Count:
 *             description: Count of exported rows
 *             schema:
 *               type: integer
 *         content:
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema:
 *               type: string
 *               format: binary
 *       401:
 *         description: Missing/expired export session
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get("/export", requireExportSession, controller.exportMessageReports);

/**
 * @openapi
 * /report/export/dev:
 *   get:
 *     tags: [Report]
 *     summary: Export message reports (xlsx) - DEV (bypass cookie)
 *     description: Dev/test endpoint. Requires x-internal-key header and bypasses export_session cookie.
 *     parameters:
 *       - in: header
 *         name: x-internal-key
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         required: false
 *         schema:
 *           type: string
 *           enum: [OPEN, REVIEWED, RESOLVED, REJECTED]
 *       - in: query
 *         name: reason
 *         required: false
 *         schema:
 *           type: string
 *           enum: [SPAM, ABUSE, HARASSMENT, HATE, SCAM, OTHER]
 *       - in: query
 *         name: from
 *         required: false
 *         schema:
 *           type: string
 *       - in: query
 *         name: to
 *         required: false
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: XLSX file
 *         content:
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema:
 *               type: string
 *               format: binary
 *       403:
 *         description: Forbidden
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
// DEV-only: bypasses the export_session cookie. NEVER registered in production.
if (process.env.NODE_ENV !== "production") {
  router.get("/export/dev", requireInternalKey, controller.exportMessageReports);
}

module.exports = router;
