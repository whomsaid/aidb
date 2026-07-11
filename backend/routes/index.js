const express = require('express');
const authRoutes = require('./auth.routes');
const usersRoutes = require('./users.routes');
const notesRoutes = require('./notes.routes');
const tasksRoutes = require('./tasks.routes');
const aiRoutes = require('./ai.routes');
const chatRoutes = require('./chat.routes');
const adminRoutes = require('./admin.routes');
const notificationsRoutes = require('./notifications.routes');

const router = express.Router();

router.get('/health', (req, res) => res.json({ success: true, data: { status: 'ok', time: new Date().toISOString() } }));

router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/notes', notesRoutes);
router.use('/tasks', tasksRoutes);
router.use('/ai', aiRoutes);
router.use('/chat', chatRoutes);
router.use('/admin', adminRoutes);
router.use('/notifications', notificationsRoutes);

module.exports = router;
