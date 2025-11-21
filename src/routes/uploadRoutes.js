const express = require("express");
const router = express.Router();
const { uploadCSV } = require("../controllers/uploadController");
const upload = require("../middleware/upload");

router.post("/upload", upload.single("file"), uploadCSV);

module.exports = router;
