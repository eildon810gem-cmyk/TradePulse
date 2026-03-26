import { GoogleGenAI } from "@google/genai";
import { Trade, TradeStats } from '../types';

const MODEL_NAME = 'gemini-2.5-flash';

export const analyzeTrades = async (trades: Trade[], stats: TradeStats): Promise<string> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      return "API Key not configured. Please check your environment settings.";
    }

    const ai = new GoogleGenAI({ apiKey });

    // Prepare data summary to avoid token limits with huge datasets
    const tradeSummary = trades.slice(0, 50).map(t => {
      if (t.sellPrice === null) {
        return {
          symbol: t.symbol,
          status: 'HELD (OPEN)',
          buyPrice: t.buyPrice,
          date: t.date
        };
      }
      return {
        symbol: t.symbol,
        profit: (t.sellPrice - t.buyPrice) * t.quantity,
        percentGain: ((t.sellPrice - t.buyPrice) / t.buyPrice) * 100,
        date: t.date
      };
    });

    const prompt = `
      Act as a professional senior financial analyst. Analyze the following trading performance data.
      
      Global Stats:
      - Total Realized Profit: $${stats.totalProfit.toFixed(2)}
      - Win Rate (Closed Trades): ${stats.winRate.toFixed(1)}%
      - Total Trades (Including Held): ${stats.totalTrades}
      - Open Positions: ${stats.openPositions}
      - Avg Profit/Trade (Closed): $${stats.avgProfitPerTrade.toFixed(2)}

      Recent Trade History (Partial):
      ${JSON.stringify(tradeSummary)}

      Please provide a concise, bulleted analysis:
      1. Performance Summary: Are they profitable on closed trades?
      2. Open Position Analysis: Comment on the volume of held positions if any.
      3. Pattern Recognition: Any specific stocks or behaviors leading to wins or losses?
      4. Strategic Advice: One or two actionable tips to improve based on this data.

      Keep the tone professional, encouraging, but realistic. Format with Markdown.
    `;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: "You are an expert stock market trading coach.",
      }
    });

    return response.text || "Could not generate analysis.";
  } catch (error) {
    console.error("Error analyzing trades:", error);
    return "An error occurred while analyzing your trades. Please try again later.";
  }
};

// Simple in-memory cache for stock prices to avoid redundant API calls
const priceCache: Record<string, { price: number, timestamp: number }> = {};
const CACHE_DURATION = 60000; // 1 minute

export const getStockPrices = async (symbols: string[]): Promise<Record<string, number>> => {
  const now = Date.now();
  const results: Record<string, number> = {};
  const symbolsToFetch: string[] = [];

  // Check cache first
  symbols.forEach(symbol => {
    const cached = priceCache[symbol];
    if (cached && (now - cached.timestamp < CACHE_DURATION)) {
      results[symbol] = cached.price;
    } else {
      symbolsToFetch.push(symbol);
    }
  });

  if (symbolsToFetch.length === 0) return results;

  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) return results;

    const ai = new GoogleGenAI({ apiKey });
    
    // Fetch in batches of 5 to avoid prompt complexity and potential search tool limits
    const BATCH_SIZE = 5;
    for (let i = 0; i < symbolsToFetch.length; i += BATCH_SIZE) {
      const batch = symbolsToFetch.slice(i, i + BATCH_SIZE);
      
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `What are the current live stock prices for the following symbols: ${batch.join(', ')}? 
                   Return the data as a simple JSON-like list of symbol: price.`,
        config: {
          tools: [{googleSearch: {}}],
          responseMimeType: "application/json",
        },
      });

      const text = response.text || "{}";
      try {
        const parsed = JSON.parse(text);
        Object.entries(parsed).forEach(([sym, price]) => {
          const cleanSym = sym.toUpperCase().trim();
          const numericPrice = typeof price === 'string' ? parseFloat(price.replace(/[^0-9.]/g, '')) : Number(price);
          
          if (!isNaN(numericPrice)) {
            results[cleanSym] = numericPrice;
            priceCache[cleanSym] = { price: numericPrice, timestamp: now };
          }
        });
      } catch (e) {
        batch.forEach(symbol => {
          const regex = new RegExp(`${symbol}[:\\s-]+\\$?(\\d{1,3}(?:,\\d{3})*(\\.\\d{2})?)`, 'i');
          const match = text.match(regex);
          if (match) {
            const price = parseFloat(match[1].replace(/,/g, ''));
            results[symbol] = price;
            priceCache[symbol] = { price, timestamp: now };
          }
        });
      }
      
      if (i + BATCH_SIZE < symbolsToFetch.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    return results;
  } catch (error: any) {
    console.error("Error fetching stock prices:", error);
    if (error?.message?.includes('429') || error?.status === 429) {
      console.warn("Gemini API Rate Limit reached. Using cached data where available.");
    }
    return results;
  }
};

export const getStockPrice = async (symbol: string): Promise<{ price: number, text: string } | null> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) return null;

    const ai = new GoogleGenAI({ apiKey });
    
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `What is the current live stock price of ${symbol}? Return the price clearly.`,
      config: {
        tools: [{googleSearch: {}}],
      },
    });

    const text = response.text || "";
    // Simple regex to find a price pattern like $123.45 or 123.45
    const priceMatch = text.match(/\$?(\d{1,3}(?:,\d{3})*(\.\d{2})?)/);
    
    if (priceMatch) {
        const priceStr = priceMatch[1].replace(/,/g, '');
        const price = parseFloat(priceStr);
        return { price, text };
    }
    
    return null;
  } catch (error) {
    console.error("Error fetching stock price:", error);
    return null;
  }
};