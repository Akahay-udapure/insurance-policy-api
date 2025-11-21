const Policy = require("../models/policy");
const User = require("../models/user");

const getAggregatedPolicies = async (req, res) => {
    try {
        const aggregatedPolicies = await Policy.aggregate([
            {
                $lookup: {
                    from: "users",
                    localField: "user_id",
                    foreignField: "_id",
                    as: "user",
                },
            },
            {
                $unwind: "$user",
            },
            {
                $group: {
                    _id: "$user_id",
                    user: { $first: "$user" },
                    totalPolicies: { $sum: 1 },
                    totalPremium: { $sum: "$premium_amount" },
                    policies: {
                        $push: {
                            policy_number: "$policy_number",
                            policy_type: "$policy_type",
                            premium_amount: "$premium_amount",
                            policy_start_date: "$policy_start_date",
                            policy_end_date: "$policy_end_date",
                        },
                    },
                },
            },
            {
                $project: {
                    "user.firstname": 1,
                    "user.email": 1,
                    "user.userType": 1,
                    totalPolicies: 1,
                    totalPremium: 1,
                    policies: 1,
                },
            },
            {
                $sort: { "user.firstname": 1 },
            },
        ]);

        res.json({
            success: true,
            data: aggregatedPolicies,
        });
    } catch (error) {
        console.error("Error aggregating policies:", error);
        res.status(500).json({
            success: false,
            error: "Error aggregating policy data",
        });
    }
};

module.exports = { getAggregatedPolicies };
