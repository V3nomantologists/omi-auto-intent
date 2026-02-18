require("dotenv").config();
const express = require("express");
const axios = require("axios");

const app = express();
app.use(express.json());

function classifyIntent(text) {
  const lower = text.toLowerCase().trim();
  const starters = ["who","what","when","where","why","how","can","should","is","do","does","did"];

  const startsLikeQuestion = starters.some(word => lower.startsWith(word));
  const endsWithQuestionMark = lower.endsWith("?");

  const confidence = (startsLikeQuestion ? 0.6 : 0) + (endsWithQuestionMark ? 0.4 : 0);

  return {
    isQuestion: confidence >= 0.8,
    confidence
  };
}

app.post("/omi-webhook", async (req, res) => {
  try {
    const text = req.body?.text || req.body?.transcript || "";

    console.log("Incoming:", text);

    if (!text) return res.sendStatus(200);

    const intent = classifyIntent(text);

    if (!intent.isQuestion) {
      console.log("Not a question. Ignored.");
      return res.sendStatus(200);
    }

    console.log("Question detected. Sending to Omi...");

    const response = await axios.post(
      "https://api.omi.me/v1/chat",
      { message: text },
      {
        headers: {
          Authorization: `Bearer ${process.env.OMI_API_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );

    console.log("Omi response:", response.data);

    res.json({ reply: response.data });

  } catch (err) {
    console.error(err.response?.data || err.message);
    res.sendStatus(500);
  }
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});
