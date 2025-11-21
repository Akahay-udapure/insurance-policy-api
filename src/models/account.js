const mongoose = require("mongoose");

const accountSchema = new mongoose.Schema({
    account_name: {
        type: String,
        required: true,
        trim: true,
    },
    account_type: {
        type: String,
        trim: true,
    },
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    created_at: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model("Account", accountSchema);
