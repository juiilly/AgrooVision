import { askAssistant } from '../services/chatbot.service.js';

export const askChatbot = async (req, res, next) => {
  try {
    const result = await askAssistant(req.body.question || '');
    res.json(result);
  } catch (error) {
    next(error);
  }
};
