const User = require("../models/user");
const Policy = require("../models/policy");

const getUsers = async (req, res) => {
    try {
        const users = await User.find()
            .select("firstname email userType dob phone")
            .sort({ firstname: 1 });

        res.json({
            success: true,
            data: users,
        });
    } catch (error) {
        console.error("Error fetching users:", error);
        res.status(500).json({
            success: false,
            error: "Error fetching users",
        });
    }
};

module.exports = { getUsers };
