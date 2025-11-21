const { Worker } = require("worker_threads");
const path = require("path");

const uploadCSV = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: "No file uploaded" });
        }

        const worker = new Worker(
            path.join(__dirname, "../workers/csvProcessor.js"),
        );

        worker.postMessage({
            type: "start",
            filePath: req.file.path,
        });

        worker.on("message", (message) => {
            if (message.type === "progress") {
                console.log(message.message);
            } else if (message.type === "complete") {
                res.json({
                    success: true,
                    message: "File processed successfully",
                    data: message.data,
                });
            } else if (message.type === "error") {
                res.status(500).json({
                    success: false,
                    error: message.error,
                });
            }
        });

        worker.on("error", (error) => {
            console.error("Worker error:", error);
            res.status(500).json({
                success: false,
                error: "Error processing file",
            });
        });

        worker.on("exit", (code) => {
            if (code !== 0) {
                console.error(`Worker stopped with exit code ${code}`);
            }
        });
    } catch (error) {
        console.error("Upload error:", error);
        res.status(500).json({
            success: false,
            error: "Error uploading file",
        });
    }
};

module.exports = { uploadCSV };
