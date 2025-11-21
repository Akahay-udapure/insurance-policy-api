const { parentPort, workerData } = require("worker_threads");
const mongoose = require("mongoose");
const csv = require("csv-parser");
const fs = require("fs");
const Agent = require("../models/agent");
const User = require("../models/user");
const Account = require("../models/account");
const LOB = require("../models/lob");
const Carrier = require("../models/carrier");
const Policy = require("../models/policy");

mongoose.connect(
    process.env.MONGODB_URI || "mongodb://localhost:27017/insurance_db",
);

async function processCSV(filePath) {
    const results = [];
    const processedData = {
        agents: new Map(),
        users: new Map(),
        accounts: new Map(),
        lobs: new Map(),
        carriers: new Map(),
        policies: [],
    };

    return new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
            .pipe(csv())
            .on("data", (data) => results.push(data))
            .on("end", async () => {
                try {
                    parentPort.postMessage({
                        type: "progress",
                        message: `Processing ${results.length} records...`,
                    });

                    // Process data in batches
                    for (let i = 0; i < results.length; i += 100) {
                        const batch = results.slice(i, i + 100);
                        await processBatch(batch, processedData);
                        parentPort.postMessage({
                            type: "progress",
                            message: `Processed ${Math.min(
                                i + 100,
                                results.length,
                            )}/${results.length} records`,
                        });
                    }

                    // Save all data to database
                    await saveToDatabase(processedData);
                    resolve({
                        success: true,
                        message: `Successfully processed ${results.length} records`,
                    });
                } catch (error) {
                    reject({ success: false, error: error.message });
                }
            })
            .on("error", (error) => {
                reject({ success: false, error: error.message });
            });
    });
}

async function processBatch(batch, processedData) {
    for (const row of batch) {
        // Process Agent
        if (!processedData.agents.has(row.agent)) {
            processedData.agents.set(row.agent, {
                name: row.agent,
                email: "",
                phone: "",
            });
        }

        // Process User
        const userEmail =
            row.email || `${row.firstname?.toLowerCase()}.user@example.com`;
        if (!processedData.users.has(userEmail)) {
            processedData.users.set(userEmail, {
                firstname: row.firstname,
                email: userEmail,
                gender: row.gender,
                dob: row.dob ? new Date(row.dob) : null,
                phone: row.phone,
                address: row.address,
                city: row.city,
                state: row.state,
                zip: row.zip,
                userType: row.userType,
            });
        }

        // Process Account
        const accountKey = row.account_name;
        if (!processedData.accounts.has(accountKey)) {
            processedData.accounts.set(accountKey, {
                account_name: row.account_name,
                account_type: row.account_type,
            });
        }

        // Process LOB
        if (!processedData.lobs.has(row.category_name)) {
            processedData.lobs.set(row.category_name, {
                category_name: row.category_name,
            });
        }

        // Process Carrier
        if (!processedData.carriers.has(row.company_name)) {
            processedData.carriers.set(row.company_name, {
                company_name: row.company_name,
            });
        }

        // Prepare Policy data
        processedData.policies.push({
            policy_number: row.policy_number,
            policy_start_date: new Date(row.policy_start_date),
            policy_end_date: new Date(row.policy_end_date),
            policy_type: row.policy_type,
            policy_mode: parseInt(row.policy_mode) || 0,
            premium_amount: parseFloat(row.premium_amount) || 0,
            premium_amount_written: parseFloat(row.premium_amount_written) || 0,
            csr: row.csr,
            producer: row.producer,
            hasActive_ClientPolicy: row.hasActive_ClientPolicy === "true",
            agent_name: row.agent,
            user_email: userEmail,
            account_name: accountKey,
            category_name: row.category_name,
            company_name: row.company_name,
        });
    }
}

async function saveToDatabase(processedData) {
    // Save Agents
    const agentDocs = [];
    for (const [name, agentData] of processedData.agents) {
        let agent = await Agent.findOne({ name });
        if (!agent) {
            agent = new Agent(agentData);
            await agent.save();
        }
        agentDocs.push(agent);
    }

    // Save Users
    const userDocs = new Map();
    for (const [email, userData] of processedData.users) {
        let user = await User.findOne({ email });
        if (!user) {
            user = new User(userData);
            await user.save();
        }
        userDocs.set(email, user);
    }

    // Save LOBs
    const lobDocs = new Map();
    for (const [categoryName, lobData] of processedData.lobs) {
        let lob = await LOB.findOne({ category_name: categoryName });
        if (!lob) {
            lob = new LOB(lobData);
            await lob.save();
        }
        lobDocs.set(categoryName, lob);
    }

    // Save Carriers
    const carrierDocs = new Map();
    for (const [companyName, carrierData] of processedData.carriers) {
        let carrier = await Carrier.findOne({ company_name: companyName });
        if (!carrier) {
            carrier = new Carrier(carrierData);
            await carrier.save();
        }
        carrierDocs.set(companyName, carrier);
    }

    // Save Accounts
    const accountDocs = new Map();
    for (const [accountName, accountData] of processedData.accounts) {
        const user = userDocs.values().next().value;
        let account = await Account.findOne({ account_name: accountName });
        if (!account) {
            account = new Account({
                ...accountData,
                user_id: user._id,
            });
            await account.save();
        }
        accountDocs.set(accountName, account);
    }

    // Save Policies
    for (const policyData of processedData.policies) {
        const agent = await Agent.findOne({ name: policyData.agent_name });
        const user = userDocs.get(policyData.user_email);
        const account = accountDocs.get(policyData.account_name);
        const lob = lobDocs.get(policyData.category_name);
        const carrier = carrierDocs.get(policyData.company_name);

        if (agent && user && account && lob && carrier) {
            const existingPolicy = await Policy.findOne({
                policy_number: policyData.policy_number,
            });
            if (!existingPolicy) {
                const policy = new Policy({
                    policy_number: policyData.policy_number,
                    policy_start_date: policyData.policy_start_date,
                    policy_end_date: policyData.policy_end_date,
                    policy_type: policyData.policy_type,
                    policy_mode: policyData.policy_mode,
                    premium_amount: policyData.premium_amount,
                    premium_amount_written: policyData.premium_amount_written,
                    csr: policyData.csr,
                    producer: policyData.producer,
                    hasActive_ClientPolicy: policyData.hasActive_ClientPolicy,
                    agent_id: agent._id,
                    user_id: user._id,
                    account_id: account._id,
                    lob_id: lob._id,
                    carrier_id: carrier._id,
                });
                await policy.save();
            }
        }
    }
}

// Start processing when worker receives message
parentPort.on("message", async (message) => {
    if (message.type === "start") {
        try {
            const result = await processCSV(message.filePath);
            parentPort.postMessage({ type: "complete", data: result });
        } catch (error) {
            parentPort.postMessage({ type: "error", error });
        }
    }
});
