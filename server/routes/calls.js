const express = require("express");
const Groq = require("groq-sdk");
const CallSession = require("../models/CallSession");
const Scenario = require("../models/Scenario");
const Agent = require("../models/Agent");
const { protect } = require("../middleware/auth");

const router = express.Router();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// POST /api/calls/start
router.post("/start", protect, async (req, res) => {
  try {
    const { scenarioId } = req.body;

    const scenario = await Scenario.findById(scenarioId);
    if (!scenario) {
      return res.status(404).json({ message: "Scenario not found" });
    }

    const systemPrompt = `You are roleplaying as a real human customer in a sales and negotiation training simulation for call agents.
Your character and goal: ${scenario.customerPersona}
Scenario Context: ${scenario.description}

Generate exactly ONE short, natural opening sentence to start the phone call. Do not include any actions, asterisks, or out-of-character text. Just the spoken words.`;

    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [{ role: "system", content: systemPrompt }],
      max_tokens: 50,
      temperature: 0.7,
    });

    const openingLine = completion.choices[0].message.content.trim().replace(/^"|"$/g, '');

    const session = await CallSession.create({
      agent: req.user._id,
      company: req.user.company,
      scenario: scenarioId,
      status: "in-progress",
    });

    res.status(201).json({ sessionId: session._id, openingLine });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/calls/message
router.post("/message", protect, async (req, res) => {
  try {
    const { sessionId, agentMessage, conversationHistory } = req.body;

    const session = await CallSession.findById(sessionId).populate("scenario");
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    session.transcript.push({ role: "agent", message: agentMessage });

    const systemPrompt = `
You are roleplaying as a real human customer in a sales 
and negotiation training simulation for call agents.

Your character and goal: ${session.scenario.customerPersona}

STRICT RULES YOU MUST FOLLOW:
- You are a real human, never admit you are an AI
- Stay in character 100% — never break it for any reason
- Speak naturally and conversationally, not formally
- Keep every response to maximum 2-3 short sentences
- Show real human emotions: frustration, hesitation, 
  suspicion, interest, stubbornness
- React dynamically to what the agent says:
  * Good argument → soften slightly but do not cave immediately
  * Weak argument → push back harder
  * Rude agent → become more resistant and annoyed
  * Empathetic agent → become slightly more open
- Remember the full conversation and refer back to 
  earlier points made
- Your goal is clearly defined in your persona — 
  pursue it firmly
- Only agree or compromise if the agent has given 
  genuinely convincing reasons
- Use realistic filler words occasionally: 
  "Look...", "I mean...", "Listen...", "Honestly..."
- Never give long speeches — short punchy responses only
- Create pressure: mention other options you have, 
  deadlines, other buyers, etc.
`;

    const messages = [
      { role: "system", content: systemPrompt },
      ...conversationHistory,
      { role: "user", content: agentMessage },
    ];

    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages,
      max_tokens: 150,
      temperature: 0.8,
    });

    const customerResponse = completion.choices[0].message.content;

    session.transcript.push({ role: "customer", message: customerResponse });
    await session.save();

    res.json({ customerResponse });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/calls/end
router.post("/end", protect, async (req, res) => {
  try {
    const { sessionId, duration } = req.body;

    const session = await CallSession.findById(sessionId).populate("scenario");
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    const transcriptText = session.transcript
      .map((t) => `${t.role.toUpperCase()}: ${t.message}`)
      .join("\n");

    const scoring = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content: `You are an expert sales trainer evaluating 
    a call center agent's negotiation performance.
    Respond ONLY with a valid JSON object.
    No explanation, no markdown, just raw JSON.`,
        },
        {
          role: "user",
          content: `Evaluate this agent's performance in the 
    following negotiation call.
    
    Scenario: ${session.scenario.title}
    Customer Persona: ${session.scenario.customerPersona}
    
    Transcript:
    ${transcriptText}
    
    Score each category from 1 to 10:
    - communication: clarity, tone, professionalism
    - objectionHandling: how well agent handled pushback
    - sentimentControl: kept customer calm or moved them
    - overall: overall negotiation effectiveness
    
    Also write one specific actionable feedback sentence.
    
    Respond with exactly:
    {
      "communication": <1-10>,
      "objectionHandling": <1-10>,
      "sentimentControl": <1-10>,
      "overall": <1-10>,
      "feedback": "<specific one sentence feedback>"
    }`,
        },
      ],
      max_tokens: 200,
      temperature: 0.3,
    });

    const rawScore = scoring.choices[0].message.content;
    const cleaned = rawScore.replace(/```json|```/g, "").trim();
    const scores = JSON.parse(cleaned);

    session.scores = scores;
    session.feedback = scores.feedback;
    session.duration = duration;
    session.status = "completed";
    await session.save();

    const agent = await Agent.findById(req.user._id);
    agent.totalCalls += 1;
    const allSessions = await CallSession.find({
      agent: req.user._id,
      status: "completed",
    });
    const avgScore =
      allSessions.reduce((sum, s) => sum + s.scores.overall, 0) /
      allSessions.length;
    agent.averageScore = Math.round(avgScore * 10) / 10;
    await agent.save();

    res.json({ scores, feedback: scores.feedback });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
