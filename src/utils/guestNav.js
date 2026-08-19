export function redirectQuery(route) {
  const redirect = route && route.query && route.query.redirect
  return typeof redirect === 'string' && redirect ? { redirect } : {}
}

export function goBrowse(router) {
  if (router) router.push('/')
}
