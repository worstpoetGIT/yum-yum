// One error type for everything the app should show to a person. `code` is stable for the phone app.
export class HttpError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message)
    this.status = status
    this.code = code
    this.extra = extra
  }
}
