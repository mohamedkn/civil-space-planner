import React, { useEffect, useState } from 'react';
import { FileText, Printer, Download, CreditCard, Landmark, RefreshCw } from 'lucide-react';
import { api } from '../utils/api';

export default function BOQReport({ projectId }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBOQ = async () => {
      try {
        const data = await api.getBOQ(projectId);
        setReport(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchBOQ();
  }, [projectId]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="glass-panel p-12 text-center">
        <RefreshCw className="animate-spin mx-auto text-primary mb-4" size={32} />
        <p className="text-text-secondary">جاري حساب كميات التشطيبات والمواد وتوليد تقرير الحصر...</p>
      </div>
    );
  }

  if (!report || !report.rooms.length) {
    return (
      <div className="glass-panel p-12 text-center text-text-secondary">
        لا توجد بيانات غرف مكتملة لحساب حصر الكميات. يرجى إتمام تشطيب غرف المشروع أولاً.
      </div>
    );
  }

  return (
    <div className="glass-panel p-6 animate-fade-in print:bg-white print:text-black print:p-0 print:border-none" style={{ direction: 'rtl' }}>
      <div className="flex justify-between items-center mb-6 print:hidden">
        <h3 className="text-xl font-bold text-primary flex items-center gap-2">
          <FileText size={22} />
          التقرير النهائي لحصر الكميات والمواد (BOQ Report)
        </h3>
        <div className="flex gap-2">
          <button onClick={handlePrint} className="btn-secondary px-4 py-2 flex items-center gap-1">
            <Printer size={18} />
            طباعة التقرير
          </button>
        </div>
      </div>

      {/* Printable Area */}
      <div className="space-y-8 print:p-4">
        {/* Header Block */}
        <div className="border-b border-glass pb-6 flex justify-between items-end">
          <div>
            <h1 className="text-2xl font-bold text-primary print:text-black">نظام التصميم الداخلي بالذكاء الاصطناعي</h1>
            <p className="text-sm text-text-secondary mt-1">تقرير حصر الكميات المعماري التقديري للمشروع</p>
          </div>
          <div className="text-left" style={{ direction: 'ltr' }}>
            <p className="text-xs text-text-muted">تاريخ التوليد: {new Date().toLocaleDateString('ar-EG')}</p>
            <p className="text-xs text-text-muted">المشروع ID: {projectId}</p>
          </div>
        </div>

        {/* Room Breakdowns */}
        <div className="space-y-6">
          <h3 className="text-lg font-bold text-text-primary border-r-4 border-primary pr-3 print:text-black">تفصيل بنود الغرف</h3>
          {report.rooms.map((room, roomIdx) => (
            <div key={roomIdx} className="bg-bg-secondary/20 p-4 border border-glass rounded-lg print:border-black print:bg-transparent">
              <h4 className="text-md font-bold text-primary mb-3 print:text-black">{room.room_name}</h4>
              
              <div className="overflow-x-auto mb-4">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-glass text-text-secondary print:text-black font-semibold">
                      <th className="pb-2">البند</th>
                      <th className="pb-2">المواصفات والخامة</th>
                      <th className="pb-2 text-center">المساحة الصافية</th>
                      <th className="pb-2 text-center">الكمية شامله الهالك (10%)</th>
                      <th className="pb-2 text-left">التكلفة التقديرية (جنيه)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {room.finishes.map((f, fIdx) => (
                      <tr key={fIdx} className="border-b border-glass/40">
                        <td className="py-2 font-bold capitalize">
                          {f.type === 'flooring' ? 'الأرضيات' : f.type === 'ceiling' ? 'الأسقف' : 'الدهانات'}
                        </td>
                        <td className="py-2 text-text-secondary print:text-black">{f.material}</td>
                        <td className="py-2 text-center">{f.net_area.toFixed(2)} م²</td>
                        <td className="py-2 text-center font-semibold">{f.total_area_with_scrap.toFixed(2)} م²</td>
                        <td className="py-2 text-left font-semibold">{f.cost.toLocaleString()} ج.م</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {room.elements.length > 0 && (
                <div>
                  <h5 className="text-xs font-bold text-text-secondary mb-2 print:text-black">عناصر الفرش المضافة:</h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    {room.elements.map((el, elIdx) => (
                      <div key={elIdx} className="flex justify-between p-2 bg-bg-secondary/40 border border-glass/30 rounded">
                        <span className="font-semibold text-text-primary print:text-black">{el.type}</span>
                        <span className="text-text-secondary print:text-black">({el.dimensions}) - {el.material}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Aggregate Materials Summary */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-6 glass-card print:border-black">
            <h4 className="text-sm font-bold text-primary mb-3 print:text-black">إجمالي خامات التشطيب المطلوبة</h4>
            <div className="space-y-2 text-xs">
              {Object.entries(report.materials_summary).map(([material, quantity], i) => (
                <div key={i} className="flex justify-between border-b border-glass/30 pb-2">
                  <span className="text-text-secondary print:text-black">{material}</span>
                  <span className="font-bold text-text-primary print:text-black">
                    {typeof quantity === 'number' && quantity > 10 ? `${quantity.toFixed(1)} م²` : `${quantity} وحدات`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Cost Estimates card */}
          <div className="md:col-span-6 glass-card bg-primary/5 border border-primary/20 flex flex-col justify-between print:border-black">
            <div>
              <h4 className="text-sm font-bold text-primary mb-1 print:text-black">الميزانية التقديرية الإجمالية</h4>
              <p className="text-[10px] text-text-secondary mb-4">تشمل الهوامش القياسية للمواد والمصنعية للأثاث الرئيسي</p>
            </div>
            <div>
              <span className="text-[10px] text-text-muted">المجموع النهائي التقديري:</span>
              <div className="text-3xl font-extrabold text-primary print:text-black">
                {report.grand_total_estimate.toLocaleString()} <span className="text-lg">جنيه مصري</span>
              </div>
            </div>
          </div>
        </div>

        {/* Signature Box */}
        <div className="pt-8 border-t border-glass flex justify-between text-xs text-text-secondary print:text-black">
          <div>
            <p>توقيع مهندس التشطيبات المسؤول:</p>
            <div className="h-12 border-b border-glass/40 w-48 mt-2"></div>
          </div>
          <div className="text-left">
            <p>مراجعة واعتماد العميل:</p>
            <div className="h-12 border-b border-glass/40 w-48 mt-2"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
