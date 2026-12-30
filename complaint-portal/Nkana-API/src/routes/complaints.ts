import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/db';
import { approvers, assigners, changeComplaint, full, notifyStaff, referenceOf, supervisorsOf, toPortal, visibleTo, type FullComplaint, type StaffUser } from '../lib/complaints';
import { dayText, isExcused, lateness, mustExplain } from '../lib/delays';
import { HttpError } from '../lib/http';
import { savePhoto, sendPhoto, upload } from '../lib/photos';
import { getSettings } from '../lib/settings';
import { requireRole } from '../middleware/auth';

export const complaints = Router();

const note = z.string().trim().max(500);
const required = note.min(1, 'Please write a note first.');
const idOf = (value: unknown) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1 || id > 2_000_000_000) throw new HttpError(404, 'Complaint not found.');
  return id;
};
const open = (c: FullComplaint) => {
  if (c.status === 'Resolved') throw new HttpError(409, 'This complaint is already resolved.');
  if (c.parentId) throw new HttpError(409, 'This report was joined to another one. Work on that one instead.');
};
/** Only the person it is assigned to, or a supervisor, can work on it. */
const worker = (c: FullComplaint, user: StaffUser) => {
  open(c);
  if (!c.assignedToId) throw new HttpError(409, 'Assign this complaint to someone first.');
  if (c.assignedToId !== user.id && !approvers.includes(user.role))
    throw new HttpError(403, 'Only the person it is assigned to, or a supervisor, can do this.');
  if (c.submittedAt) throw new HttpError(409, 'This is already waiting for approval.');
};
const reply = async (id: number) => ({
  complaint: toPortal(await prisma.complaint.findUniqueOrThrow({ where: { id }, include: full })),
});

complaints.post('/:id/assign', requireRole(...assigners), async (req, res) => {
  const user: StaffUser = res.locals.user;
  const body = z.object({ staffId: z.string().uuid(), note: note.optional() }).parse(req.body);
  const id = idOf(req.params.id);
  await changeComplaint(id, user, visibleTo(user), async (c, tx) => {
    open(c);
    const person = await tx.employee.findFirst({ where: { id: body.staffId, active: true } });
    if (!person) throw new HttpError(400, 'Choose an active member of staff.');
    if (c.assignedToId === person.id) throw new HttpError(409, `${person.name} already has this complaint.`);
    if (c.submittedAt) throw new HttpError(409, 'This is waiting for approval. Return it first.');
    return {
      data: { assignedToId: person.id },
      title: `${c.assignedToId ? 'Reassigned' : 'Assigned'} to ${person.name}`,
      note: body.note,
      publicText: c.assignedToId ? undefined : 'Someone from our team is now looking after your report.',
      staff: { where: { id: person.id }, notice: { type: 'assigned', title: 'New assignment', message: `${referenceOf(c)} was assigned to you by ${user.name}.` } },
    };
  });
  res.json(await reply(id));
});

complaints.post('/:id/start', async (req, res) => {
  const user: StaffUser = res.locals.user;
  const id = idOf(req.params.id);
  await changeComplaint(id, user, visibleTo(user), (c) => {
    worker(c, user);
    if (c.status === 'In Progress') throw new HttpError(409, 'Work has already started.');
    const again = c.status === 'Escalated' || c.reopenedAt !== null;
    return {
      data: { status: 'In Progress' },
      title: again ? 'Work resumed' : 'Work started',
      publicText: again ? undefined : 'Work on your report has started.',
    };
  });
  res.json(await reply(id));
});

complaints.post('/:id/escalate', async (req, res) => {
  const user: StaffUser = res.locals.user;
  const body = z.object({ note: required }).parse(req.body);
  const id = idOf(req.params.id);
  await changeComplaint(id, user, visibleTo(user), (c) => {
    worker(c, user);
    if (c.status === 'Escalated') throw new HttpError(409, 'This is already escalated.');
    return {
      data: { status: 'Escalated' },
      title: 'Escalated to supervisor',
      note: body.note,
      staff: { where: supervisorsOf(c.branch), notice: { type: 'escalated', title: 'Complaint escalated', message: `${referenceOf(c)} was escalated and needs attention.` } },
    };
  });
  res.json(await reply(id));
});

