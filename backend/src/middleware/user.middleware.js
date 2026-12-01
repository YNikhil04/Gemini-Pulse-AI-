// MIDDLEWARE = a function that runs BEFORE the controller on every request.
//
// We don't have login yet, so the frontend sends a header "x-user-id"
// (e.g. a random id stored in localStorage). Every chat is saved with that id,
// so users only see their own chats.
//
// Later, when you add real login (JWT), replace this file's logic with
// "verify token -> req.userId = decoded.id". Nothing else has to change.
const attachUser = (req, res, next) => {
  req.userId = req.get("x-user-id") || "guest";
  next();
};

export default attachUser;
