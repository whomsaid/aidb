const express = require('express');
const notesController = require('../controllers/notes.controller');
const validators = require('../validators/notes.validator');
const { validate } = require('../middleware/validate.middleware');
const { authenticate } = require('../middleware/auth.middleware');
const { upload } = require('../config/multer');

const router = express.Router();

router.use(authenticate);

router.get('/', validators.list, validate, notesController.list);
router.post('/', validators.create, validate, notesController.create);
router.get('/:id', validators.idParam, validate, notesController.getOne);
router.put('/:id', validators.update, validate, notesController.update);
router.delete('/:id', validators.idParam, validate, notesController.remove);
router.post('/:id/attachments', validators.idParam, validate, upload.single('file'), notesController.attach);

module.exports = router;