complaints.post('/:id/submit', upload.fields([{ name: 'before', maxCount: 1 }, { name: 'after', maxCount: 1 }]), async (req, res) => {
  const user: StaffUser = res.locals.user;
  const body = z.object({ note: required, materials: note.optional() }).parse(req.body);
  const files = (req.files ?? {}) as Record<string, Express.Multer.File[] | undefined>;
  const { sla } = await getSettings();
  const id = idOf(req.params.id);
  await changeComplaint(id, user, visibleTo(user), async (c, tx) => {
    worker(c, user);
    if (mustExplain(c, sla, Date.now())) throw new HttpError(409, 'This is late. Explain the delay before submitting the work.');
    if (c.kind !== 'COMPLAINT' && !files.after?.[0]) throw new HttpError(400, 'Add a photo of the finished repair.');
    for (const stage of ['before', 'after'])
      for (const file of files[stage] ?? [])
        await tx.complaintPhoto.create({ data: { complaintId: id, stage: stage.toUpperCase(), file: await savePhoto(file) } });
    return {
      data: { submissionNote: body.note, submittedAt: new Date(), submittedById: user.id, submittedBy: user.name, materials: body.materials || c.materials },
      title: 'Resolution submitted for approval',
      note: body.materials ? `${body.note} Materials: ${body.materials}` : body.note,
      staff: { where: supervisorsOf(c.branch), notice: { type: 'assigned', title: 'Work to approve', message: `${user.name} finished ${referenceOf(c)}.` } },
    };
  });
  res.json(await reply(id));
});

const cleared = { submissionNote: null, submittedAt: null, submittedById: null, submittedBy: null };

complaints.post('/:id/approve', requireRole(...approvers), async (req, res) => {
  const user: StaffUser = res.locals.user;
  const { sla } = await getSettings();
  const id = idOf(req.params.id);
  await changeComplaint(id, user, visibleTo(user), async (c, tx) => {
    open(c);
    if (!c.submittedAt) throw new HttpError(409, 'No work has been submitted yet.');
    if (c.submittedById === user.id) throw new HttpError(403, 'Someone else has to approve your own work.');
    const now = Date.now();
    if (lateness(c, sla, now) > 1 && !isExcused(c, now)) throw new HttpError(409, 'This was finished late. Accept a reason for the delay first.');
    const done = { status: 'Resolved', resolvedAt: new Date(), confirmedAt: null };
    await tx.complaint.updateMany({ where: { parentId: id }, data: done });
    return {
      data: { ...cleared, ...done },
      title: 'Marked as resolved', // Reports look for this exact title
      note: 'Resolution approved.',
      publicText: 'Our team says this is fixed. Please open the app and tell us if it is.',
      sms: true,
      staff: { where: { id: c.assignedToId ?? '' }, notice: { type: 'resolved', title: 'Work approved', message: `${referenceOf(c)} was marked as resolved.` } },
    };
  });
  res.json(await reply(id));
});

complaints.post('/:id/return', requireRole(...approvers), async (req, res) => {
  const user: StaffUser = res.locals.user;
  const body = z.object({ note: required }).parse(req.body);
  const id = idOf(req.params.id);
  await changeComplaint(id, user, visibleTo(user), (c) => {
    if (!c.submittedAt) throw new HttpError(409, 'No work has been submitted yet.');
    return {
      data: { ...cleared, status: 'In Progress' },
      title: 'Returned for more work',
      note: body.note,
      staff: { where: { id: c.assignedToId ?? '' }, notice: { type: 'assigned', title: 'Work returned to you', message: `${referenceOf(c)} needs more work: ${body.note}` } },
    };
  });
  res.json(await reply(id));
});

const reasons = [
  'Waiting for spare parts or materials', 'Major repair or excavation needed', 'Site could not be accessed',
  'Customer could not be reached', 'Waiting for another department', 'Vehicle or equipment not available',
  'Bad weather', 'Power outage', 'Other',
] as const;
const plain = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ');

complaints.post('/:id/delays', async (req, res) => {
  const user: StaffUser = res.locals.user;
  const body = z.object({
    category: z.enum(reasons),
    explanation: z.string().trim().min(30, 'Explain the delay in at least 30 characters.').max(500),
    newDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }).parse(req.body);
  const now = Date.now();
  if (new Set(plain(body.explanation).split(' ').filter((w) => w.length > 1)).size < 5)
    throw new HttpError(400, 'Say what is holding it up and what you are doing about it.');
  if (body.newDate < dayText(now + 86_400_000) || body.newDate > dayText(now + 30 * 86_400_000))
    throw new HttpError(400, 'Choose a date from tomorrow up to 30 days ahead.');
  const { sla } = await getSettings();
  const id = idOf(req.params.id);
  await changeComplaint(id, user, visibleTo(user), async (c, tx) => {
    open(c);
    if (c.assignedToId !== user.id) throw new HttpError(403, 'Only the person it is assigned to can explain the delay.');
    if (!mustExplain(c, sla, now)) throw new HttpError(409, 'No reason is needed right now.');
    if (c.delays.some((d) => plain(d.explanation) === plain(body.explanation)))
      throw new HttpError(400, 'This is the same explanation as before. Say what has changed.');
    await tx.delayReason.create({ data: { ...body, complaintId: id, by: user.name, byStaffId: user.id } });
    return {
      title: 'Reason for delay given',
      note: `${body.category}: ${body.explanation}`,
      staff: { where: supervisorsOf(c.branch), notice: { type: 'overdue', title: 'Delay reason to review', message: `${user.name} explained why ${referenceOf(c)} is late.` } },
    };
  });
  res.json(await reply(id));
});

