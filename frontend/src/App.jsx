import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Plus, 
  FolderOpen, 
  Map, 
  Camera, 
  Sparkles, 
  FileText, 
  ClipboardList, 
  Laptop, 
  Smartphone,
  LayoutDashboard,
  Home,
  ChevronLeft,
  Search,
  Bell,
  Settings,
  LogOut,
  Layers,
  PenTool,
  Eye,
  Trash2
} from 'lucide-react';
import { api } from './utils/api';
import CroquisCanvas from './components/CroquisCanvas';
import RoomForm from './components/RoomForm';
import DesignGenerator from './components/DesignGenerator';
import BOQReport from './components/BOQReport';
import ExecutionSheet from './components/ExecutionSheet';

/* ─── Navigation Items Configuration ─── */
const NAV_ITEMS = [
  { id: 'projects',  icon: FolderOpen,     label: 'المشاريع',              requiresProject: false },
  { id: 'croquis',   icon: PenTool,        label: 'رسم الكروكي',           requiresProject: true },
  { id: 'rooms',     icon: Camera,         label: 'الغرف والصور',          requiresProject: true, requiresCroquis: true },
  { id: 'generate',  icon: Sparkles,       label: 'توليد التصميم',          requiresProject: true, requiresRooms: true },
  { id: 'boq',       icon: FileText,       label: 'حصر الكميات',           requiresProject: true, requiresRooms: true },
  { id: 'execute',   icon: ClipboardList,  label: 'ورقة العمل',            requiresProject: true, requiresRooms: true },
];

