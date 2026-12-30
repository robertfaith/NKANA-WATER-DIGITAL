// Made-up complaints and customers, for trying the system out. Never used in production.
import { prisma } from '../src/config/db';

const HOUR = 3_600_000;
const job = { Mwansa: 'Customer Care Officer', Chanda: 'Field Supervisor', Natasha: 'Pipeline Technician', Joseph: 'Billing Officer', Mutinta: 'Meter Services Technician', Peter: 'Customer Care Officer' };

export async function seedSample() {
  if ((await prisma.complaint.count()) > 0) return console.log('There are complaints already, so no sample data was added');

  const people: Record<string, { id: string; name: string }> = {};
  for (const [first, title] of Object.entries(job)) {
    const name = { Mwansa: 'Mwansa Chileshe', Chanda: 'Chanda Mulenga', Natasha: 'Natasha Phiri', Joseph: 'Joseph Zulu', Mutinta: 'Mutinta Hamoonga', Peter: 'Peter Mwale' }[first]!;
    const email = `${name.toLowerCase().replace(' ', '.')}@nkanawater.co.zm`;
    const department = title.includes('Customer') ? 'Customer Care' : title.includes('Billing') ? 'Billing' : 'Technical Operations';
    people[first] = await prisma.employee.upsert({
      where: { email },
      update: { jobTitle: title, department },
      create: { email, name, jobTitle: title, department, role: department === 'Customer Care' ? 'CUSTOMER_SERVICE' : 'TECHNICAL_OFFICER', passwordHash: 'cannot-sign-in' },
    });
  }

  const branches = ['Nkana East', 'Chimwemwe', 'Ndeke', 'Kwacha'];
  const customers = [];
  for (let i = 0; i < 4; i++) {
    const accountNumber = `10000${i + 1}`;
    customers.push(await prisma.customer.upsert({
      where: { accountNumber },
      update: {},
      create: {
        accountNumber, meterNumber: `M-10000${i + 1}`, name: `Sample Customer ${['One', 'Two', 'Three', 'Four'][i]}`, address: `Sample address ${i + 1}`, branch: branches[i], balance: 120 + i * 45,
        // Not real numbers
        access: { create: { phone: `+26097000000${i + 1}`, role: 'owner', status: 'active' } },
      },
    }));
  }

  // branch, category, description, status, priority, days ago, assigned to, GPS (around Kitwe)
  type Row = [number, string, string, string, string, number, keyof typeof job | null, [number, number]?];
  const rows: Row[] = [
    [3, 'Other', 'Sewer overflow reported near the market', 'Escalated', 'Critical', 24, 'Chanda', [-12.8121, 28.2183]],
    [2, 'Leakage', 'Leaking valve next to the clinic', 'Resolved', 'Medium', 20, 'Natasha', [-12.8243, 28.2041]],
    [1, 'Water Supply', 'No water in the evenings', 'Resolved', 'High', 18, 'Mwansa'],
    [0, 'Billing', 'Disconnection notice received after paying', 'Open', 'High', 15, null],
    [3, 'Water Supply', 'Water comes for only two hours a day', 'Resolved', 'Medium', 14, 'Mwansa'],
    [2, 'Other', 'Illegal connection reported', 'In Progress', 'High', 12, 'Mwansa'],
    [1, 'Leakage', 'Slow leak on the street by the school', 'Resolved', 'High', 10, 'Natasha', [-12.8019, 28.2307]],
    [0, 'Meter Issues', 'Meter is not counting', 'Escalated', 'Medium', 8, 'Mutinta'],
    [3, 'Billing', 'Meter reading on the bill is wrong', 'Open', 'Low', 6, null],
    [2, 'Water Supply', 'Brown water from the taps', 'Escalated', 'High', 4, 'Mwansa'],
    [1, 'Leakage', 'Burst pipe near the primary school', 'In Progress', 'Critical', 3, 'Chanda', [-12.8021, 28.2309]],
    [0, 'Meter Issues', 'Faulty water meter', 'In Progress', 'Medium', 2, 'Mwansa'],
    [3, 'Water Supply', 'Low water pressure', 'Resolved', 'Low', 1, 'Mwansa'],
    [2, 'Billing', 'Charged twice for November', 'In Progress', 'Medium', 1, 'Joseph'],
    [1, 'Leakage', 'Water leak near the roundabout', 'In Progress', 'High', 0.5, 'Natasha', [-12.8018, 28.2305]],
    [0, 'Water Supply', 'No water since Monday morning', 'In Progress', 'Critical', 0.3, 'Mwansa'],
  ];
  for (const [branch, category, description, status, priority, days, who, gps] of rows) {
    const start = Date.now() - days * 24 * HOUR;
    const at = (hours: number) => new Date(Math.min(start + hours * HOUR, Date.now()));
    const person = who ? people[who] : null;
    const done = status === 'Resolved';
    await prisma.complaint.create({
      data: {
        kind: gps ? (category === 'Leakage' ? 'LEAK' : 'SEWER') : 'COMPLAINT', category, description: `${description} (sample)`, status, priority,
        subject: category !== 'Leakage' ? description : description.startsWith('Burst') ? 'Burst main pipe' : description.includes('valve') ? 'Leaking valve or hydrant' : 'Leaking pipe on the street',
        branch: branches[branch], receivedAt: at(0), customerId: customers[branch].id, contactNumber: `+26097000000${branch + 1}`,
        ...(gps && { latitude: gps[0], longitude: gps[1], accuracy: 5, landmark: 'Sample place' }),
        assignedToId: person?.id, resolvedAt: done ? at(26) : null,
        events: {
          create: [
            { at: at(0), title: 'Complaint received', note: 'Sample complaint.', actor: 'Customer', publicText: 'We received your report.' },
            ...(person ? [{ at: at(2), title: `Assigned to ${person.name}`, actor: 'Chanda Mulenga', publicText: 'Someone from our team is now looking after your report.' }] : []),
            ...(person ? [{ at: at(4), title: 'Work started', actor: person.name, publicText: 'Work on your report has started.' }] : []),
            ...(status === 'Escalated' ? [{ at: at(20), title: 'Escalated to supervisor', actor: person!.name }] : []),
            ...(done ? [{ at: at(26), title: 'Marked as resolved', note: 'Resolution approved.', actor: 'Chanda Mulenga', publicText: 'Our team says this is fixed. Please open the app and tell us if it is.' }] : []),
          ],
        },
      },
    });
  }
  console.log(`Added ${rows.length} sample complaints and ${customers.length} sample customers`);
}
