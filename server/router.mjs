// Tiny request router used by `localApiServer`. Routes are registered
// as `{ method, pattern, handler }` triples where `pattern` is either
// a literal path string or `{ prefix }` for trailing-path routes.
//
// On each request the router iterates the routes in registration order,
// resolves dynamic params from the URL pathname, and returns the first
// match. This avoids hand-written 19-branch if/else chains in the API
// server while keeping the API surface explicit.

function matchLiteral(literal, pathname) {
  if (literal === pathname) {
    return {}
  }

  return null
}

function matchPrefix(prefix, pathname) {
  if (!pathname.startsWith(prefix)) {
    return null
  }

  return { tail: pathname.slice(prefix.length) }
}

export function createRouter(routes = []) {
  const compiled = routes.map((route) => {
    if (typeof route.pattern === 'string') {
      return { ...route, match: (pathname) => matchLiteral(route.pattern, pathname) }
    }

    if (route.pattern && typeof route.pattern.prefix === 'string') {
      return { ...route, match: (pathname) => matchPrefix(route.pattern.prefix, pathname) }
    }

    throw new Error(`Invalid route pattern: ${JSON.stringify(route.pattern)}`)
  })

  return {
    async resolve(request, url) {
      for (const route of compiled) {
        if (route.method !== request.method) {
          continue
        }

        const params = route.match(url.pathname)

        if (!params) {
          continue
        }

        return route.handler({ request, url, params })
      }

      return null
    },
  }
}

export function decodePathname(pathname) {
  try {
    return decodeURIComponent(pathname)
  } catch {
    return pathname
  }
}