// express 4 doesn't forward rejected promises to error middleware on its own
export const asyncHandler = (fn) => (req, res, next) => fn(req, res, next).catch(next);
