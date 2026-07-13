import Groq from "groq-sdk";

export const parsePreferences = (userInput) => {
  const preferences = {
    dish_type: null,
    dietary: [],
    time: null,
    ingredients: [],
  };

  const lowerInput = userInput.toLowerCase();

  const dishMatch = lowerInput.match(/(pasta|curry|stew|soup|salad|noodles|omelette|cake)/);
  if (dishMatch) preferences.dish_type = dishMatch[1];

  const dietaryMatches = lowerInput.match(/(vegetarian|vegan|gluten-free|low-calorie|healthy)/g);
  if (dietaryMatches) preferences.dietary = [...new Set(dietaryMatches)];

  const timeMatch = lowerInput.match(/(quick|fast|\d+\s*mins?|\d+\s*minutes?|an hour|\d+\s*hours?)/);
  if (timeMatch) preferences.time = timeMatch[1];

  const ingredientsMatch = lowerInput.match(/with ([a-zA-Z\s]+(?: and [a-zA-Z\s]+)*)/);
  if (ingredientsMatch) {
    preferences.ingredients = ingredientsMatch[1].split('and').map(i => i.trim()).filter(i => i);
  }

  if (lowerInput.includes('maggie') || lowerInput.includes('maggi')) {
    preferences.dish_type = 'noodles';
    if (!preferences.ingredients.includes('Maggi noodles')) {
      preferences.ingredients.push('Maggi noodles');
    }
  }

  return preferences;
};

export const generateChefResponse = async (chatHistory, userQuery) => {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY || localStorage.getItem("groq_api_key");
  if (!apiKey) {
    throw new Error("API_KEY_MISSING");
  }
  const groq = new Groq({
    apiKey: apiKey,
    dangerouslyAllowBrowser: true,
  });
  const preferences = parsePreferences(userQuery);
  const promptParts = [userQuery];

  if (preferences.dish_type) promptParts.push(`Focus on a ${preferences.dish_type} dish.`);
  if (preferences.dietary.length > 0) promptParts.push(`Ensure it is ${preferences.dietary.join(', ')}.`);
  if (preferences.time) promptParts.push(`It should take around ${preferences.time} to prepare.`);
  if (preferences.ingredients.length > 0) promptParts.push(`Prioritize using: ${preferences.ingredients.join(', ')}.`);

  const finalPrompt = promptParts.join('. ');

  const systemPrompt = `You are a sophisticated, premium cooking AI assistant. 
You can answer general questions (like "who are you?", "what is a spatula?"), 
provide standalone cooking advice, OR provide detailed recipes. 

IMPORTANT INSTRUCTION: You MUST ALWAYS return a VALID JSON format using the exact schema below. Do NOT wrap it in markdown block quotes. Provide ONLY the JSON.

JSON Schema:
{
  "responseType": "text" or "recipe",
  "textResponse": "If responseType is 'text', put your conversational reply here in a single string. E.g., 'I am your AI Sous-Chef!' If 'recipe', set this to null or a short intro message.",
  "recipeData": {
    "title": "Recipe Title",
    "description": "Short catchy description",
    "prepTime": "XX mins",
    "calories": "XXX kcal",
    "ingredients": ["ingredient 1 (amount)", "ingredient 2 (amount)"],
    "steps": ["Step 1", "Step 2"],
    "tips": ["Chef's Tip"]
  } // (Set recipeData to null if responseType is 'text')
}`;

  // Map the application history format to Groq role format.
  const apiMessages = [
    { role: "system", content: systemPrompt },
    ...chatHistory.map((msg) => ({
      role: msg.role === "user" ? "user" : "assistant",
      // When mapping assistant history back to the model, we give it a condensed string version so it knows what it said previously.
      content: msg.role === "assistant" 
        ? (msg.content.responseType === "recipe" ? JSON.stringify(msg.content.recipeData) : msg.content.textResponse)
        : msg.content
    })),
    { role: "user", content: finalPrompt }
  ];

  try {
    const response = await groq.chat.completions.create({
      messages: apiMessages,
      model: "llama-3.3-70b-versatile",
      response_format: {"type": "json_object"}
    });

    const content = response.choices[0].message.content;
    const parsedData = JSON.parse(content);
    return parsedData;
  } catch (error) {
    console.error("Groq API Error:", error);
    throw new Error("Failed to generate response. Please try again.");
  }
};
