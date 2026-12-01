import mongoose from "mongoose";

// Stops bad ids like /api/chats/abc before they reach MongoDB (which would throw a CastError).
const validateObjectId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, error: "Invalid chat id" });
  }
  next();
};

export default validateObjectId;
