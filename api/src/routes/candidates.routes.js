// api/src/routes/candidates.routes.js
const router = require('express').Router();
const ctrl = require('../controllers/candidates.controller');

router.get('/', ctrl.list);
router.get('/:id', ctrl.getById);
router.post('/', ctrl.create);
router.patch('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);

module.exports = router;
