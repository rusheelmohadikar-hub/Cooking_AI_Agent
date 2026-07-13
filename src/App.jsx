import { useState, useRef, useEffect } from 'react';
import { ChefHat, Clock, Flame, Send, Sparkles, List, Lightbulb, ShoppingCart, User, Bot } from 'lucide-react';
import { generateChefResponse } from './services/groqApi';
import './App.css';

function App() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [apiKey, setApiKey] = useState(localStorage.getItem('groq_api_key') || '');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [history, loading]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    const userQuery = query.trim();
    setQuery('');
    setLoading(true);
    
    // Add user message to state
    setHistory((prev) => [...prev, { role: 'user', content: userQuery }]);

    try {
      // Pass the current state (before this update finishes) + the new userQuery
      const data = await generateChefResponse(history, userQuery);
      setHistory((prev) => [...prev, { role: 'assistant', content: data }]);
    } catch (err) {
      const isMissingKey = err.message === 'API_KEY_MISSING';
      setHistory((prev) => [
        ...prev,
        { 
          role: 'assistant', 
          content: { 
            responseType: 'error', 
            textResponse: isMissingKey 
              ? 'Groq API Key is missing! Please configure it in the settings at the top right of the page.' 
              : err.message || 'Failed to generate response. Please try again.' 
          } 
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <div className="header-main">
          <h1>AI Sous-Chef <Sparkles size={28} style={{ display: 'inline', color: 'var(--primary)' }} /></h1>
          <p>Your premium intelligent culinary assistant.</p>
        </div>
        
        {!import.meta.env.VITE_GROQ_API_KEY && (
          <div className="api-key-container">
            <button 
              type="button"
              className="key-settings-btn" 
              onClick={() => setShowKeyInput(!showKeyInput)}
              title="Configure API Key"
            >
              <Lightbulb size={18} style={{ marginRight: '5px' }} />
              {apiKey ? 'API Key Configured' : 'Configure API Key'}
            </button>
            
            {showKeyInput && (
              <div className="api-key-dropdown animate-fade-in">
                <input
                  type="password"
                  placeholder="Enter Groq API Key (gsk_...)"
                  value={apiKey}
                  onChange={(e) => {
                    setApiKey(e.target.value);
                    localStorage.setItem('groq_api_key', e.target.value);
                  }}
                  className="api-key-input"
                />
                <p className="api-key-help">
                  Get your free key from the <a href="https://console.groq.com/" target="_blank" rel="noopener noreferrer">Groq Console</a>.
                </p>
              </div>
            )}
          </div>
        )}
      </header>

      <div className="messages-container">
        {history.length === 0 && !loading && (
          <div className="empty-state animate-fade-in">
            <ChefHat size={48} style={{ color: 'var(--primary)', marginBottom: '1rem', opacity: 0.8 }} />
            <p>Tell me what you'd like to cook! Ask me for a recipe, request adjustments, or just say hello.</p>
          </div>
        )}

        {history.map((msg, index) => {
          if (msg.role === 'user') {
            return (
              <div key={index} className="message user-message animate-fade-in">
                <div className="message-bubble">
                  <User size={18} className="icon-user" />
                  <p>{msg.content}</p>
                </div>
              </div>
            );
          }

          if (msg.role === 'assistant') {
            const data = msg.content;
            
            if (data.responseType === 'error') {
              return (
                <div key={index} className="message error-message animate-fade-in">
                   <p>{data.textResponse}</p>
                </div>
              );
            }

            if (data.responseType === 'text') {
               return (
                  <div key={index} className="message ai-text-message animate-fade-in">
                    <div className="message-bubble ai-bubble">
                       <Bot size={18} className="icon-ai" />
                       <p>{data.textResponse}</p>
                    </div>
                  </div>
               );
            }

            if (data.responseType === 'recipe' && data.recipeData) {
              const recipe = data.recipeData;
              return (
                <div key={index} className="message recipe-message animate-fade-in">
                  
                  {data.textResponse && (
                    <div className="message-bubble ai-bubble" style={{ marginBottom: '1rem', padding: '1rem 1.5rem', display: 'flex', gap: '0.8rem', background: 'rgba(139, 92, 246, 0.1)', border: '1px solid rgba(139, 92, 246, 0.2)' }}>
                      <Bot size={18} className="icon-ai" />
                      <p>{data.textResponse}</p>
                    </div>
                  )}

                  <div className="recipe-card">
                    <div className="recipe-header">
                      <h2 className="recipe-title">{recipe.title || "Custom Recipe"}</h2>
                      <p className="recipe-desc">{recipe.description}</p>
                      <div className="recipe-meta">
                        <div className="meta-item">
                          <Clock size={16} />
                          <span>{recipe.prepTime || "N/A"}</span>
                        </div>
                        <div className="meta-item">
                          <Flame size={16} />
                          <span>{recipe.calories || "N/A"}</span>
                        </div>
                      </div>
                    </div>

                    <div className="recipe-content">
                      <div className="ingredients-section">
                        <h3 className="section-title">
                          <ShoppingCart size={18} /> Ingredients
                        </h3>
                        <ul className="ingredients-list">
                          {recipe.ingredients && recipe.ingredients.map((ing, idx) => (
                            <li key={idx}>{ing}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="steps-section">
                        <h3 className="section-title">
                          <List size={18} /> Instructions
                        </h3>
                        <ol className="steps-list">
                          {recipe.steps && recipe.steps.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ol>

                        {recipe.tips && recipe.tips.length > 0 && (
                          <div className="tips-section">
                            <h4><Lightbulb size={16} /> Chef's Tips</h4>
                            {recipe.tips.map((tip, idx) => (
                              <p key={idx}>{tip}</p>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            }
          }

          return null;
        })}

        {loading && (
          <div className="message recipe-message animate-fade-in">
             <div className="loading-container">
               <div className="spinner"></div>
               <p>Crafting response...</p>
             </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="input-section">
        <form onSubmit={handleSubmit} className="input-form">
          <ChefHat style={{ color: 'var(--text-muted)', marginLeft: '10px' }} size={24} />
          <input
            type="text"
            className="input-field"
            placeholder="E.g., Can you swap the eggs for tofu? or How many calories is an avocado?"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={loading}
          />
          <button type="submit" className="submit-btn" disabled={loading || !query.trim()}>
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}

export default App;
