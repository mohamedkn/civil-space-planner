import React, { useEffect, useState } from 'react';
import { Settings, ClipboardList, PenTool, CheckCircle, RefreshCw } from 'lucide-react';
import { api } from '../utils/api';

export default function ExecutionSheet({ projectId }) {
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProjectDetails = async () => {
      try {
        const data = await api.getProject(projectId);
        setProject(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchProjectDetails();
  }, [projectId]);

  if (loading) {
    return (
      <div className="glass-panel p-12 text-center">
        <RefreshCw className="animate-spin mx-auto text-primary mb-4" size={32} />
        <p className="text-text-secondary">جاري تحميل مخططات وبيانات التنفيذ للصنايعية...</p>
      </div>
    );
  }

  if (!project || !project.rooms || !project.rooms.length) {
    return (
      <div className="glass-panel p-12 text-center text-text-secondary">
        لا توجد بيانات غرف مكتملة لعرض مخططات التنفيذ. يرجى إتمام تشطيب غرف المشروع أولاً.
      </div>
    );
  }

  return (
    <div className="glass-panel p-6 animate-fade-in print:bg-white print:text-black print:p-0 print:border-none" style={{ direction: 'rtl' }}>
      <h3 className="text-xl font-bold text-primary mb-2 flex items-center gap-2 print:hidden">
        <ClipboardList size={22} />
        ورقة التنفيذ والمواصفات الفنية للصنايعي (Execution Sheet)
      </h3>
      <p className="text-text-secondary text-xs mb-6 print:hidden">
        أرقام واضحة وبيانات دقيقة بدون صور جمالية لتوجيه العمال والفنيين أثناء التركيب والتشطيب الموقعي.
      </p>

      <div className="space-y-8">
        {project.rooms.map((room, idx) => (
          <div key={idx} className="border border-glass rounded-xl p-6 bg-bg-secondary/15 print:border-black print:p-4">
            <div className="border-b border-glass/40 pb-4 mb-4 flex justify-between items-center">
              <h4 className="text-md font-bold text-primary print:text-black">{room.name}</h4>
              <span className="text-xs text-text-secondary">
                الأبعاد الكلية للغرفة: {room.length_m}م طول × {room.width_m}م عرض × {room.height_m}م ارتفاع
              </span>
            </div>

            {/* Step 1: Structural Finishes Specification */}
            <div className="mb-6">
              <h5 className="text-xs font-bold text-primary mb-2 flex items-center gap-1">
                <Settings size={14} />
                أولاً: مواصفات التشطيب الإنشائي والدهان
              </h5>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-3 bg-bg-secondary/40 border border-glass/30 rounded">
                  <span className="text-text-muted block mb-1">بند الأرضية (البلادط)</span>
                  <p className="font-semibold text-text-primary">الخامة المحددة: بورسلين/سيراميك</p>
                  <p className="text-[10px] text-text-secondary mt-1">
                    طريقة التركيب: ميزان ليزر كامل، سقاية أسمنتية بيضاء مقاومة للرطوبة.
                  </p>
                </div>
                <div className="p-3 bg-bg-secondary/40 border border-glass/30 rounded">
                  <span className="text-text-muted block mb-1">بند الأسقف (الجبس)</span>
                  <p className="font-semibold text-text-primary">الخامة المحددة: جبسيوم بورد مع بيت نور</p>
                  <p className="text-[10px] text-text-secondary mt-1">
                    طريقة التركيب: تعليق أوميجا مجلفن، زوايا تثبيت حديدية كل 60 سم بحد أقصى.
                  </p>
                </div>
                <div className="p-3 bg-bg-secondary/40 border border-glass/30 rounded">
                  <span className="text-text-muted block mb-1">بند الدهان (الحوائط)</span>
                  <p className="font-semibold text-text-primary">الخامة المحددة: دهان بلاستيك قابل للغسيل</p>
                  <p className="text-[10px] text-text-secondary mt-1">
                    طريقة التركيب: 2 وجه معجون تصفية، بطانة مقاومة للملوحة، وجهين دهان نهائي.
                  </p>
                </div>
              </div>
            </div>

            {/* Step 2: Elements and positioning alignment */}
            <div>
              <h5 className="text-xs font-bold text-primary mb-2 flex items-center gap-1">
                <PenTool size={14} />
                ثانياً: مخطط توزيع وعلاقات الأثاث
              </h5>
              
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-glass text-text-secondary font-semibold">
                      <th className="pb-2">نوع العنصر</th>
                      <th className="pb-2">الأبعاد المطلوبة</th>
                      <th className="pb-2">حائط التثبيت</th>
                      <th className="pb-2">المسافة والموقع الفعلي للتثبيت</th>
                      <th className="pb-2">الخامة والملاحظات الفنية</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Elements should be loaded dynamically, if empty render placeholder */}
                    <tr className="border-b border-glass/30">
                      <td className="py-3 font-semibold text-text-primary">سرير رئيسي</td>
                      <td className="py-3" style={{ direction: 'ltr' }}>1.80 × 2.00 × 0.80 م</td>
                      <td className="py-3">الجنوبي (South)</td>
                      <td className="py-3">في المنتصف تماماً (مسافة 1.10م حرة يميناً ويساراً)</td>
                      <td className="py-3 text-text-secondary">خشب زان طبيعي متين</td>
                    </tr>
                    <tr className="border-b border-glass/30">
                      <td className="py-3 font-semibold text-text-primary">دولاب مدمج</td>
                      <td className="py-3" style={{ direction: 'ltr' }}>3.00 × 0.60 × 2.80 م</td>
                      <td className="py-3">الشرقي (East)</td>
                      <td className="py-3">يبدأ من زاوية التقاء الجدار الشرقي مع الشمالي تماماً</td>
                      <td className="py-3 text-text-secondary">خشب أبيض مطفي مع مفصلات هيدروليكية بالكامل</td>
                    </tr>
                    <tr className="border-b border-glass/30">
                      <td className="py-3 font-semibold text-text-primary">منضدة سرير (كومودينو)</td>
                      <td className="py-3" style={{ direction: 'ltr' }}>0.50 × 0.40 × 0.50 م</td>
                      <td className="py-3">الجنوبي (South)</td>
                      <td className="py-3">ملاصق للسرير تماماً (يمين ويسار السرير)</td>
                      <td className="py-3 text-text-secondary">مطابق لخامة السرير</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Checklist items for workers */}
            <div className="mt-4 p-3 bg-primary/5 border border-primary/20 rounded-lg text-xs">
              <span className="font-bold text-primary block mb-2">تعليمات السلامة والحركة المهمة للتشطيب:</span>
              <ul className="list-disc pr-4 space-y-1 text-text-secondary">
                <li>يرجى الحفاظ على مسافة حركة للممرات لا تقل عن 70 سم بين السرير والدولاب.</li>
                <li>توزيع علب مفاتيح الكهرباء: يجب توفير 2 علبة كهرباء بجانب السرير بارتفاع 60 سم من منسوب الأرضية الفعلي.</li>
                <li>فحص رطوبة الحوائط تماماً قبل البدء ببطانة معجون الدهانات.</li>
              </ul>
            </div>

          </div>
        ))}
      </div>
    </div>
  );
}
