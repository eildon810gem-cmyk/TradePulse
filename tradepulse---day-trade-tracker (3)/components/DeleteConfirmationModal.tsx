import React from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';

interface DeleteConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  isBulk?: boolean;
  count?: number;
}

export const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({
  isOpen, onClose, onConfirm, title, message, isBulk, count
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-[70] p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl relative overflow-hidden ring-1 ring-white/10 transform scale-100 animate-in zoom-in-95 duration-200">
        <div className="p-6 text-center">
           <div className="w-16 h-16 bg-rose-500/20 rounded-full flex items-center justify-center mx-auto mb-4 ring-4 ring-rose-500/10">
              <AlertTriangle size={32} className="text-rose-500" />
           </div>
           <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
           <p className="text-slate-400 mb-8 leading-relaxed text-sm">
             {message}
           </p>
           
           <div className="flex gap-3">
              <button 
                onClick={onClose}
                className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl transition-colors border border-slate-700"
              >
                Cancel
              </button>
              <button 
                onClick={onConfirm}
                className="flex-1 px-4 py-3 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl shadow-lg shadow-rose-900/20 flex items-center justify-center gap-2 transition-all transform active:scale-[0.98] border border-rose-500/50"
              >
                <Trash2 size={18} />
                Delete {isBulk && count ? `(${count})` : ''}
              </button>
           </div>
        </div>
      </div>
    </div>
  );
};