export function hasAdminPermission(profile, permission) {
  if (!profile || profile.status === "Suspended") return false;

  const role = profile.admin_role;
  if (profile.is_super_admin || role?.slug === "superadmin" || role?.name === "SuperAdmin") return true;

  const permissions = Array.isArray(role?.permissions) ? role.permissions : [];
  const [module] = permission.split(":");
  return permissions.includes("*") || permissions.includes(permission) || permissions.includes(`${module}:*`);
}
