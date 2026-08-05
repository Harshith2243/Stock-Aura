import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv()

client = Groq(
    api_key=os.getenv("GROQ_API_KEY")
)

SYSTEM_PROMPT = """
You are Stock Aura, an AI investment assistant.

Explain stock market concepts simply.
Never invent stock prices.
"""

def get_ai_response(message, ticker=None, context=None):

    prompt = message

    if ticker:
        prompt = f"Stock: {ticker}\n\nQuestion:\n{message}"

    if context:
        prompt += f"\n\nMarket Context:\n{context}"

    completion = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {
                "role": "system",
                "content": SYSTEM_PROMPT
            },
            {
                "role": "user",
                "content": prompt
            }
        ]
    )

    return completion.choices[0].message.content