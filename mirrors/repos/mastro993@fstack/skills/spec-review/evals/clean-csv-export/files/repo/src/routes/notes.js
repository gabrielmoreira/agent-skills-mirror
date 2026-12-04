import { Router } from 'express';
import { requireUser } from './auth.js';
import { listNotes } from '../notes/repo.js';

export const notes = Router();

notes.get('/notes', requireUser, (req, res) => {
  res.render('notes-list', { notes: listNotes(req.user.id) });
});
