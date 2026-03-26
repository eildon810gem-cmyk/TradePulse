import React, { useMemo } from 'react';
import { Trade } from '../types';
import { Copy, Table } from 'lucide-react';

interface MonthlySheetsProps {
  trades: Trade[];
}

interface MonthlySummary {
  symbol: string;
  month: string;
  avgBuyPrice: number;
  avgSellPrice: number | null;
  totalQuantity: number;
  totalProfit: number;
  tradeCount: number;
  buyFormula: string;
  sellFormula: string;
}

export const MonthlySheets: React.FC<MonthlySheetsProps> = ({ trades }) => {
  const monthlyData = useMemo(() => {
    const groups: Record<string, Trade[]> = {};

    trades.forEach(trade => {
      const month = trade.date.substring(0, 7); // YYYY-MM
      const key = `${trade.symbol}-${month}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(trade);
    });

    const summaries: MonthlySummary[] = Object.entries(groups).map(([key, groupTrades]) => {
      // Key is symbol-month, but symbol might contain hyphens? 
      // Actually symbols usually don't, but let's be safe.
      const lastHyphenIndex = key.lastIndexOf('-');
      const symbol = key.substring(0, lastHyphenIndex);
      const month = key.substring(lastHyphenIndex + 1);
      
      let totalBuyCost = 0;
      let totalSellValue = 0;
      let totalBuyQuantity = 0;
      let totalSellQuantity = 0;
      let totalProfit = 0;

      const buyParts: string[] = [];
      const sellParts: string[] = [];
      const buyQtyParts: number[] = [];
      const sellQtyParts: number[] = [];

      groupTrades.forEach(t => {
        totalBuyCost += t.buyPrice * t.quantity;
        totalBuyQuantity += t.quantity;
        buyParts.push(`${t.buyPrice}*${t.quantity}`);
        buyQtyParts.push(t.quantity);
        
        const sellPrice = t.sellPrice;
        const isSold = sellPrice !== null && sellPrice !== undefined && sellPrice !== '';
        
        if (isSold) {
          const numericSellPrice = Number(sellPrice);
          totalSellValue += numericSellPrice * t.quantity;
          totalSellQuantity += t.quantity;
          totalProfit += (numericSellPrice - t.buyPrice) * t.quantity;
          sellParts.push(`${numericSellPrice}*${t.quantity}`);
          sellQtyParts.push(t.quantity);
        }
      });

      return {
        symbol,
        month,
        avgBuyPrice: totalBuyQuantity > 0 ? totalBuyCost / totalBuyQuantity : 0,
        avgSellPrice: totalSellQuantity > 0 ? totalSellValue / totalSellQuantity : null,
        totalQuantity: totalBuyQuantity,
        totalProfit,
        tradeCount: groupTrades.length,
        buyFormula: totalBuyQuantity > 0 ? `=(${buyParts.join('+')})/(${buyQtyParts.join('+')})` : '',
        sellFormula: totalSellQuantity > 0 ? `=(${sellParts.join('+')})/(${sellQtyParts.join('+')})` : ''
      };
    });

    // Sort by month desc, then symbol asc
    return summaries.sort((a, b) => {
      if (b.month !== a.month) return b.month.localeCompare(a.month);
      return a.symbol.localeCompare(b.symbol);
    });
  }, [trades]);

  const copyToClipboard = () => {
    const header = "Month\tTicker\tAvg Buy Price (Value)\tAvg Buy Price (Formula)\tAvg Sell Price (Value)\tAvg Sell Price (Formula)\tTotal Qty\tTotal Profit\n";
    const rows = monthlyData.map(d => 
      `${d.month}\t${d.symbol}\t${d.avgBuyPrice.toFixed(2)}\t${d.buyFormula}\t${d.avgSellPrice?.toFixed(2) || '0.00'}\t${d.sellFormula}\t${d.totalQuantity}\t${d.totalProfit.toFixed(2)}`
    ).join('\n');
    
    navigator.clipboard.writeText(header + rows);
    alert("Copied to clipboard with formulas! You can now paste this directly into Google Sheets.");
  };

  return (
    <div className="bg-slate-800/40 rounded-2xl border border-slate-800 overflow-hidden backdrop-blur-sm animate-in fade-in duration-500">
      <div className="p-6 border-b border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Table size={20} className="text-emerald-400" />
            Monthly Aggregation
          </h3>
          <p className="text-sm text-slate-400">Grouped by ticker and month for easy spreadsheet import</p>
        </div>
        <button 
          onClick={copyToClipboard}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-medium transition-all shadow-lg shadow-emerald-600/20"
        >
          <Copy size={16} />
          Copy for Google Sheets
        </button>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wider">
              <th className="px-6 py-4 font-semibold">Month</th>
              <th className="px-6 py-4 font-semibold">Ticker</th>
              <th className="px-6 py-4 font-semibold text-right">Avg Buy Price (Formula)</th>
              <th className="px-6 py-4 font-semibold text-right">Avg Sell Price (Formula)</th>
              <th className="px-6 py-4 font-semibold text-right">Total Qty</th>
              <th className="px-6 py-4 font-semibold text-right">Net Profit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {monthlyData.map((row) => (
              <tr key={`${row.symbol}-${row.month}`} className="hover:bg-slate-800/30 transition-colors group">
                <td className="px-6 py-4 text-sm font-medium text-slate-300">{row.month}</td>
                <td className="px-6 py-4">
                  <span className="bg-slate-800 text-white px-2 py-1 rounded text-xs font-bold border border-slate-700">
                    {row.symbol}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-right font-mono text-slate-400">
                  <div className="max-w-[200px] overflow-hidden text-ellipsis whitespace-nowrap" title={row.buyFormula}>
                    {row.buyFormula}
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-right font-mono text-slate-400">
                  <div className="max-w-[200px] overflow-hidden text-ellipsis whitespace-nowrap" title={row.sellFormula}>
                    {row.sellFormula || '—'}
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-right text-slate-400">
                  {row.totalQuantity}
                </td>
                <td className={`px-6 py-4 text-sm text-right font-bold font-mono ${row.totalProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {row.totalProfit >= 0 ? '+' : ''}{row.totalProfit.toFixed(2)}
                </td>
              </tr>
            ))}
            {monthlyData.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                  No trade data available for aggregation.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
