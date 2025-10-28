const router = require('express').Router();
const ctrl = require('../controllers/applications.controller');

router.post('/', ctrl.create);

module.exports = router;