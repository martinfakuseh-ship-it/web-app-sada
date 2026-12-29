import session from 'express-session';

export function sessions(app) {
  const { MARTIN_PASSWORD, RANA_PASSWORD, SESSION_SECRET } = process.env;
  if (!MARTIN_PASSWORD || !RANA_PASSWORD || MARTIN_PASSWORD === RANA_PASSWORD ||
      !SESSION_SECRET || SESSION_SECRET.length < 32) throw new Error('Check local .env settings.');
  const accounts = new Map([['martin', MARTIN_PASSWORD], ['rana', RANA_PASSWORD]]);
  app.use('/api', session({
    name: 'sada.m4', secret: SESSION_SECRET, resave: false, saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'strict', maxAge: 30 * 60 * 1000 }
  }));
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const origin = req.get('Origin');
    if (origin && origin !== 'http://' + req.get('host'))
      return res.status(403).json({error:{code:'ORIGIN',message:'Use the same origin.'}});
    next();
  });
  app.get('/api/session', (req, res) => res.json({ user: req.session.user ?? null }));
  app.post('/api/session', (req, res, next) => {
    const { username, password } = req.body ?? {};
    if (!accounts.has(username) || accounts.get(username) !== password)
      return res.status(401).json({ error:{code:'LOGIN',message:'Check the account and password.'} });
    req.session.regenerate(err => {
      if (err) return next(err);
      req.session.user = username;
      res.json({ user: username });
    });
  });
  app.delete('/api/session', (req, res, next) => {
    req.session.destroy(err => {
      if (err) return next(err);
      res.clearCookie('sada.m4').status(204).end();
    });
  });
  app.use('/api/observations', (req, res, next) => {
    if (!req.session.user)
      return res.status(401).json({error:{code:'SESSION',message:'Sign in to access observations.'}});
    // Prevent a stale tab from writing a draft under a different signed-in account.
    if (req.get('X-Sada-User') && req.get('X-Sada-User') !== req.session.user)
      return res.status(403).json({error:{code:'ACCOUNT',message:'Account changed. Sign in again.'}});
    next();
  });
}
