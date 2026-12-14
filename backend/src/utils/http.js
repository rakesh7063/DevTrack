export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const send = (res, data, status = 200) =>
  res.status(status).json({ data });
