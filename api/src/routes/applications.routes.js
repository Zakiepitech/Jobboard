const router = require('express').Router();
const ctrl = require('../controllers/applications.controller');

// Créer une candidature
router.post('/', ctrl.create);

module.exports = router;