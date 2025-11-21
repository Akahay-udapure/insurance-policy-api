const express = require("express");
const router = express.Router();
const { getPolicyByUsername } = require("../controllers/policyController");

router.get("/user/:username", getPolicyByUsername);

module.exports = router;
