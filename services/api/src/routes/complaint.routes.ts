import { Router } from "express";
import { query } from "../config/database";
import { requireStaff, StaffAuthedRequest } from "../middleware/staffAuth";

const router = Router();
router.use(requireStaff);

router.get("/", async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT c.*, d.name AS department_name,
              s.full_name AS assigned_staff_name
       FROM complaints c
       LEFT JOIN departments d ON d.id=c.department_id
       LEFT JOIN staff s ON s.id=c.assigned_staff_id
       ORDER BY c.created_at DESC`,
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req: StaffAuthedRequest, res, next) => {
  try {
    const body = req.body ?? {};
    const reference = `CMP-${Date.now().toString().slice(-8)}`;
    const [complaint] = await query(
      `INSERT INTO complaints
       (reference, customer_name, customer_phone, customer_account, category, subject, description,
        status, priority, department_id, created_by_staff_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        reference,
        body.customerName,
        body.customerPhone ?? null,
        body.customerAccount ?? null,
        body.category,
        body.subject,
        body.description,
        body.status ?? "open",
        body.priority ?? "medium",
        body.departmentId ?? null,
        req.staff?.id ?? null,
      ],
    );
    res.status(201).json(complaint);
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const [complaint] = await query(
      `SELECT c.*, d.name AS department_name, s.full_name AS assigned_staff_name
       FROM complaints c
       LEFT JOIN departments d ON d.id=c.department_id
       LEFT JOIN staff s ON s.id=c.assigned_staff_id
       WHERE c.id=$1 OR c.reference=$1`,
      [req.params.id],
    );
    if (!complaint) {
      res.status(404).json({ message: "Complaint not found." });
      return;
    }
    const updates = await query(
      `SELECT u.*, s.full_name AS staff_name
       FROM complaint_updates u LEFT JOIN staff s ON s.id=u.staff_id
       WHERE u.complaint_id=$1 ORDER BY u.created_at ASC`,
      [complaint.id],
    );
    res.json({ ...complaint, updates });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const allowed = ["status", "priority", "department_id", "assigned_staff_id"];
    const entries = Object.entries(req.body ?? {}).filter(([key]) => allowed.includes(key));
    if (entries.length === 0) {
      res.status(400).json({ message: "No supported fields supplied." });
      return;
    }
    const set = entries.map(([key], index) => `${key}=$${index + 2}`).join(", ");
    const [complaint] = await query(
      `UPDATE complaints SET ${set}, updated_at=now()
       WHERE id=$1 OR reference=$1 RETURNING *`,
      [req.params.id, ...entries.map(([, value]) => value)],
    );
    if (!complaint) {
      res.status(404).json({ message: "Complaint not found." });
      return;
    }
    res.json(complaint);
  } catch (error) {
    next(error);
  }
});

export default router;
