import { useState, useEffect, useRef } from "react";
import axios from "axios";

function ChatBot() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        {
            sender: "bot",
            text: "Hello! I am your TicketHub Assistant. Ask me about available movies, ticket bookings, seat counts, cancellation policies, or recommendations!"
        }
    ]);
    const [inputValue, setInputValue] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    
    const messagesEndRef = useRef(null);

    // Auto scroll to bottom when messages or loading state changes
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading]);

    const handleSend = async (e) => {
        if (e) e.preventDefault();
        const trimmedMessage = inputValue.trim();
        if (!trimmedMessage) return;

        // Add user message to history
        setMessages((prev) => [...prev, { sender: "user", text: trimmedMessage }]);
        setInputValue("");
        setIsLoading(true);

        // Fetch user from localStorage
        let userId = null;
        try {
            const userStr = localStorage.getItem("user");
            if (userStr) {
                const parsedUser = JSON.parse(userStr);
                userId = parsedUser.userId || null;
            }
        } catch (err) {
            console.error("Error reading user from localStorage:", err);
        }

        try {
            const response = await axios.post("http://localhost:5000/chat", {
                userId,
                message: trimmedMessage
            });

            setMessages((prev) => [
                ...prev,
                { sender: "bot", text: response.data.reply || "No reply received." }
            ]);
        } catch (error) {
            console.error("Chat API error:", error);
            setMessages((prev) => [
                ...prev,
                { sender: "bot", text: "Sorry, I am having trouble connecting to the server. Please try again." }
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="chatbot-wrapper">
            {/* Floating Bubble Button */}
            <button 
                className={`chatbot-toggle-btn ${isOpen ? "active" : ""}`} 
                onClick={() => setIsOpen(!isOpen)}
                title="Chat with Assistant"
            >
                {isOpen ? "✕" : "💬"}
            </button>

            {/* Chat Window Panel */}
            {isOpen && (
                <div className="chatbot-window">
                    {/* Header */}
                    <div className="chatbot-header">
                        <div className="chatbot-header-info">
                            <span className="chatbot-header-dot"></span>
                            <h4>TicketHub AI Assistant</h4>
                        </div>
                        <button className="chatbot-close-btn" onClick={() => setIsOpen(false)}>✕</button>
                    </div>

                    {/* Messages Body */}
                    <div className="chatbot-messages">
                        {messages.map((msg, index) => (
                            <div key={index} className={`chatbot-msg-row ${msg.sender === "user" ? "user" : "bot"}`}>
                                <div className="chatbot-msg-bubble">
                                    {msg.text}
                                </div>
                            </div>
                        ))}
                        {isLoading && (
                            <div className="chatbot-msg-row bot">
                                <div className="chatbot-msg-bubble loading-bubble">
                                    <span className="dot"></span>
                                    <span className="dot"></span>
                                    <span className="dot"></span>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input Footer */}
                    <form onSubmit={handleSend} className="chatbot-input-form">
                        <input
                            type="text"
                            placeholder="Type a message..."
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            disabled={isLoading}
                        />
                        <button type="submit" className="chatbot-send-btn" disabled={isLoading || !inputValue.trim()}>
                            Send
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
}

export default ChatBot;