export default function App() {
  const [projects, setProjects] = useState([]);
  const [activeProjectId, setActiveProjectId] = useState(null);
  const [activeProject, setActiveProject] = useState(null);
  const [activeTab, setActiveTab] = useState('projects');
  
  const [newProjectName, setNewProjectName] = useState('');
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  
  const [croquisSaved, setCroquisSaved] = useState(false);
  const [roomsList, setRoomsList] = useState([]);
  const [currentRoomForGen, setCurrentRoomForGen] = useState(null);

  const [deviceMode, setDeviceMode] = useState('desktop');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const data = await api.getProjects();
      setProjects(data);
    } catch (e) {
      console.error("Failed to load projects", e);
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    try {
      const result = await api.createProject(newProjectName, null);
      setProjects([result, ...projects]);
      setActiveProjectId(result.id);
      setActiveProject({ ...result, rooms: [] });
      setNewProjectName('');
      setIsCreatingProject(false);
      setActiveTab('croquis');
      setCroquisSaved(false);
      setRoomsList([]);
    } catch (err) {
      console.error(err);
      alert('فشل إنشاء المشروع المحلي.');
    }
  };

  const handleDeleteProject = async (e, projectId) => {
    e.stopPropagation();
    if (confirm('هل أنت متأكد من حذف هذا المشروع؟')) {
      try {
        await api.deleteProject(projectId);
        loadProjects();
        if (activeProjectId === projectId) {
          setActiveProject(null);
          setActiveProjectId(null);
          setActiveTab('projects');
        }
      } catch (err) {
        console.error(err);
        alert('حدث خطأ أثناء الحذف.');
      }
    }
  };

  const selectProject = async (project) => {
    try {
      const detailed = await api.getProject(project.id);
      setActiveProjectId(project.id);
      setActiveProject(detailed);
      if (detailed.croquis_image_url) {
        setCroquisSaved(true);
        setRoomsList(detailed.rooms.map(r => r.name) || []);
      } else {
        setCroquisSaved(false);
        setRoomsList([]);
      }
      setActiveTab('rooms');
    } catch (e) {
      console.error(e);
    }
  };

  const handleCroquisSave = async (dataUrl, roomLabels) => {
    try {
      const res = await api.createProject(activeProject.name, dataUrl);
      setActiveProject({ ...activeProject, croquis_image_url: res.croquis_image_url });
      setRoomsList(roomLabels.length ? roomLabels : ['غرفة نوم رئيسية', 'غرفة معيشة', 'المطبخ']);
      setCroquisSaved(true);
      setActiveTab('rooms');
      loadProjects();
    } catch (e) {
      console.error(e);
      alert('فشل في حفظ الكروكي.');
    }
  };

  const handleRoomSaved = (roomId, name) => {
    const updatedRooms = [...(activeProject.rooms || [])];
    const existingIdx = updatedRooms.findIndex(r => r.id === roomId);
    if (existingIdx > -1) {
      updatedRooms[existingIdx].status = 'completed';
    } else {
      updatedRooms.push({ id: roomId, name, status: 'completed' });
    }
    setActiveProject({ ...activeProject, rooms: updatedRooms });
    setCurrentRoomForGen({ id: roomId, name });
    setActiveTab('generate');
  };

  const isNavEnabled = (item) => {
    if (!item.requiresProject) return true;
    if (!activeProject) return false;
    if (item.requiresCroquis && !croquisSaved) return false;
    if (item.requiresRooms && (!activeProject.rooms || activeProject.rooms.length === 0)) return false;
    return true;
  };

  const getTabTitle = () => {
    const found = NAV_ITEMS.find(n => n.id === activeTab);
    return found ? found.label : '';
  };

  return (
    <div 
      className={`grid h-screen overflow-hidden p-6 gap-8 bg-[#f5f5f7] ${
        sidebarCollapsed ? 'grid-cols-[80px_1fr]' : 'grid-cols-[280px_1fr]'
      }`} 
      style={{ direction: 'rtl' }}
    >
      
      {/* ═══════════════════════════════════════════
          SIDEBAR
          ═══════════════════════════════════════════ */}
      <aside 
        className={`flex flex-col h-full rounded-[40px] transition-all duration-300 ease-in-out print:hidden ${
          sidebarCollapsed ? 'w-[80px]' : 'w-[280px]'
        }`}
        style={{ 
          background: 'linear-gradient(180deg, #1b1f2e 0%, #252a3a 100%)',
          boxShadow: '0 8px 30px rgba(0, 0, 0, 0.04)'
        }}
      >
        {/* Logo / Brand */}
        <div className="flex items-center gap-3 px-5 py-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div 
            className="flex items-center justify-center shrink-0"
            style={{ 
              width: 38, height: 38, borderRadius: 12,
              background: 'linear-gradient(135deg, #c5a028 0%, #e8c84a 100%)',
              boxShadow: '0 2px 10px rgba(197,160,40,0.35)'
            }}
          >
            <Building2 size={20} color="#fff" />
          </div>
          {!sidebarCollapsed && (
            <div className="animate-fade-in">
              <h1 className="text-sm font-bold text-white leading-tight">التصميم الداخلي الذكي</h1>
              <p className="text-[10px] text-gray-400 mt-0.5">AI Interior Design</p>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {!sidebarCollapsed && (
            <p className="text-[10px] text-gray-500 uppercase tracking-widest px-3 mb-3 font-semibold">القائمة الرئيسية</p>
          )}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const enabled = isNavEnabled(item);
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (!enabled) return;
                  if (item.id === 'generate') {
                    const comp = activeProject?.rooms?.find(r => r.status === 'completed');
                    if (comp) {
                      setCurrentRoomForGen({ id: comp.id, name: comp.name });
                      setActiveTab('generate');
                    }
                  } else {
                    setActiveTab(item.id);
                  }
                }}
                disabled={!enabled}
                title={sidebarCollapsed ? item.label : ''}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 ${
                  active 
                    ? 'text-white font-bold' 
                    : enabled 
                      ? 'text-gray-400 hover:text-white hover:bg-white/5' 
                      : 'text-gray-600 cursor-not-allowed opacity-40'
                } ${sidebarCollapsed ? 'justify-center' : ''}`}
                style={active ? { 
                  background: 'linear-gradient(135deg, rgba(197,160,40,0.2) 0%, rgba(197,160,40,0.08) 100%)',
                  boxShadow: 'inset 0 0 0 1px rgba(197,160,40,0.2)'
                } : {}}
              >
                <Icon size={19} className={active ? 'text-amber-400' : ''} />
                {!sidebarCollapsed && <span>{item.label}</span>}
                {!sidebarCollapsed && item.id === 'projects' && (
                  <span className="mr-auto text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-gray-300">
                    {projects.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="px-3 pb-4 space-y-1" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '12px' }}>
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs text-gray-400 hover:text-white hover:bg-white/5 transition ${sidebarCollapsed ? 'justify-center' : ''}`}
          >
            <ChevronLeft size={16} className={`transition-transform duration-300 ${sidebarCollapsed ? 'rotate-180' : ''}`} />
            {!sidebarCollapsed && <span>طي القائمة</span>}
          </button>
        </div>
      </aside>

      {/* ═══════════════════════════════════════════
          MAIN CONTENT
          ═══════════════════════════════════════════ */}
      <div className="flex-1 min-w-0 flex flex-col h-full rounded-[40px] overflow-hidden bg-white shadow-md" style={{ border: '1px solid rgba(255, 255, 255, 0.8)' }}>
        
        {/* Top Bar */}
        <header 
          className="flex items-center justify-between px-6 py-3 shrink-0 print:hidden"
          style={{ 
            background: 'rgba(255,255,255,0.8)', 
            backdropFilter: 'blur(12px)',
            borderBottom: '1px solid rgba(0,0,0,0.04)'
          }}
        >
          <div className="flex items-center gap-4">
            <div>
              <h2 className="text-base font-bold text-gray-800">{getTabTitle()}</h2>
              {activeProject && (
                <p className="text-xs text-gray-400 mt-0.5">
                  المشروع: <span className="text-amber-700 font-semibold">{activeProject.name}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Device toggle */}
            <div className="flex items-center gap-0.5 p-1 rounded-xl" style={{ background: '#f1f5f9' }}>
              <button 
                onClick={() => setDeviceMode('desktop')} 
                className={`p-2 rounded-lg transition-all ${deviceMode === 'desktop' ? 'bg-white shadow-sm text-amber-700' : 'text-gray-400 hover:text-gray-600'}`}
                title="وضع سطح المكتب"
              >
                <Laptop size={16} />
              </button>
              <button 
                onClick={() => setDeviceMode('mobile')} 
                className={`p-2 rounded-lg transition-all ${deviceMode === 'mobile' ? 'bg-white shadow-sm text-amber-700' : 'text-gray-400 hover:text-gray-600'}`}
                title="وضع الهاتف"
              >
                <Smartphone size={16} />
              </button>
            </div>
          </div>
        </header>

        {/* Content Scroll Area */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className={`mx-auto ${deviceMode === 'mobile' ? 'max-w-md' : 'max-w-6xl'}`}>
            
            {/* ─── PROJECTS TAB ─── */}
            {activeTab === 'projects' && (
              <div className="space-y-6 animate-fade-in">
                
                {/* Modern Create Project Header */}
                <div className="glass-panel p-8 animate-fade-in relative overflow-hidden" style={{ background: '#ffffff', borderRadius: '40px', border: '1px solid rgba(0,0,0,0.03)' }}>
                  <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex-1 w-full">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div>
                        <span className="text-amber-600 text-xs font-bold uppercase tracking-wider">مدار بالذكاء الاصطناعي</span>
                      </div>
                      <h2 className="text-3xl font-extrabold text-gray-800 mb-2">ابدأ مشروعك الجديد</h2>
                      <p className="text-gray-500 text-sm mb-6 max-w-md leading-relaxed">
                        أدخل اسم العميل أو الشقة للبدء. النظام سيساعدك في رسم الكروكي وتوليد التصميمات وحصر الكميات تلقائياً.
                      </p>
                      
                      <form onSubmit={handleCreateProject} className="flex items-center gap-3 w-full max-w-lg">
                        <input
                          type="text"
                          placeholder="مثال: شقة المهندس أحمد - التجمع الخامس"
                          value={newProjectName}
                          onChange={(e) => setNewProjectName(e.target.value)}
                          required
                          className="flex-1 py-4 px-5 bg-gray-50 border-none rounded-[24px] shadow-inner text-gray-800 placeholder-gray-400 focus:bg-white focus:ring-2 focus:ring-amber-500 transition-all font-medium text-sm"
                        />
                        <button type="submit" className="py-4 px-7 rounded-[24px] whitespace-nowrap bg-gray-900 text-white font-bold hover:bg-gray-800 hover:scale-[1.02] transition-all flex items-center gap-2 shadow-lg shadow-gray-900/20">
                          <Plus size={18} />
                          إنشاء المشروع
                        </button>
                      </form>
                    </div>
                    
                    <div className="hidden md:flex items-center justify-center shrink-0 opacity-90 pl-4">
                      <div className="w-36 h-36 rounded-[40px] flex items-center justify-center relative" style={{ background: 'linear-gradient(135deg, #fefce8, #fef08a)' }}>
                        <Sparkles size={56} className="text-amber-500 drop-shadow-sm" />
                        <div className="absolute -top-3 -right-3 w-12 h-12 rounded-[20px] bg-white flex items-center justify-center shadow-sm border border-gray-100">
                          <Building2 size={24} className="text-amber-600" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Stats Bar */}
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: 'إجمالي المشاريع', value: projects.length, color: '#c5a028', bg: '#fefce8' },
                    { label: 'مشاريع نشطة', value: projects.filter(p => p.room_count > 0).length, color: '#059669', bg: '#ecfdf5' },
                    { label: 'غرف مسجلة', value: projects.reduce((sum, p) => sum + (p.room_count || 0), 0), color: '#6366f1', bg: '#eef2ff' },
                  ].map((stat, i) => (
                    <div key={i} className="rounded-2xl p-4 text-center" style={{ background: stat.bg, border: `1px solid ${stat.color}15` }}>
                      <p className="text-2xl font-extrabold" style={{ color: stat.color }}>{stat.value}</p>
                      <p className="text-xs text-gray-500 mt-1 font-medium">{stat.label}</p>
                    </div>
                  ))}
                </div>

                {/* Projects Grid */}
                <div>
                  <h3 className="text-sm font-bold text-gray-700 mb-3">المشاريع الحالية</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {projects.map((project, index) => (
                      <div 
                        key={project.id} 
                        onClick={() => selectProject(project)}
                        className="glass-card cursor-pointer group animate-fade-in"
                        style={{ animationDelay: `${index * 60}ms` }}
                      >
                        {/* Thumbnail / Croquis Preview */}
                        {project.croquis_image_url ? (
                          <div className="h-32 rounded-xl overflow-hidden mb-3" style={{ background: '#f8fafc' }}>
                            <img 
                              src={api.API_BASE + project.croquis_image_url} 
                              alt="Croquis" 
                              className="w-full h-full object-contain opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
                            />
                          </div>
                        ) : (
                          <div 
                            className="h-32 rounded-xl flex flex-col items-center justify-center mb-3 gap-2"
                            style={{ background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)', border: '1.5px dashed #e2e8f0' }}
                          >
                            <Layers size={28} className="text-gray-300" />
                            <span className="text-[11px] text-gray-400">بانتظار الكروكي</span>
                          </div>
                        )}

                        {/* Project Info */}
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="text-sm font-bold text-gray-800 group-hover:text-amber-700 transition-colors leading-tight">
                              {project.name}
                            </h4>
                            <p className="text-[10px] text-gray-400 mt-1">#{project.id}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span 
                              className="text-[11px] font-semibold px-2.5 py-1 rounded-full"
                              style={{ 
                                background: project.room_count > 0 ? '#ecfdf5' : '#f8fafc',
                                color: project.room_count > 0 ? '#059669' : '#94a3b8',
                                border: `1px solid ${project.room_count > 0 ? '#a7f3d0' : '#e2e8f0'}`
                              }}
                            >
                              {project.room_count} غرف
                            </span>
                            <button 
                              onClick={(e) => handleDeleteProject(e, project.id)}
                              className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="حذف المشروع"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}

                    {projects.length === 0 && !isCreatingProject && (
                      <div className="col-span-full flex flex-col items-center justify-center py-16 rounded-2xl" style={{ background: '#fafafa', border: '2px dashed #e5e7eb' }}>
                        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: '#fef3c7' }}>
                          <FolderOpen size={28} className="text-amber-500" />
                        </div>
                        <p className="text-gray-500 text-sm font-medium">لا توجد مشاريع بعد</p>
                        <p className="text-gray-400 text-xs mt-1">اضغط على "مشروع جديد" للبدء</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ─── CROQUIS TAB ─── */}
            {activeTab === 'croquis' && activeProject && (
              <div className="animate-fade-in">
                <CroquisCanvas 
                  onSave={handleCroquisSave} 
                  initialImage={activeProject.croquis_image_url ? api.API_BASE + activeProject.croquis_image_url : null} 
                />
              </div>
            )}

            {/* ─── ROOMS TAB ─── */}
            {activeTab === 'rooms' && activeProject && (
              <div className="animate-fade-in">
                <RoomForm
                  projectId={activeProject.id}
                  roomsList={roomsList}
                  onRoomSaved={handleRoomSaved}
                  onBack={() => setActiveTab('croquis')}
                />
              </div>
            )}

            {/* ─── DESIGN GENERATION TAB ─── */}
            {activeTab === 'generate' && currentRoomForGen && (
              <div className="animate-fade-in">
                <DesignGenerator
                  roomId={currentRoomForGen.id}
                  roomName={currentRoomForGen.name}
                  onComplete={() => setActiveTab('boq')}
                />
              </div>
            )}

            {/* ─── BOQ TAB ─── */}
            {activeTab === 'boq' && activeProject && (
              <div className="animate-fade-in">
                <BOQReport projectId={activeProject.id} />
              </div>
            )}

            {/* ─── EXECUTION SHEET TAB ─── */}
            {activeTab === 'execute' && activeProject && (
              <div className="animate-fade-in">
                <ExecutionSheet projectId={activeProject.id} />
              </div>
            )}

          </div>
        </main>
      </div>
    </div>
  );
}
