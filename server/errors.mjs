// Shared HTTP-aware error base class for the local API server.
//
// Each domain (packages, settings) keeps its own subclass name so that
// log output stays meaningful, but all errors share the same
// `statusCode` semantics that the API layer uses to build responses.

export class HttpError extends Error {
  constructor(message, statusCode = 500) {
    super(message)
    this.name = new.target.name
    this.statusCode = statusCode
  }
}

export class PackageOperationError extends HttpError {
  constructor(message, statusCode = 400) {
    super(message, statusCode)
  }
}

export class SettingsStoreError extends HttpError {
  constructor(message, statusCode = 400) {
    super(message, statusCode)
  }
}