const express = require("express");
const router = express.Router();
const { getAggregatedPolicies } = require("../controllers/aggregateController");

router.get("/policies", getAggregatedPolicies);

module.exports = router;
