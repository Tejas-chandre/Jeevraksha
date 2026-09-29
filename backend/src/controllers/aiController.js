const { GoogleGenAI } = require("@google/genai");

const getAI = () => {
    return new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
    });
};


// ===============================
// CHAT WITH GEMINI
// ===============================
const chatWithAI = async (req, res) => {
    try {
        const { message } = req.body;

        if (!message || !message.trim()) {
            return res.status(400).json({
                message: "Message is required",
            });
        }

        console.log("AI Question:", message);

        const ai = getAI();

        const response = await ai.models.generateContent({
            model: "gemini-3.6-flash",

            contents: `
You are JeevRaksha AI, the official AI assistant of the JeevRaksha livestock health platform.

JeevRaksha focuses on:
- Livestock health
- Veterinary treatment
- Antimicrobial Use (AMU)
- Maximum Residue Limits (MRL)
- Withdrawal periods
- Food safety
- Treatment records

Rules:
- Answer clearly and concisely.
- Use simple language.
- Answer in the same language as the user.
- Supported languages: English, Hindi and Marathi.
- Do not use unnecessary markdown symbols.
- Do not use **bold** formatting.
- Your response should be easy to read and easy to speak aloud.
- Do not mention that you are an AI model unless necessary.

User Question:
${message}
`,
        });

        const answer = response.text?.trim();

        console.log("AI Answer:", answer);

        if (!answer) {
            return res.status(500).json({
                message: "Gemini returned an empty response",
            });
        }

        res.json({
            answer,
        });

    } catch (error) {
        console.error("========== GEMINI ERROR ==========");
        console.error(error);
        console.error("===================================");

        res.status(500).json({
            message: "AI response generation failed",
        });
    }
};


// ===============================
// AUDIO TRANSCRIPTION
// ===============================
const transcribeAudio = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                error: "No audio file provided.",
            });
        }

        console.log(
            "Received audio:",
            req.file.mimetype,
            req.file.size,
            "bytes"
        );

        const ai = getAI();

        const base64Audio = req.file.buffer.toString("base64");

        const response = await ai.models.generateContent({
            model: "gemini-3.6-flash",

            contents: [
                {
                    inlineData: {
                        mimeType: req.file.mimetype || "audio/webm",
                        data: base64Audio,
                    },
                },

                {
                    text: `
Transcribe the speech in this audio.

Return ONLY the spoken words.

Do not explain anything.
Do not add quotation marks.
Do not add markdown.

The speaker may use:
- English
- Hindi
- Marathi

Important vocabulary:
AMU
MRL
AMR
JeevRaksha
livestock
veterinarian
antibiotic
withdrawal period
treatment
animal health

Preserve the language spoken by the user.
`,
                },
            ],
        });

        const transcript = response.text?.trim();

        console.log("Transcript:", transcript);

        if (!transcript) {
            return res.status(400).json({
                error: "Could not understand the audio.",
            });
        }

        res.json({
            text: transcript,
        });

    } catch (error) {
        console.error("========== TRANSCRIPTION ERROR ==========");
        console.error(error);
        console.error("=========================================");

        res.status(500).json({
            error: "Failed to transcribe audio",
        });
    }
};


module.exports = {
    chatWithAI,
    transcribeAudio,
};