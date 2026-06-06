const express = require('express');
const https = require('https');

const app = express();
app.use(express.json());

// Firebase Realtime Database URL (Aapke project ke screenshot se liya gaya hai)
const FIREBASE_DB_URL = "https://eseh-app-default-rtdb.firebaseio.com";

app.post('/webhook', (req, res) => {
  const { order_id, status, remark, amount } = req.body;

  console.log(`Received webhook for Order: ${order_id}, Status: ${status}`);

  if (status === 'Success' && remark) {
    try {
      // Split remark to get userId (Format: "userId|orderId")
      const parts = remark.split('|');
      const userId = parts[0].trim();

      if (userId) {
        // Expiry time calculate karein (365 Days)
        const validityDays = 365;
        const expiryTime = Date.now() + (validityDays * 24 * 60 * 60 * 1000);

        // Firebase REST API PATCH Request data
        const postData = JSON.stringify({
          isPremium: true,
          premiumExpiry: expiryTime
        });

        const url = `${FIREBASE_DB_URL}/users/${userId}.json`;

        const options = {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': postData.length
          }
        };

        const reqFirebase = https.request(url, options, (resFirebase) => {
          console.log(`Firebase updated successfully for User: ${userId}`);
        });

        reqFirebase.on('error', (e) => {
          console.error(`Firebase update failed: ${e.message}`);
        });

        reqFirebase.write(postData);
        reqFirebase.end();
      }
    } catch (err) {
      console.error("Error parsing remark or updating database: ", err);
    }
  }

  // ZapUPI ko HTTP 200 aur {"status":"ok"} bhejna zaroori hai
  res.status(200).json({ status: 'ok' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Webhook server is running on port ${PORT}`);
});
