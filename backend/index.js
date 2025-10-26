const express = require('express');
const cors = require('cors');
const nodemailer = require("nodemailer");
const mongoose = require("mongoose");

const app = express();
app.use(express.json());
app.use(cors());

// connect MongoDB
mongoose.connect("mongodb+srv://infanta9225_db_user:123@bulkmailer.yj6urrl.mongodb.net/passkey?appName=Bulkmailer")
  .then(() => console.log("connected"))
  .catch(() => console.log("failed"));

// create model
const credential = mongoose.model("credential", {}, "bulkmail");

// define variable at top scope so route can access it
let transporter;

// setup transporter once credentials are fetched
credential.find()
  .then((data) => {
    const creds = data[0].toJSON();
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: creds.user,
        pass: creds.pass,
      },
    });
  })
  .catch((error) => {
    console.log("Error setting up transporter:", error);
  });

// send mail route
app.post("/sendMail", async (req, res) => {
  const msg = req.body.msg;
  const emailList = req.body.emailList;
  let successCount = 0;
  let failCount = 0;
  let failedEmails = [];

  if (!transporter) {
    return res.status(500).send({
      success: false,
      message: "Transporter not initialized yet. Try again in a moment.",
    });
  }

  try {
    for (let i = 0; i < emailList.length; i++) {
      try {
        let info = await transporter.sendMail({
          from: `"Infanta" <${transporter.options.auth.user}>`,
          to: emailList[i],
          subject: "Hello",
          text: msg,
        });
        console.log(`✅ Sent to ${emailList[i]}: ${info.response}`);
        successCount++;
      } catch (err) {
        console.error(`❌ Failed to send to ${emailList[i]}:`, err.message);
        failCount++;
        failedEmails.push(emailList[i]);
      }
    }

    res.status(200).send({
      success: true,
      total: emailList.length,
      sent: successCount,
      failed: failCount,
      failedEmails,
    });
  } catch (err) {
    console.error("Server error:", err.message);
    res.status(500).send({
      success: false,
      message: "An unexpected error occurred.",
      error: err.message,
    });
  }
});

app.listen(5000, () => {
  console.log('Server is running on port 5000');
});
