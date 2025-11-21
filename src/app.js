require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/database");
const fs = require("fs");

// Create uploads directory if it doesn't exist
if (!fs.existsSync("uploads")) {
    fs.mkdirSync("uploads");
}

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/api/upload", require("./routes/uploadRoutes"));
app.use("/api/policy", require("./routes/policyRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/aggregate", require("./routes/aggregateRoutes"));

connectDB()
    .then(() => {
        console.log("Connection established successfully....");
        app.listen(process.env.PORT, () => {
            console.log(
                "Server is running on port " + (process.env.PORT || 8003),
            );
        });
    })
    .catch((error) => {
        console.log(error);
        console.log("Connection cannot connected....");
    });
