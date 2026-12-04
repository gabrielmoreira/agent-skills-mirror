// Answers 401 when no one is signed in; otherwise sets req.user and continues.
export function requireUser(req, res, next) {
  if (!req.session?.userId) return res.status(401).send('Sign in first.');
  req.user = { id: req.session.userId };
  next();
}
