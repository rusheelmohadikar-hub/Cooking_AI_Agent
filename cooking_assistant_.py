import re # For basic preference extraction
from groq import Groq
from google.colab import userdata # Used to securely store your API key

# Configure the API key.
# Try to get it from Colab's userdata secrets first, then fallback to environment variables.
try:
    GROQ_API_KEY = userdata.get('GROQ_API_KEY')
except Exception:
    import os
    GROQ_API_KEY = os.environ.get('GROQ_API_KEY') or 'YOUR_GROQ_API_KEY_HERE'

client = Groq(api_key=GROQ_API_KEY)

print("Groq API client configured successfully!")

"""```markdown
## Initialize the Generative Model

We'll use a `gemini-pro` model for general conversational capabilities.
```
"""

# Groq client is initialized in the previous cell.
# No need for a separate model initialization step here for Groq's chat completions.

print("Groq client ready for chat interactions.")

"""```markdown
## Core Functionality: Understanding User Input and Recipe Recommendation

This section will implement a basic conversational flow to understand user preferences and suggest recipes.
```
"""

def get_groq_response(prompt):
    try:
        # Groq API uses a messages list for chat completions
        response = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "You are a sophisticated cooking AI assistant with access to a vast database of recipes. Your goal is to suggest a recipe based on the user's request and provide step-by-step instructions. Be creative and helpful. If the user mentions a brand or a general food item, try to interpret it in a culinary context to suggest a relevant dish. Provide the recipe name, a clear ingredients list, and clear, concise, numbered step-by-step instructions."
                },
                {
                    "role": "user",
                    "content": prompt,
                }
            ],
            model="llama-3.1-8b-instant", # Updated to a currently supported Groq model
        )
        return response.choices[0].message.content
    except Exception as e:
        return f"An error occurred: {e}"

def parse_preferences(user_input):
    preferences = {
        'dish_type': None,
        'dietary': [],
        'time': None,
        'ingredients': []
    }

    # Simple keyword extraction (can be improved with NLU)
    if re.search(r'pasta|curry|stew|soup|salad|noodles', user_input, re.IGNORECASE):
        preferences['dish_type'] = re.search(r'(pasta|curry|stew|soup|salad|noodles)', user_input, re.IGNORECASE).group(1)
    if re.search(r'vegetarian|vegan|gluten-free|low-calorie', user_input, re.IGNORECASE):
        preferences['dietary'].append(re.search(r'(vegetarian|vegan|gluten-free|low-calorie)', user_input, re.IGNORECASE).group(1))
    if re.search(r'quick|fast|10 minutes|30 minutes|hour', user_input, re.IGNORECASE):
        preferences['time'] = re.search(r'(quick|fast|\d+ minutes|hour)', user_input, re.IGNORECASE).group(1)
    if re.search(r'with (\w+(?: and \w+)*)', user_input, re.IGNORECASE):
        ingredients_str = re.search(r'with (\w+(?: and \w+)*)', user_input, re.IGNORECASE).group(1)
        preferences['ingredients'] = [ing.strip() for ing in ingredients_str.split(' and ')]
    # Add more specific ingredient parsing for common items if needed
    if re.search(r'maggie', user_input, re.IGNORECASE):
        if 'noodles' not in preferences['dish_type'] if preferences['dish_type'] else True:
            preferences['dish_type'] = 'noodles'
        if 'maggie' not in preferences['ingredients']:
            preferences['ingredients'].append('Maggi noodles')

    return preferences

def generate_recipe_suggestion(user_query):
    # Parse preferences to extract structured info, which can then guide the LLM
    preferences = parse_preferences(user_query)

    # Construct a prompt that leverages both the raw query and parsed preferences
    prompt_parts = [user_query]

    if preferences['dish_type']:
        if preferences['dish_type'] == 'noodles' and 'Maggi noodles' in preferences['ingredients']:
            prompt_parts.append(f"Specifically for {preferences['ingredients'][preferences['ingredients'].index('Maggi noodles')]}.")
        else:
            prompt_parts.append(f"Focus on a {preferences['dish_type']} dish.")
    if preferences['dietary']:
        prompt_parts.append(f"Ensure it is {', '.join(preferences['dietary'])}.")
    if preferences['time']:
        prompt_parts.append(f"It should be {preferences['time']} to prepare.")
    if preferences['ingredients'] and not (preferences['dish_type'] == 'noodles' and 'Maggi noodles' in preferences['ingredients']):
        # Avoid duplicating Maggi noodles if already handled by dish_type
        prompt_parts.append(f"Prioritize using {', '.join(preferences['ingredients'])}.")

    # Pass the combined user query and extracted preferences to the Groq model
    final_prompt = ". ".join(prompt_parts).strip()
    return get_groq_response(final_prompt)

# Real-time Interaction Loop
print("Welcome to your Cooking AI Assistant! How can I help you today? (Type 'exit' or 'quit' to end)")

while True:
    user_query = input("User: ")
    if user_query.lower() in ['exit', 'quit']:
        print("AI Assistant: Goodbye!")
        break

    # The generate_recipe_suggestion now takes the raw user_query directly
    suggested_recipe = generate_recipe_suggestion(user_query)
    print("AI Assistant (Recipe Suggestion):\n" + suggested_recipe)

"""```markdown
## Future Enhancements for the Cooking AI Assistant

To fully realize the vision of the Cooking AI Agent, here are the next steps to consider:

*   **Step-by-Step Cooking Guidance**: Implement a more robust system for interactive instructions, timers, and tips based on the current step.
*   **Ingredient Management**: Develop a system to track user's available ingredients and suggest missing ones. This might involve a small database or persistent storage.
*   **Personalization (Learning Agent)**: Store user feedback and preferences to refine future recommendations. This could involve user profiles and preference models.
*   **Voice Interaction**: Integrate with voice recognition APIs for hands-free operation.
*   **Nutrition & Health Suggestions**: Add functionality to provide nutritional information for suggested recipes.
*   **Error Handling / Smart Tips**: Implement logic to detect potential cooking errors (if feasible from text input) and offer corrective advice.
*   **Advanced Features**: Explore image recognition for ingredients, smart kitchen device integration, grocery auto-ordering, and multi-language support.
```
"""

# To store your Groq API key securely, use Colab's userdata secrets.
# Name the secret 'GROQ_API_KEY' and set its value.