complaints.post('/:id/delays/review', requireRole(...approvers), async (req, res) => {
  const user: StaffUser = res.locals.user;
  const body = z.object({ accepted: z.boolean(), comment: note.default('') }).parse(req.body);
  if (!body.accepted && !body.comment) throw new HttpError(400, 'Say why the reason is not valid.');
  const id = idOf(req.params.id);
  await changeComplaint(id, user, visibleTo(user), async (c, tx) => {
    const last = c.delays.at(-1);
    if (!last || last.accepted !== null) throw new HttpError(409, 'There is no reason waiting for review.');
    if (last.byStaffId === user.id) throw new HttpError(403, 'Someone else has to review your own reason.');
    await tx.delayReason.update({
      where: { id: last.id },
      data: { accepted: body.accepted, reviewComment: body.comment || null, reviewedBy: user.name, reviewedAt: new Date() },
    });
    return {
      title: body.accepted ? 'Reason for delay accepted' : 'Reason for delay rejected',
      note: body.comment,
      staff: {
        where: { id: last.byStaffId },
        notice: { type: 'overdue', title: body.accepted ? 'Delay reason accepted' : 'Delay reason rejected', message: `${referenceOf(c)}: ${body.comment || 'your reason was accepted.'}` },
      },
    };
  });
  res.json(await reply(id));
});

complaints.post('/:id/priority', requireRole(...assigners), async (req, res) => {
  const user: StaffUser = res.locals.user;
  const { priority } = z.object({ priority: z.enum(['Critical', 'High', 'Medium', 'Low']) }).parse(req.body);
  const id = idOf(req.params.id);
  await changeComplaint(id, user, visibleTo(user), (c) => {
    open(c);
    if (c.priority === priority) throw new HttpError(409, `The priority is already ${priority}.`);
    return { data: { priority }, title: `Priority changed from ${c.priority} to ${priority}` };
  });
  res.json(await reply(id));
});

/** Joins a second report of the same problem to this one, so one crew does one job. */
complaints.post('/:id/join', requireRole(...assigners), async (req, res) => {
  const user: StaffUser = res.locals.user;
  const other = idOf(z.object({ duplicateId: z.string() }).parse(req.body).duplicateId);
  const id = idOf(req.params.id);
  if (other === id) throw new HttpError(400, 'Choose a different report.');
  await changeComplaint(id, user, visibleTo(user), async (c, tx) => {
    open(c);
    await tx.$queryRaw`SELECT id FROM "Complaint" WHERE id = ${other} FOR UPDATE`;
    const twin = await tx.complaint.findFirst({ where: { AND: [{ id: other }, visibleTo(user)] }, include: { duplicates: true } });
    if (!twin) throw new HttpError(404, 'That report was not found.');
    if (twin.status === 'Resolved' || twin.parentId || twin.duplicates.length > 0 || twin.submittedAt)
      throw new HttpError(409, 'That report cannot be joined. It is resolved, waiting for approval or already joined.');
    await tx.complaint.update({ where: { id: other }, data: { parentId: id } });
    await tx.complaintEvent.create({
      data: { complaintId: other, title: `Joined to ${referenceOf(c)}`, actor: user.name, actorId: user.id, publicText: 'Other customers reported this too. One team is handling all the reports.' },
    });
    return { title: `${referenceOf(twin)} joined: same problem` };
  });
  res.json({ ...(await reply(id)), removedId: String(other) });
});

complaints.post('/:id/separate', requireRole(...assigners), async (req, res) => {
  const user: StaffUser = res.locals.user;
  const other = idOf(z.object({ duplicateId: z.string() }).parse(req.body).duplicateId);
  const id = idOf(req.params.id);
  await changeComplaint(id, user, visibleTo(user), async (c, tx) => {
    open(c);
    const twin = c.duplicates.find((d) => d.id === other);
    if (!twin) throw new HttpError(404, 'That report is not joined to this one.');
    await tx.complaint.update({ where: { id: other }, data: { parentId: null } });
    await tx.complaintEvent.create({ data: { complaintId: other, title: `Separated from ${referenceOf(c)}`, actor: user.name, actorId: user.id } });
    await notifyStaff(tx, supervisorsOf(twin.branch), { type: 'unassigned', title: 'Report separated', message: `${referenceOf(twin)} needs handling on its own.`, link: `/complaints/${other}` }, user.id);
    return { title: `${referenceOf(twin)} separated: a different problem` };
  });
  res.json(await reply(id));
});

complaints.get('/:id/photos/:photoId', async (req, res) => {
  const user: StaffUser = res.locals.user;
  const id = idOf(req.params.id);
  const photo = await prisma.complaintPhoto.findFirst({
    where: { id: req.params.photoId, complaint: { AND: [visibleTo(user), { OR: [{ id }, { parentId: id }] }] } },
  });
  if (!photo) throw new HttpError(404, 'Photo not found.');
  sendPhoto(res, photo.file);
});
