const Policy = require("../models/policy");
const User = require("../models/user");

const getPolicyByUsername = async (req, res) => {
    try {
        const { username } = req.params;

        // Find user by firstname or email
        const user = await User.findOne({
            $or: [
                { firstname: new RegExp(username, "i") },
                { email: new RegExp(username, "i") },
            ],
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        const policies = await Policy.find({ user_id: user._id })
            .populate("agent_id", "name")
            .populate("user_id", "firstname email")
            .populate("account_id", "account_name")
            .populate("lob_id", "category_name")
            .populate("carrier_id", "company_name")
            .select("-__v");

        res.json({
            success: true,
            data: {
                user: {
                    firstname: user.firstname,
                    email: user.email,
                },
                policies,
            },
        });
    } catch (error) {
        console.error("Error fetching policies:", error);
        res.status(500).json({
            success: false,
            error: "Error fetching policy information",
        });
    }
};

module.exports = { getPolicyByUsername };
