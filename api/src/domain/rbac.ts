export type Role = 'owner' | 'project_manager' | 'member' | 'auditor';
export type Permission = 'project:read' | 'project:write' | 'task:read' | 'task:create' | 'task:update_any' | 'task:update_own' | 'comment:create' | 'audit:read' | 'member:manage' | 'team:write';
const ALL: Permission[] = ['project:read', 'project:write', 'task:read', 'task:create', 'task:update_any', 'task:update_own', 'comment:create', 'audit:read', 'member:manage', 'team:write'];
export const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  owner: new Set(ALL),
  project_manager: new Set<Permission>(['project:read', 'project:write', 'task:read', 'task:create', 'task:update_any', 'task:update_own', 'comment:create', 'team:write']),
  member: new Set<Permission>(['project:read', 'task:read', 'task:create', 'task:update_own', 'comment:create']),
  auditor: new Set<Permission>(['project:read', 'task:read', 'audit:read']), // strictly read-only
};
export const can = (role: Role, p: Permission) => ROLE_PERMISSIONS[role].has(p);
