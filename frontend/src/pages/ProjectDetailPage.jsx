import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { projectsAPI } from '../api';
import toast from 'react-hot-toast';
import ModelViewer from '../components/ModelViewer';
import ParametersPanel from '../components/ParametersPanel';
import ResultsPanel from '../components/ResultsPanel';
import {
    ArrowLeft, Save, Upload, Sparkles, Loader2, Box, User, LogOut,
    CheckCircle, AlertCircle, Clock, FileText, Calendar
} from 'lucide-react';

export default function ProjectDetailPage({ user, onLogout }) {
    const { id } = useParams();
    const navigate = useNavigate();
    const [project, setProject] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [aiLoading, setAiLoading] = useState(false);
    const fileInputRef = useRef(null);
    const saveTimeoutRef = useRef(null);

    // Load project
    useEffect(() => {
        loadProject();
    }, [id]);

    // Poll for model processing status
    useEffect(() => {
        if (!project) return;
        if (project.model_status === 'pending' || project.model_status === 'processing') {
            const interval = setInterval(() => {
                loadProject(true);
            }, 2000);
            return () => clearInterval(interval);
        }
    }, [project?.model_status]);

    const loadProject = async (silent = false) => {
        try {
            const res = await projectsAPI.get(id);
            setProject(res.data);
        } catch (err) {
            if (!silent) toast.error('Ошибка загрузки проекта');
        } finally {
            setLoading(false);
        }
    };

    // Auto-save with debounce
    const autoSave = useCallback((updates) => {
        if (saveTimeoutRef.current) {
            clearTimeout(saveTimeoutRef.current);
        }
        saveTimeoutRef.current = setTimeout(async () => {
            try {
                const res = await projectsAPI.update(id, updates);
                setProject(res.data);
            } catch (err) {
                console.error('Auto-save error:', err);
            }
        }, 800);
    }, [id]);

    const handleFieldChange = (field, value) => {
        setProject(prev => ({ ...prev, [field]: value }));
        autoSave({ [field]: value });
    };

    const handleSave = async () => {
        if (saveTimeoutRef.current) {
            clearTimeout(saveTimeoutRef.current);
        }
        setSaving(true);
        try {
            const res = await projectsAPI.update(id, {
                title: project.title,
                client_name: project.client_name,
                client_contact: project.client_contact,
                notes: project.notes,
                technology: project.technology,
                material_name: project.material_name,
                material_density: project.material_density,
                material_price: project.material_price,
                material_waste: project.material_waste,
                infill_percent: project.infill_percent,
                support_percent: project.support_percent,
                print_time_hours: project.print_time_hours,
                post_processing_hours: project.post_processing_hours,
                modeling_hours: project.modeling_hours,
                quantity: project.quantity,
                is_batch: project.is_batch,
                markup_coefficient: project.markup_coefficient,
                defect_rate: project.defect_rate,
                tax_rate: project.tax_rate,
                depreciation_rate: project.depreciation_rate,
                electricity_cost: project.electricity_cost,
                electricity_consumption: project.electricity_consumption,
                hourly_rate: project.hourly_rate,
                currency: project.currency,
                language: project.language,
            });
            setProject(res.data);
            toast.success('Проект сохранён');
        } catch (err) {
            toast.error('Ошибка сохранения');
        } finally {
            setSaving(false);
        }
    };

    const handleUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const ext = file.name.split('.').pop().toLowerCase();
        if (!['stl', 'obj', '3mf'].includes(ext)) {
            toast.error('Поддерживаемые форматы: STL, OBJ, 3MF');
            return;
        }

        setUploading(true);
        try {
            const res = await projectsAPI.uploadModel(id, file);
            setProject(res.data);
            toast.success('Модель загружена, начинается обработка...');
        } catch (err) {
            toast.error('Ошибка загрузки файла');
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleAiGenerate = async () => {
        setAiLoading(true);
        try {
            const res = await projectsAPI.aiGenerate(id);
            setProject(prev => ({
                ...prev,
                ai_description: res.data.description,
                ai_commercial_text: res.data.commercial_text,
            }));
            toast.success('AI-описание сгенерировано');
        } catch (err) {
            toast.error('Ошибка генерации AI-описания');
        } finally {
            setAiLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (!project) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="text-center">
                    <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
                    <h2 className="text-xl font-semibold text-gray-900 mb-2">Проект не найден</h2>
                    <button onClick={() => navigate('/')} className="text-blue-600 hover:underline">
                        Вернуться к проектам
                    </button>
                </div>
            </div>
        );
    }

    const getStatusInfo = () => {
        const statusMap = {
            pending: { icon: <Clock className="w-4 h-4" />, text: 'В очереди', color: 'text-yellow-600 bg-yellow-50 border-yellow-200' },
            processing: { icon: <Loader2 className="w-4 h-4 animate-spin" />, text: 'Обработка...', color: 'text-blue-600 bg-blue-50 border-blue-200' },
            completed: { icon: <CheckCircle className="w-4 h-4" />, text: 'Обработана', color: 'text-green-600 bg-green-50 border-green-200' },
            error: { icon: <AlertCircle className="w-4 h-4" />, text: 'Ошибка', color: 'text-red-600 bg-red-50 border-red-200' },
        };
        return statusMap[project.model_status] || statusMap.pending;
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            {/* Header */}
            <header className="bg-white border-b border-gray-200 shadow-sm flex-shrink-0">
                <div className="max-w-full mx-auto px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => navigate('/')}
                            className="flex items-center gap-1 text-gray-500 hover:text-gray-700 transition"
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <Box className="w-6 h-6 text-blue-600" />
                        <input
                            type="text"
                            value={project.title}
                            onChange={(e) => handleFieldChange('title', e.target.value)}
                            className="text-lg font-bold text-gray-900 bg-transparent border-none outline-none focus:ring-0 max-w-xs"
                        />
                        {project.created_at && (
                            <div className="flex items-center gap-1 text-xs text-gray-400">
                                <Calendar className="w-3.5 h-3.5" />
                                {new Date(project.created_at).toLocaleDateString('ru-RU')}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Model status */}
                        {project.model_filename && (
                            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-sm ${getStatusInfo().color}`}>
                                {getStatusInfo().icon}
                                {getStatusInfo().text}
                            </div>
                        )}

                        {/* Upload button */}
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".stl,.obj,.3mf"
                            onChange={handleUpload}
                            className="hidden"
                        />
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploading}
                            className="flex items-center gap-1.5 bg-gray-100 text-gray-700 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-gray-200 transition disabled:opacity-50"
                        >
                            {uploading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Upload className="w-4 h-4" />
                            )}
                            {uploading ? 'Загрузка...' : 'Загрузить модель'}
                        </button>

                        {/* AI button */}
                        <button
                            onClick={handleAiGenerate}
                            disabled={aiLoading}
                            className="flex items-center gap-1.5 bg-purple-100 text-purple-700 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-purple-200 transition disabled:opacity-50"
                        >
                            {aiLoading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Sparkles className="w-4 h-4" />
                            )}
                            AI
                        </button>

                        {/* Save button */}
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="flex items-center gap-1.5 bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition disabled:opacity-50"
                        >
                            {saving ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Save className="w-4 h-4" />
                            )}
                            Сохранить
                        </button>

                        <div className="flex items-center gap-2 text-sm text-gray-500 ml-2">
                            <User className="w-4 h-4" />
                            {user.username}
                        </div>
                        <button onClick={onLogout} className="text-gray-400 hover:text-red-500 transition">
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </header>

            {/* Main 3-column layout */}
            <div className="flex-1 flex overflow-hidden">
                {/* Left: Parameters */}
                <div className="w-80 flex-shrink-0 border-r border-gray-200 bg-white overflow-y-auto">
                    <ParametersPanel project={project} onChange={handleFieldChange} />
                </div>

                {/* Center: 3D Viewer */}
                <div className="flex-1 flex flex-col overflow-hidden">
                    <div className="flex-1 relative bg-gray-900">
                        <ModelViewer
                            projectId={project.id}
                            modelFilename={project.model_filename}
                            modelStatus={project.model_status}
                        />
                    </div>

                    {/* Model info bar */}
                    {project.model_status === 'completed' && (
                        <div className="bg-white border-t border-gray-200 px-4 py-2 flex items-center gap-6 text-sm">
                            <span className="text-gray-500">
                                <span className="font-medium text-gray-700">Габариты:</span>{' '}
                                {project.dimension_x} × {project.dimension_y} × {project.dimension_z} мм
                            </span>
                            <span className="text-gray-500">
                                <span className="font-medium text-gray-700">Объём:</span>{' '}
                                {project.volume?.toFixed(2)} см³
                            </span>
                            <span className="text-gray-500">
                                <span className="font-medium text-gray-700">Полигоны:</span>{' '}
                                {project.polygon_count?.toLocaleString()}
                            </span>
                        </div>
                    )}

                    {/* AI Description */}
                    {(project.ai_description || project.ai_commercial_text) && (
                        <div className="bg-white border-t border-gray-200 px-4 py-3 max-h-48 overflow-y-auto">
                            <div className="flex items-center gap-2 mb-2">
                                <Sparkles className="w-4 h-4 text-purple-500" />
                                <span className="text-sm font-semibold text-gray-700">AI-описание</span>
                            </div>
                            {project.ai_description && (
                                <div className="text-sm text-gray-600 whitespace-pre-wrap mb-2">
                                    {project.ai_description}
                                </div>
                            )}
                            {project.ai_commercial_text && (
                                <div className="text-sm text-gray-600 whitespace-pre-wrap border-t pt-2 mt-2">
                                    {project.ai_commercial_text}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Right: Results */}
                <div className="w-96 flex-shrink-0 border-l border-gray-200 bg-white overflow-y-auto">
                    <ResultsPanel project={project} />
                </div>
            </div>
        </div>
    );
}
