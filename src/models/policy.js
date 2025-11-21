const mongoose = require("mongoose");

const policySchema = new mongoose.Schema({
    policy_number: {
        type: String,
        required: true,
        unique: true,
        trim: true,
    },
    policy_start_date: {
        type: Date,
        required: true,
    },
    policy_end_date: {
        type: Date,
        required: true,
    },
    policy_type: {
        type: String,
        trim: true,
    },
    policy_mode: {
        type: Number,
    },
    premium_amount: {
        type: Number,
    },
    premium_amount_written: {
        type: Number,
    },
    agent_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Agent",
        required: true,
    },
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    account_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        required: true,
    },
    lob_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "LOB",
        required: true,
    },
    carrier_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Carrier",
        required: true,
    },
    csr: {
        type: String,
        trim: true,
    },
    producer: {
        type: String,
        trim: true,
    },
    hasActive_ClientPolicy: {
        type: Boolean,
        default: false,
    },
    created_at: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model("Policy", policySchema);
