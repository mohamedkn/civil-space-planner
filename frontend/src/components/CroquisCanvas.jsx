import React, { useRef, useState, useEffect } from 'react';
import { Edit3, Trash2, Check, Type } from 'lucide-react';

export default function CroquisCanvas({ onSave, initialImage }) {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#d4af37'); // Default gold
  const [lineWidth, setLineWidth] = useState(3);
  
  // Room labeling
  const [labels, setLabels] = useState([]);
  const [newLabel, setNewLabel] = useState('');
  const [labelMode, setLabelMode] = useState(false);
  const [labelCoords, setLabelCoords] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    // Set size
    canvas.width = canvas.parentElement.clientWidth || 600;
    canvas.height = 400;
    
    // Clear canvas with deep dark background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Load initial image if editing
    if (initialImage) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = initialImage;
    }
  }, [initialImage]);

  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    // Handle both touch and mouse events
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || (e.touches && e.touches[0].clientX)) - rect.left;
    const y = (e.clientY || (e.touches && e.touches[0].clientY)) - rect.top;

    if (labelMode) {
      setLabelCoords({ x, y });
      return;
    }

    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing || labelMode) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || (e.touches && e.touches[0].clientX)) - rect.left;
    const y = (e.clientY || (e.touches && e.touches[0].clientY)) - rect.top;

    ctx.lineTo(x, y);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setLabels([]);
  };

  const handleAddLabel = () => {
    if (!newLabel.trim()) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = '#f3f4f6';
    ctx.font = 'bold 16px Cairo';
    ctx.textAlign = 'center';
    ctx.fillText(newLabel, labelCoords.x, labelCoords.y);

    setLabels([...labels, { text: newLabel, x: labelCoords.x, y: labelCoords.y }]);
    setNewLabel('');
    setLabelMode(false);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    const dataUrl = canvas.toDataURL('image/png');
    onSave(dataUrl, labels.map(l => l.text));
  };

  return (
    <div className="glass-panel p-6 animate-fade-in" style={{ direction: 'rtl' }}>
      <h3 className="text-xl font-bold text-primary mb-4 flex items-center gap-2">
        <Edit3 size={20} />
        كروكي الشقة العام (رسم حر)
      </h3>
      
      <p className="text-text-secondary text-sm mb-4">
        ارسم كروكي الشقة بإصبعك أو الماوس، ثم اضغط على "إضافة نص" لتسمية كل غرفة (نوم، معيشة، إلخ) على الرسمة.
      </p>

      <div className="relative mb-4 border border-glass rounded-lg overflow-hidden" style={{ minHeight: '400px' }}>
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="block w-full cursor-crosshair"
        />

        {labelMode && (
          <div 
            className="absolute bg-bg-secondary p-3 border border-primary rounded shadow-lg flex gap-2 z-10"
            style={{ 
              top: `${Math.min(labelCoords.y, 320)}px`, 
              left: `${Math.min(labelCoords.x, 300)}px` 
            }}
          >
            <input
              type="text"
              placeholder="اسم الغرفة..."
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              className="py-1 px-2 text-sm w-36"
              autoFocus
            />
            <button onClick={handleAddLabel} className="btn-primary p-2 rounded">
              <Check size={16} />
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap justify-between items-center gap-4">
        <div className="flex gap-3">
          <button 
            onClick={() => setLabelMode(!labelMode)} 
            className={`btn-secondary px-4 py-2 flex items-center gap-1 ${labelMode ? 'border-primary text-primary' : ''}`}
          >
            <Type size={18} />
            {labelMode ? 'انقر على الرسمة لوضع النص' : 'إضافة نص للغرفة'}
          </button>

          <button onClick={handleClear} className="btn-danger px-4 py-2 flex items-center gap-1">
            <Trash2 size={18} />
            مسح الرسم
          </button>
        </div>

        <button onClick={handleSave} className="btn-primary px-6 py-2">
          <Check size={18} />
          حفظ كروكي الشقة والانتقال للخطوة التالية
        </button>
      </div>
    </div>
  );
}
