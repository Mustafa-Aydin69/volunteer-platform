const HOME_BY_ROLE = { VOLUNTEER: '/volunteer', ORGANIZATION: '/org', ADMIN: '/admin' }

export function homePath(role) {
  return HOME_BY_ROLE[role] || '/'
}
