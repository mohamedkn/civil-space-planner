import React, { useState } from 'react';
import { Camera, Plus, CheckCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import { api } from '../utils/api';

export default function RoomForm({ projectId, roomsList, onRoomSaved, onBack }) {
  const [selectedRoomName, setSelectedRoomName] = useState(roomsList[0] || '');
  const [dimensions, setDimensions] = useState({ length: 4.0, width: 4.0, height: 2.8 });
  const [requirements, setRequirements] = useState('تصميم حديث وبسيط بألوان فاتحة وخامات خشب طبيعي');
  const [photos, setPhotos] = useState([null, null, null, null]);
  const [photoPreviews, setPhotoPreviews] = useState([null, null, null, null]);
  const [loading, setLoading] = useState(false);
  const [savedRooms, setSavedRooms] = useState({});

  const handlePhotoChange = (index, e) => {
    const file = e.target.files[0];
    if (!file) return;

    const newPhotos = [...photos];
    newPhotos[index] = file;
    setPhotos(newPhotos);

    const newPreviews = [...photoPreviews];
    newPreviews[index] = URL.createObjectURL(file);
    setPhotoPreviews(newPreviews);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Check if 4 photos are uploaded
    if (photos.some(p => p === null)) {
      alert('يرجى التقاط أو رفع 4 صور للغرفة لتغطية جميع الجوانب قبل المتابعة.');
      return;
    }

    setLoading(true);
    try {
      // 1. Create Room entry
      const roomResult = await api.createRoom({
        project_id: projectId,
        name: selectedRoomName,
        length_m: dimensions.length,
        width_m: dimensions.width,
        height_m: dimensions.height,
        design_requirements: requirements
      });

      // 2. Upload the 4 photos
      const uploadedPhotos = await api.uploadPhotos(roomResult.id, photos.filter(p => p !== null));

      setSavedRooms({
        ...savedRooms,
        [selectedRoomName]: { id: roomResult.id, ...dimensions }
      });

      alert(`تم حفظ بيانات الغرفة "${selectedRoomName}" بنجاح!`);

      // Callback to parent
      onRoomSaved(roomResult.id, selectedRoomName);

      // Move to next room if available
      const currentIndex = roomsList.indexOf(selectedRoomName);
      if (currentIndex < roomsList.length - 1) {
        setSelectedRoomName(roomsList[currentIndex + 1]);
        // Reset states for next room
        setPhotos([null, null, null, null]);
        setPhotoPreviews([null, null, null, null]);
      }

    } catch (error) {
      console.error(error);
      alert('فشل في حفظ بيانات الغرفة. يرجى التحقق من اتصال الخادم المحلي.');
    } finally {
      setLoading(false);
    }
  };

  const directions = ['الجدار الشمالي (North)', 'الجدار الشرقي (East)', 'الجدار الجنوبي (South)', 'الجدار الغربي (West)'];

  return (
    <div className="glass-panel p-6 animate-fade-in" style={{ direction: 'rtl' }}>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-bold text-primary">إدخال أبعاد وبيانات الغرف</h3>
        <button onClick={onBack} className="btn-secondary px-3 py-1 flex items-center gap-1 text-sm">
          <ArrowLeft size={16} />
          رجوع
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        {roomsList.map((roomName, idx) => (
          <button
            key={idx}
            onClick={() => setSelectedRoomName(roomName)}
            className={`p-3 rounded-lg border text-right transition ${
              selectedRoomName === roomName
                ? 'border-primary bg-primary/10 text-primary'
                : savedRooms[roomName]
                ? 'border-accent bg-accent/5 text-accent'
                : 'border-glass text-text-secondary'
            }`}
          >
            <div className="font-bold flex justify-between items-center">
              <span>{roomName}</span>
              {savedRooms[roomName] && <CheckCircle size={16} className="text-accent" />}
            </div>
            <span className="text-xs">
              {savedRooms[roomName]
                ? `مكتملة (${savedRooms[roomName].length}x${savedRooms[roomName].width}م)`
                : 'انتظار البيانات'}
            </span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-bg-secondary/50 p-4 border border-glass rounded-lg">
          <h4 className="text-md font-semibold text-text-primary mb-3">بيانات الغرفة: {selectedRoomName}</h4>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm text-text-secondary mb-1">الطول (متر)</label>
              <input
                type="number"
                step="0.05"
                value={dimensions.length}
                onChange={(e) => setDimensions({ ...dimensions, length: parseFloat(e.target.value) })}
                required
              />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-1">العرض (متر)</label>
              <input
                type="number"
                step="0.05"
                value={dimensions.width}
                onChange={(e) => setDimensions({ ...dimensions, width: parseFloat(e.target.value) })}
                required
              />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-1">الارتفاع (متر)</label>
              <input
                type="number"
                step="0.05"
                value={dimensions.height}
                onChange={(e) => setDimensions({ ...dimensions, height: parseFloat(e.target.value) })}
                required
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm text-text-secondary mb-2">متطلبات التصميم الخاصة بالعميل (نص حر)</label>
          <textarea
            rows="3"
            value={requirements}
            onChange={(e) => setRequirements(e.target.value)}
            className="w-full"
            placeholder="مثال: سرير كبير في الوسط، دولاب مدمج بمرآة على الحائط المقابل، إضاءة مخفية في السقف..."
          />
        </div>

        <div>
          <label className="block text-sm text-text-secondary mb-2">التقاط 4 صور للغرفة (قم بالتدوير °90 بين كل صورة)</label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {photos.map((photo, index) => (
              <div 
                key={index} 
                className="border border-dashed border-glass rounded-lg p-3 text-center bg-bg-secondary flex flex-col items-center justify-center relative overflow-hidden"
                style={{ minHeight: '130px' }}
              >
                {photoPreviews[index] ? (
                  <>
                    <img 
                      src={photoPreviews[index]} 
                      alt={directions[index]} 
                      className="absolute inset-0 w-full h-full object-cover" 
                    />
                    <label className="absolute bottom-1 right-1 bg-black/60 text-white text-xs px-2 py-1 rounded cursor-pointer hover:bg-black">
                      تعديل
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={(e) => handlePhotoChange(index, e)} 
                        className="hidden" 
                      />
                    </label>
                  </>
                ) : (
                  <label className="cursor-pointer flex flex-col items-center gap-2">
                    <Camera size={28} className="text-primary" />
                    <span className="text-xs font-semibold text-text-primary">{directions[index]}</span>
                    <span className="text-[10px] text-text-secondary">اضغط للرفع/التقاط</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handlePhotoChange(index, e)}
                      className="hidden"
                      required
                    />
                  </label>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="btn-primary px-8 py-3"
          >
            {loading ? (
              <>
                <RefreshCw className="animate-spin" size={18} />
                جاري الحفظ والرفع...
              </>
            ) : (
              <>
                <CheckCircle size={18} />
                حفظ بيانات {selectedRoomName} والمتابعة
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
