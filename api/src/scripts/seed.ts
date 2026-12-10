export {};
// Synthetic demo data through the REAL API (so validation, tenancy and audit logging all apply).
// Usage: API_URL=http://localhost:4000 npm run seed      Re-runnable: it uses a fresh suffix each time.
// All people/orgs are fictional; *.example.test addresses never receive mail. Demo password is printed at the end.
const API = (process.env.API_URL ?? 'http://localhost:4000') + '/api/v1';
const PASSWORD = process.env.SEED_PASSWORD ?? 'Demo-Passw0rd-2026!';
const run = Date.now().toString(36);

async function call<T = any>(path: string, method: string, token?: string, body?: unknown): Promise<T> {
  const r = await fetch(API + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status} ${JSON.stringify(j.error ?? j)}`);
  return j.data;
}
const day = (n: number) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);

async function org(name: string, owner: string, members: { name: string; role: string }[], projects: string[]) {
  const email = (n: string) => `${n.toLowerCase().replace(/\W+/g, '.')}.${run}@example.test`;
  const o = await call('/auth/signup', 'POST', undefined, { email: email(owner), password: PASSWORD, name: owner, orgName: name });
  const orgId = o.organization.id as string; const tok = o.accessToken as string;
  const people: { id: string; email: string; token: string; role: string }[] = [{ id: o.user.id, email: email(owner), token: tok, role: 'owner' }];
  for (const m of members) {
    const inv = await call(`/orgs/${orgId}/invitations`, 'POST', tok, { email: email(m.name), role: m.role });
    const s = await call('/auth/signup', 'POST', undefined, { email: email(m.name), password: PASSWORD, name: m.name, orgName: `${m.name}'s space ${run}` });
    await call('/invitations/accept', 'POST', s.accessToken, { token: inv.token });
    people.push({ id: s.user.id, email: email(m.name), token: s.accessToken, role: m.role });
  }
  const statuses = ['todo', 'in_progress', 'in_review', 'done'];
  for (const [pi, pname] of projects.entries()) {
    const p = await call(`/orgs/${orgId}/projects`, 'POST', tok, { key: `P${pi + 1}`, name: pname });
    for (let i = 0; i < 12; i++) {
      const assignee = people[i % people.length]!;
      const t = await call(`/orgs/${orgId}/tasks`, 'POST', tok, { projectId: p.id, title: `${pname}: task ${i + 1}`, priority: ['low', 'medium', 'high', 'urgent'][i % 4], assigneeId: assignee.id, dueDate: day(i % 3 === 0 ? -3 - i : 2 + i) });
      const target = statuses[i % statuses.length]!;
      let version = t.version;
      for (const step of ['in_progress', 'in_review', 'done'].slice(0, statuses.indexOf(target))) { version = (await call(`/orgs/${orgId}/tasks/${t.id}`, 'PATCH', tok, { version, status: step })).version; }
    }
  }
  console.log(`seeded ${name}: ${people.length} users, ${projects.length} projects`);
  return people;
}

const a = await org(`Acme Robotics ${run}`, 'Alice Owner', [{ name: 'Priya PM', role: 'project_manager' }, { name: 'Dev Member', role: 'member' }, { name: 'Aud Itor', role: 'auditor' }], ['Website relaunch', 'Mobile app']);
await org(`Globex Logistics ${run}`, 'Gary Owner', [{ name: 'Maya Member', role: 'member' }], ['Warehouse migration']);
console.log(`\nLogin (password for all: ${PASSWORD})`); for (const p of a) console.log(`  ${p.role.padEnd(16)} ${p.email}`);
