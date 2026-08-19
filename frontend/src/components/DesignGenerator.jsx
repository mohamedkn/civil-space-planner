import React, { useState } from 'react';
import { Sparkles, RefreshCw, Send, Grid, Layers, Compass, List, AlertTriangle } from 'lucide-react';
import { api } from '../utils/api';

export default function DesignGenerator({ roomId, roomName, onComplete }) {
  const [loading, setLoading] = useState(false);
  const [design, setDesign] = useState(null);
  const [selectedImage, setSelectedImage] = useState('primary');
  
  // Iterative editing
  const [command, setCommand] = useState('');
  const [editing, setEditing] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const result = await api.generateDesign(roomId);
      setDesign(result);
    } catch (error) {
      console.error(error);
      alert('فشل الاتصال بـ Gemini لتوليد التصميم. تأكد من أن الـ API Key مضاف وصحيح.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendEdit = async (e) => {
    e.preventDefault();
    if (!command.trim()) return;

    setEditing(true);
    try {
      const result = await api.editDesign(roomId, command);
      if (result.success) {
        // Refresh local design layout data
        setDesign({
          ...design,
          elements: result.elements,
          finishes: result.finishes
        });
        setCommand('');
        alert('تم تعديل التصميم وتحديث المواصفات بنجاح!');
      }
    } catch (error) {
      console.error(error);
      alert('فشل في إرسال طلب التعديل.');
    } finally {
      setEditing(false);
    }
  };

  return (
    <div className="glass-panel p-6 animate-fade-in" style={{ direction: 'rtl' }}>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-bold text-primary flex items-center gap-2">
          <Sparkles size={22} className="text-primary animate-pulse" />
          توليد التصميم ثلاثي الأبعاد والتحقق (غرفة: {roomName})
        </h3>
        {design && (
          <button onClick={onComplete} className="btn-primary px-4 py-2">
            تمت المراجعة وحفظ الغرفة
          </button>
        )}
      </div>

      {!design ? (
        <div className="text-center py-16 space-y-6">
          <div className="max-w-md mx-auto bg-bg-secondary/40 p-6 border border-glass rounded-lg">
            <Sparkles size={48} className="mx-auto text-primary mb-4" />
            <h4 className="text-lg font-bold text-text-primary mb-2">جاهز لتوليد التصميم</h4>
            <p className="text-text-secondary text-sm mb-6">
              سيقوم Gemini الآن بتحليل الصور والأبعاد المدخلة وتوزيع الأثاث بالملي في الغرفة مع حساب الكميات بدقة.
            </p>
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="btn-primary w-full py-3 text-md flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <RefreshCw className="animate-spin" size={20} />
                  جاري تشغيل محرك Gemini والتحقق...
                </>
              ) : (
                <>
                  <Sparkles size={20} />
                  ابدأ توليد التصميم وحساب الكميات
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Panel: Visual Renderings (Multi-angle) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="relative aspect-video rounded-xl overflow-hidden border border-glass bg-black shadow-lg">
              <img
                src={
                  selectedImage === 'primary' ? design.images.primary :
                  selectedImage === 'north' ? design.images.north :
                  selectedImage === 'east' ? design.images.east :
                  selectedImage === 'south' ? design.images.south : design.images.west
                }
                alt="Render Preview"
                className="w-full h-full object-cover transition-opacity duration-300"
              />
              
              <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md px-3 py-1 rounded text-xs border border-glass text-primary font-bold">
                زاوية العرض: {
                  selectedImage === 'primary' ? 'الرئيسية' :
                  selectedImage === 'north' ? 'شمال' :
                  selectedImage === 'east' ? 'شرق' :
                  selectedImage === 'south' ? 'جنوب' : 'غرب'
                }
              </div>
            </div>

            {/* Selector buttons for angles */}
            <div className="grid grid-cols-5 gap-2">
              {['primary', 'north', 'east', 'south', 'west'].map((angle) => (
                <button
                  key={angle}
                  onClick={() => setSelectedImage(angle)}
                  className={`py-2 px-1 text-xs rounded border transition font-semibold capitalize ${
                    selectedImage === angle
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-glass text-text-secondary hover:bg-bg-secondary'
                  }`}
                >
                  {
                    angle === 'primary' ? 'الرئيسية' :
                    angle === 'north' ? 'الشمال' :
                    angle === 'east' ? 'الشرق' :
                    angle === 'south' ? 'الجنوب' : 'الغرب'
                  }
                </button>
              ))}
            </div>

            {/* Interactive Editing */}
            <div className="bg-bg-secondary/40 p-4 border border-glass rounded-lg">
              <h4 className="text-sm font-semibold text-text-primary mb-2">تعديل التصميم تفاعلياً (الذاكرة البصرية)</h4>
              <form onSubmit={handleSendEdit} className="flex gap-2">
                <input
                  type="text"
                  placeholder="أدخل طلب التعديل (مثال: كبّر الدولاب، غير الأرضية لبورسلين بيج...)"
                  value={command}
                  onChange={(e) => setCommand(e.target.value)}
                  className="flex-1"
                  disabled={editing}
                />
                <button
                  type="submit"
                  disabled={editing || !command.trim()}
                  className="btn-primary px-4 py-2"
                >
                  {editing ? <RefreshCw className="animate-spin" size={18} /> : <Send size={18} />}
                </button>
              </form>
            </div>
          </div>

          {/* Right Panel: Spec Sheet & Validation */}
          <div className="lg:col-span-5 space-y-6">
            {/* Accuracy Validation Alert */}
            {design.validation && (
              <div className={`p-4 rounded-lg border flex gap-3 ${
                design.validation.valid 
                  ? 'bg-accent/10 border-accent/20 text-accent' 
                  : 'bg-danger/10 border-danger/20 text-color-danger'
              }`}>
                <AlertTriangle size={24} className="shrink-0" />
                <div>
                  <h4 className="font-bold text-sm">حالة فحص وتطابق الأبعاد (Validation Loop)</h4>
                  <p className="text-xs mt-1 text-text-primary">
                    {design.validation.valid 
                      ? 'تم التحقق من الأثاث والمساحات الحركية وتطابقها مع حدود الغرفة بالكامل.'
                      : design.validation.errors.join(' | ')}
                  </p>
                </div>
              </div>
            )}

            {/* Elements list */}
            <div className="glass-card p-4">
              <h4 className="text-md font-bold text-primary mb-3 flex items-center gap-2">
                <Grid size={18} />
                توزيع الأثاث والعناصر المعمارية
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-right">
                  <thead>
                    <tr className="border-b border-glass text-text-secondary text-xs">
                      <th className="pb-2">العنصر</th>
                      <th className="pb-2">الأبعاد (عرض×عمق×ارتفاع)</th>
                      <th className="pb-2">الموقع</th>
                      <th className="pb-2">الخامة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {design.elements.map((el, i) => (
                      <tr key={i} className="border-b border-glass/40 text-xs">
                        <td className="py-2 text-text-primary font-semibold">{el.type}</td>
                        <td className="py-2 text-text-secondary" style={{ direction: 'ltr' }}>
                          {el.dimensions.width_m}x{el.dimensions.depth_m}x{el.dimensions.height_m}م
                        </td>
                        <td className="py-2 text-text-secondary">
                          {el.position.wall === 'north' ? 'شمال' :
                           el.position.wall === 'east' ? 'شرق' :
                           el.position.wall === 'south' ? 'جنوب' : 'غرب'}
                        </td>
                        <td className="py-2 text-text-secondary">{el.material || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Finishes list */}
            <div className="glass-card p-4">
              <h4 className="text-md font-bold text-primary mb-3 flex items-center gap-2">
                <Layers size={18} />
                التشطيبات والبنود
              </h4>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between border-b border-glass/30 pb-2">
                  <span className="text-text-secondary">نوع الأرضية:</span>
                  <span className="text-text-primary font-semibold">
                    {design.finishes.flooring.material} ({design.finishes.flooring.area_m2.toFixed(1)} م²)
                  </span>
                </div>
                <div className="flex justify-between border-b border-glass/30 pb-2">
                  <span className="text-text-secondary">نوع السقف:</span>
                  <span className="text-text-primary font-semibold">
                    {design.finishes.ceiling.type} ({design.finishes.ceiling.area_m2.toFixed(1)} م²)
                  </span>
                </div>
                <div className="flex justify-between border-b border-glass/30 pb-2">
                  <span className="text-text-secondary">دهان الحوائط:</span>
                  <span className="text-text-primary font-semibold">
                    {design.finishes.paint.color} ({design.finishes.paint.area_m2.toFixed(1)} م²)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
