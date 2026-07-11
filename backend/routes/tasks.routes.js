const express = require('express');
const tasksController = require('../controllers/tasks.controller');
const validators = require('../validators/tasks.validator');
const { validate } = require('../middleware/validate.middleware');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(authenticate);

router.get('/', validators.list, validate, tasksController.list);
router.post('/', validators.create, validate, tasksController.create);
router.get('/:id', validators.idParam, validate, tasksController.getOne);
router.patch('/:id', validators.update, validate, tasksController.update);
router.delete('/:id', validators.idParam, validate, tasksController.remove);

module.exports = router;
